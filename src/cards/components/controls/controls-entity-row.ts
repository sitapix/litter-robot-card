import { controlSymbol } from '@cards/components/control-symbol';
import {
  SENT_HOLD_MS,
  SentRequest,
  TYPING_SETTLES_MS,
} from '@cards/components/sent-request';
import { formatDate } from '@common/frontend-hass';
import { haptic } from '@common/haptic';
import { entitiesChanged, soleHassChange } from '@common/hass-changed';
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
import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { controlsEntityRowStyles as styles } from './controls-entity-row-styles';

@customElement('litter-robot-controls-entity-row')
export class LitterRobotControlsEntityRow extends LitElement {
  static override readonly styles = styles;
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) entity = '';
  @property() label = '';
  @property() unit = '';
  @property({ type: Boolean }) date = false;
  @property({ type: Boolean }) disabled = false;
  @state() private _selection?: string;
  private readonly _request = new SentRequest(this);
  private _announced = false;
  /** A time being typed, or an option being stepped to, not yet sent. */
  @state() private _typed?: string;
  /** The picker was last worked with a key, not a pointer. */
  private _keyed = false;

  private get _sending(): boolean {
    return this._request.phase === 'sending';
  }

  private get _failed(): boolean {
    return this._request.phase === 'error';
  }
  private _native?: HTMLElement & { hass?: HomeAssistant };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._clearFeedback();
    this._typed = undefined;
  }

  /**
   * Home Assistant hands over a new `hass` whenever any entity changes; the
   * row only draws again when its own entity, or how it is worded, did.
   */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const previous = soleHassChange(changed);
    if (!previous || !this.hass) return true;
    return (
      entitiesChanged(previous, this.hass, [this.entity]) ||
      previous.entities?.[this.entity] !== this.hass.entities?.[this.entity] ||
      previous.locale !== this.hass.locale
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('entity') || changed.has('label')) this._native = undefined;
    if (changed.has('entity')) {
      this._clearFeedback();
    } else if (changed.has('hass')) {
      const previous = changed.get('hass')?.states?.[this.entity];
      const current = this.hass?.states?.[this.entity];
      const options = current?.attributes.options;
      if (
        previous?.state !== current?.state ||
        (this._selection !== undefined &&
          Array.isArray(options) &&
          !options.includes(this._selection))
      ) {
        this._selection = undefined;
      }
    }
  }

  private _clearFeedback(): void {
    this._request.reset();
    this._announce(false);
    this._selection = undefined;
  }

  /** Tells whoever holds the row that a change is, or is no longer, on its way. */
  private _announce(sending: boolean): void {
    if (sending === this._announced) return;
    this._announced = sending;
    this.dispatchEvent(
      new window.CustomEvent('setting-pending', { detail: sending }),
    );
  }

  private _choose(ev: Event): void {
    const option = (ev.currentTarget as HTMLSelectElement).value;
    const options = this.hass.states?.[this.entity]?.attributes.options;
    if (!Array.isArray(options) || !options.includes(option)) return;
    this._typed = option;
    // Where arrow keys change a closed picker, each step is a change. Each
    // would be its own command to the robot, so wait for the stepping to rest.
    this._request.defer(this._sendTyped, TYPING_SETTLES_MS);
    if (!this._keyed) this._request.flush();
  }

  private _toggle(ev: Event): void {
    const on = (ev.currentTarget as HTMLInputElement).checked;
    haptic('light');
    void this._send(
      on ? 'on' : 'off',
      computeDomain(this.entity),
      on ? 'turn_on' : 'turn_off',
    );
  }

  private _setTime(ev: Event): void {
    const time = (ev.currentTarget as HTMLInputElement).value;
    if (!/^\d\d:\d\d/.test(time)) {
      // a cleared field goes back to the time the robot has
      this.requestUpdate();
      return;
    }
    // A time field reports every digit and every step of its wheel. Each
    // would be its own command to the robot, so wait for the typing to settle.
    this._typed = `${time.slice(0, 5)}:00`;
    this._request.defer(this._sendTyped, TYPING_SETTLES_MS);
  }

  /** Sends the typed time or the option stepped to, once it has settled. */
  private _sendTyped = (): void => {
    const value = this._typed;
    if (value === undefined) return;
    this._typed = undefined;
    if (computeDomain(this.entity) === 'select') {
      void this._send(value, 'select', 'select_option', { option: value });
    } else {
      void this._send(value, 'time', 'set_value', { time: value });
    }
  };

  /**
   * Shows the new value at once, sends it, and falls back to what the entity
   * reports if the send fails.
   */
  private async _send(
    value: string,
    domain: string,
    service: string,
    data: Record<string, unknown> = {},
  ): Promise<void> {
    const id = this.entity;
    const current = this.hass.states?.[id];
    if (
      !current ||
      this.disabled ||
      current.state === UNAVAILABLE ||
      this._sending ||
      value === (this._selection ?? current.state)
    ) {
      // the control already moved; draw again so it shows what is true
      this.requestUpdate();
      return;
    }
    this._selection = value;
    this._announce(true);
    const forget = () => {
      this._selection = undefined;
    };
    await this._request.send(
      () => this.hass.callService(domain, service, { entity_id: id, ...data }),
      {
        holdMs: SENT_HOLD_MS,
        current: () => id === this.entity,
        settled: (failed) => {
          this._announce(false);
          if (!failed) return;
          haptic('failure');
          forget();
        },
        released: forget,
      },
    );
  }

  private _error(): TemplateResult {
    return html`<p class="error" role="status" ?data-shown=${this._failed}>
      ${this._failed ? localize('controls.save_failed') : nothing}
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
    const value = this._typed ?? this._selection ?? current.state;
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
          >${this._sending ? html`<i class="spin"></i>` : controlSymbol('picker', 12)}</span
        >
        <select
          aria-labelledby="setting-name"
          .value=${live(value)}
          aria-busy=${this._sending}
          ?disabled=${this.disabled || current.state === UNAVAILABLE || !options.length}
          @blur=${this._request.flush}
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
      // not allowed here, or not supported: the select keeps focus
    }
  }

  /** A control that sits whole on the row, after the setting's name. */
  private _renderSetting(label: string, control: TemplateResult) {
    return html`<div class="setting">
        <span class="name" id="setting-name">${label}</span>
        ${control}
      </div>
      ${this._error()}`;
  }

  private _renderSwitch(current: HassEntity, label: string): TemplateResult {
    const value = this._selection ?? current.state;
    // not disabled while sending: that would drop keyboard focus mid-change
    return this._renderSetting(
      label,
      html`<input
        type="checkbox"
        role="switch"
        aria-labelledby="setting-name"
        aria-busy=${this._sending}
        .checked=${live(value === 'on')}
        ?disabled=${this.disabled || isUnavailableState(current.state)}
        @change=${this._toggle}
      />`,
    );
  }

  private _renderTime(current: HassEntity, label: string): TemplateResult {
    const value = this._typed ?? this._selection ?? current.state;
    return this._renderSetting(
      label,
      html`<input
        type="time"
        aria-labelledby="setting-name"
        aria-busy=${this._sending}
        .value=${live(value.slice(0, 5))}
        ?disabled=${this.disabled || isUnavailableState(current.state)}
        @change=${this._setTime}
        @blur=${this._request.flush}
      />`,
    );
  }

  private _openMoreInfo = (): void => moreInfo(this, this.entity);

  override render(): TemplateResult | typeof nothing {
    if (!this.entity) return nothing;
    const current = this.hass?.states?.[this.entity];
    // Home Assistant's own rows carry an icon and cut a long name short, so
    // every kind of entity the panel knows is drawn here, alike.
    if (current) {
      const domain = computeDomain(this.entity);
      const label =
        this.label ||
        this.hass.entities?.[this.entity]?.name ||
        current.attributes.friendly_name ||
        this.entity;
      const options: unknown = current.attributes.options;
      if (
        domain === 'select' &&
        Array.isArray(options) &&
        options.every((option) => typeof option === 'string')
      ) {
        return this._renderPicker(current, label, options);
      }
      if (domain === 'switch' || domain === 'light') {
        return this._renderSwitch(current, label);
      }
      if (domain === 'time') return this._renderTime(current, label);
      if (domain === 'sensor') {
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
    return html`<div class="row-host" ?inert=${this.disabled}>
      ${this._native}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-controls-entity-row': LitterRobotControlsEntityRow;
  }
}
