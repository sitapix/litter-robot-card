import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import {
  PendingSetting,
  type SettingLine,
  TYPING_SETTLES_MS,
} from '@cards/components/pending-setting';
import { formatDate } from '@common/frontend-hass';
import { haptic } from '@common/haptic';
import { localize } from '@common/localize';
import { computeDomain } from '@hass/common/entity/compute_domain';
import {
  isUnavailableState,
  UNAVAILABLE,
  UNKNOWN,
} from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import { getCardHelpers } from '@hass/helpers/card-helpers';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { controlsEntityRowStyles as styles } from './controls-entity-row-styles';

/** How a row draws its entity. */
type Control = 'picker' | 'switch' | 'time' | 'reading';

/** A service call: its domain, the service, and its data. */
type Call = [domain: string, service: string, data: Record<string, string>];

/** Turns an entity that is set on or off to a value. */
const turn =
  (domain: string) =>
  (entity_id: string, value: string): Call => [
    domain,
    value === 'on' ? 'turn_on' : 'turn_off',
    { entity_id },
  ];

/**
 * Each kind of entity the panel draws itself, by its domain: how it is drawn,
 * and the call that puts it to a value. Home Assistant's own rows carry an
 * icon and cut a long name short, so these are drawn alike, here; any other
 * kind gets Home Assistant's row.
 */
const KINDS: Record<
  string,
  { control: Control; put?: (entity: string, value: string) => Call }
> = {
  select: {
    control: 'picker',
    put: (entity_id, option) => [
      'select',
      'select_option',
      { entity_id, option },
    ],
  },
  switch: { control: 'switch', put: turn('switch') },
  light: { control: 'switch', put: turn('light') },
  time: {
    control: 'time',
    put: (entity_id, time) => ['time', 'set_value', { entity_id, time }],
  },
  sensor: { control: 'reading' },
};

@customElement('litter-robot-controls-entity-row')
export class LitterRobotControlsEntityRow extends HassElement {
  static override readonly styles = styles;
  @property({ attribute: false }) entity = '';
  @property() label = '';
  @property() unit = '';
  @property({ type: Boolean }) date = false;
  /** Settings that reach the same device as this one, one command at a time. */
  @property({ attribute: false }) line?: SettingLine;
  private readonly _setting = new PendingSetting<string>(this, {
    entity: () => this.entity,
    reported: (state) => state.state,
    send: (value, entity) => this._put(entity, value),
    settleMs: TYPING_SETTLES_MS,
    line: () => this.line,
    failureHaptic: true,
  });
  /** The picker was last worked with a key. */
  private _keyed = false;
  private _native: (HTMLElement & { hass?: HomeAssistant }) | undefined;

  protected override get watched() {
    return [this.entity];
  }

  /** The row's own entity, and its registry entry (its name, its unit). */
  protected override hassChanged(previous: HomeAssistant): boolean {
    return (
      super.hassChanged(previous) ||
      previous.entities?.[this.entity] !== this.hass.entities?.[this.entity]
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('entity') || changed.has('label')) this._native = undefined;
  }

  private _choose(ev: Event): void {
    const option = (ev.currentTarget as HTMLSelectElement).value;
    const options = this.hass.states?.[this.entity]?.attributes['options'];
    if (!Array.isArray(options) || !options.includes(option)) return;
    this._setting.set(option);
    // Where arrow keys change a closed picker, each step is a change. Each
    // would be its own command to the robot, so a step waits for the
    // stepping to rest; a pick made with a pointer goes at once.
    if (!this._keyed) this._setting.flush();
  }

  private _toggle(ev: Event): void {
    const on = (ev.currentTarget as HTMLInputElement).checked;
    haptic('light');
    this._setting.set(on ? 'on' : 'off');
    this._setting.flush();
  }

  private _setTime(ev: Event): void {
    const time = (ev.currentTarget as HTMLInputElement).value;
    if (!/^\d\d:\d\d/.test(time)) {
      // a cleared field goes back to the time the robot has
      this.requestUpdate();
      return;
    }
    // A time field reports every digit and every step of its wheel; only the
    // time it rests on is sent.
    this._setting.set(`${time.slice(0, 5)}:00`);
  }

  /**
   * Asks Home Assistant to put an entity to a value, the way its kind takes
   * one: an option, a time, or on and off.
   * @param {string} entity - The entity
   * @param {string} value - The option, the time, or `on` or `off`
   * @returns {Promise<unknown>} Home Assistant's answer
   */
  private _put(entity: string, value: string): Promise<unknown> {
    const put = KINDS[computeDomain(entity)]?.put;
    if (!put) return Promise.resolve();
    return this.hass.callService(...put(entity, value));
  }

  private _error(): TemplateResult {
    const failed = this._setting.failed;
    return html`<p class="error" role="status" ?data-shown=${failed}>
      ${failed ? localize('controls.save_failed') : nothing}
    </p>`;
  }

  /** A state, or one of a picker's options, as the dashboard would word it. */
  private _format(current: HassEntity, value = current.state): string {
    if (value === UNKNOWN) return localize('controls.not_reported');
    const when = this.date ? Date.parse(value) : Number.NaN;
    if (!Number.isNaN(when)) return formatDate(this.hass, when);
    const formatted = this.hass.formatEntityState?.(current, value) ?? value;
    return this.unit && /^\d+$/.test(formatted)
      ? `${formatted} ${this.unit}`
      : formatted;
  }

  private _renderPicker(
    current: HassEntity,
    label: string,
    options: string[],
  ): TemplateResult {
    const value = this._setting.shown(current);
    const busy = this._setting.busy;
    return html`
      <label
        class="setting wraps picker-row"
        @click=${this._openPicker}
        @pointerdown=${() => {
          this._keyed = false;
        }}
      >
        <span class="name" id="setting-name">${label}</span
        ><span class="value" aria-hidden="true"
          >${this._format(current, value)}</span
        >
        <span class="indicator" aria-hidden="true"
          >${busy ? html`<i class="spin"></i>` : controlSymbol('picker', 12)}</span
        >
        <select
          aria-labelledby="setting-name"
          .value=${live(value)}
          aria-busy=${busy}
          ?disabled=${this._setting.blocked || current.state === UNAVAILABLE || !options.length}
          @blur=${this._setting.flush}
          @keydown=${(event: KeyboardEvent) => {
            this._keyed = true;
            if (
              event.key === 'Escape' &&
              window.CSS?.supports('selector(select:open)') &&
              (event.currentTarget as HTMLSelectElement).matches(':open')
            ) {
              event.stopPropagation();
            }
          }}
          @change=${this._choose}
        >
          ${options.includes(value) ? nothing : html`<option .value=${value} disabled selected>${this._format(current, value)}</option>`}
          ${options.map((option) => html`<option .value=${option} .selected=${live(option === value)}>${this._format(current, option)}</option>`)}
        </select>
      </label>
      ${this._error()}
    `;
  }

  /**
   * A click on the row beside the select opens its menu. A label on its own
   * only moves focus there, which reads as a row that did nothing.
   */
  private _openPicker(event: Event): void {
    const select = (event.currentTarget as HTMLElement).querySelector('select');
    if (!select || select.disabled || event.target === select) return;
    event.preventDefault();
    select.focus();
    try {
      select.showPicker?.();
    } catch {
      // showPicker() refused or missing: the select keeps focus
    }
  }

  /** A control that sits whole on the row, after the setting's name. */
  private _renderSetting(label: string, control: TemplateResult) {
    return html`<label class="setting">
        <span class="name" id="setting-name">${label}</span>
        ${control}
      </label>
      ${this._error()}`;
  }

  private _renderSwitch(current: HassEntity, label: string): TemplateResult {
    const value = this._setting.shown(current);
    // stays enabled while sending, so keyboard focus survives the change
    return this._renderSetting(
      label,
      html`<input
        type="checkbox"
        role="switch"
        aria-labelledby="setting-name"
        aria-busy=${this._setting.busy}
        .checked=${live(value === 'on')}
        ?disabled=${this._setting.blocked || isUnavailableState(current.state)}
        @change=${this._toggle}
      />`,
    );
  }

  private _renderTime(current: HassEntity, label: string): TemplateResult {
    const value = this._setting.shown(current);
    return this._renderSetting(
      label,
      html`<input
        type="time"
        aria-labelledby="setting-name"
        aria-busy=${this._setting.busy}
        .value=${live(value.slice(0, 5))}
        ?disabled=${this._setting.blocked || isUnavailableState(current.state)}
        @change=${this._setTime}
        @blur=${this._setting.flush}
      />`,
    );
  }

  private _openMoreInfo = (): void => moreInfo(this, this.entity);

  override render(): TemplateResult | typeof nothing {
    if (!this.entity) return nothing;
    const current = this.hass?.states?.[this.entity];
    const control = KINDS[computeDomain(this.entity)]?.control;
    if (current && control) {
      const label =
        this.label ||
        this.hass.entities?.[this.entity]?.name ||
        current.attributes.friendly_name ||
        this.entity;
      const options: unknown = current.attributes['options'];
      if (
        control === 'picker' &&
        Array.isArray(options) &&
        options.every((option) => typeof option === 'string')
      ) {
        return this._renderPicker(current, label, options);
      }
      if (control === 'switch') return this._renderSwitch(current, label);
      if (control === 'time') return this._renderTime(current, label);
      if (control === 'reading') {
        return html`<button
          type="button"
          class="setting wraps reading"
          @click=${this._openMoreInfo}
        >
          <span class="name">${label}</span
          ><span class="value">${this._format(current)}</span>
        </button>`;
      }
    }
    const helpers = getCardHelpers();
    if (!helpers) return nothing;
    this._native ??= helpers.createRowElement({
      entity: this.entity,
      ...(this.label ? { name: this.label } : {}),
    });
    this._native.hass = this.hass;
    return html`<div class="row-host" ?inert=${this._setting.blocked}>
      ${this._native}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-controls-entity-row': LitterRobotControlsEntityRow;
  }
}
