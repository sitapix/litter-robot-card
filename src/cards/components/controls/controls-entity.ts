import '@/cards/components/controls/controls-entity-row';
import { WEEKDAYS, type DutyReport } from '@/types/types';
import { controlSymbol } from '@cards/components/control-symbol';
import { dutyEntityIds } from '@common/duty-entities';
import { observeResize } from '@common/environment';
import { formatWeekday } from '@common/frontend-hass';
import { entitiesChanged, soleHassChange } from '@common/hass-changed';
import { localize } from '@common/localize';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HomeAssistant } from '@hass/types';
import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import '../status-panel/status-panel-item';
import { controlsEntityStyles as styles } from './controls-entity-styles';
import { groupStyles } from './group-styles';
import './night-light';

@customElement('litter-robot-controls-entity')
export class LitterRobotControlsEntity extends LitElement {
  static override readonly styles = [styles, groupStyles];
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) duty: Partial<DutyReport> = {};
  @property({ type: Boolean, reflect: true }) panel = false;
  @property({ type: Boolean }) expanded = false;

  private _ids: string[] = [];

  /**
   * Home Assistant hands over a new `hass` whenever anything in the house
   * changes. The controls draw again only when an entity of this robot did.
   */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const previous = soleHassChange(changed);
    if (!previous || !this.hass) return true;
    return entitiesChanged(previous, this.hass, this._ids);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('duty')) this._ids = dutyEntityIds(this.duty);
  }

  protected override firstUpdated(): void {
    if (this.panel) {
      this.renderRoot
        .querySelector<HTMLButtonElement>('.panel-close')
        ?.focus({ preventScroll: true });
    }
  }

  /** The list that scrolls inside the panel, for whatever frames the panel. */
  get scroller(): HTMLElement | null {
    return this.renderRoot.querySelector('.controls-rows');
  }

  /** The rows themselves, which grow and shrink as their groups open. */
  get list(): HTMLElement | null {
    return this.renderRoot.querySelector('.controls-list');
  }

  focusTrigger(): void {
    this.renderRoot
      .querySelector<HTMLButtonElement>('.controls-menu-trigger')
      ?.focus({ preventScroll: true });
  }

  private _close(): void {
    fireEvent(this, 'close-controls');
  }

  /** Watches the rows for growing or shrinking, as when a group opens. */
  private _sized?: ResizeObserver;

  protected override updated(): void {
    // only the panel has rows to watch; the button that opens it has none
    const rows = this.panel && !this._sized ? this.scroller : null;
    if (!rows) return;
    this._sized = observeResize(
      rows.firstElementChild ? [rows, rows.firstElementChild] : [rows],
      () => this._edges(rows),
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._sized?.disconnect();
    this._sized = undefined;
  }

  private _onScroll(event: Event): void {
    this._edges(event.currentTarget as HTMLElement);
  }

  /**
   * Marks which ends of the list have rows out of sight: the heading takes its
   * material once rows slide under it, and the bottom fades while more wait below.
   * @param {HTMLElement} rows - The scrolling list
   */
  private _edges(rows: HTMLElement): void {
    const view = rows.parentElement;
    view?.toggleAttribute('data-scrolled', rows.scrollTop > 0);
    view?.toggleAttribute(
      'data-more',
      rows.scrollHeight - rows.scrollTop - rows.clientHeight > 4,
    );
  }

  private _onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    event.preventDefault();
    this._close();
  }

  private _row(
    entity: string | null | undefined,
    label: string,
    options: { unit?: string; date?: boolean } = {},
  ) {
    return entity
      ? keyed(
          entity,
          html`<litter-robot-controls-entity-row
            .hass=${this.hass}
            .entity=${entity}
            .label=${label}
            .unit=${options.unit ?? ''}
            .date=${!!options.date}
          ></litter-robot-controls-entity-row>`,
        )
      : nothing;
  }

  private _action(type: 'reset' | 'change_filter', entity?: string | null) {
    return entity
      ? keyed(
          entity,
          html`<litter-robot-status-panel-item
            item-type=${type}
            .hass=${this.hass}
            .entity=${entity}
            .statusEntity=${this.duty.status ?? null}
            .onlineEntity=${this.duty.online ?? null}
          ></litter-robot-status-panel-item>`,
        )
      : nothing;
  }

  private _liveEntity(id?: string | null): string | undefined {
    return id && this.hass?.states?.[id] ? id : undefined;
  }

  private _schedule() {
    const entries = WEEKDAYS.flatMap((day, index) => {
      const settings = this.duty.sleep_schedule?.[day];
      if (!settings) return [];
      const enabled = this._liveEntity(settings.enabled);
      const start = this._liveEntity(settings.start);
      const end = this._liveEntity(settings.end);
      if (!enabled && !start && !end) return [];
      const name = formatWeekday(this.hass, index);
      return [
        html`<section class="day" aria-label=${name}>
          ${enabled ? this._row(enabled, name) : html`<h3>${name}</h3>`}
          ${this._row(start, localize('controls.start_time'))}${this._row(end, localize('controls.end_time'))}
        </section>`,
      ];
    });
    return entries.length
      ? this._disclosure(localize('controls.sleep_schedule'), entries)
      : nothing;
  }

  private _disclosure(title: string, body: unknown): TemplateResult {
    return html`<details>
      <summary><span>${title}</span>${controlSymbol('chevron', 14)}</summary>
      <div class="group-body">${body}</div>
    </details>`;
  }

  /** Whether the panel would have a row to show, without building one. */
  private _hasControls(): boolean {
    const duty = this.duty;
    return (
      !!(
        duty.cycle_delay ||
        duty.sleep_start ||
        duty.globe_light ||
        duty.night_light_switch ||
        duty.globe_brightness ||
        duty.brightness_level ||
        duty.panel_lockout ||
        duty.reset
      ) ||
      [
        duty.night_light,
        duty.next_filter_replacement,
        duty.change_filter,
        ...WEEKDAYS.flatMap((day) => {
          const settings = duty.sleep_schedule?.[day];
          return settings
            ? [settings.enabled, settings.start, settings.end]
            : [];
        }),
      ].some((id) => this._liveEntity(id))
    );
  }

  private _renderTrigger(label: string): TemplateResult | typeof nothing {
    return this._hasControls()
      ? html` <button
          type="button"
          class="controls-button controls-menu-trigger"
          aria-label=${label}
          aria-expanded=${this.expanded}
          @click=${() => fireEvent(this, 'open-controls')}
        >
          <span>${controlSymbol('more', 22)}</span>
        </button>`
      : nothing;
  }

  override render(): TemplateResult | typeof nothing {
    const duty = this.duty;
    const heading = localize('controls.heading');
    const label = duty.name
      ? localize('controls.heading_for', { name: duty.name })
      : heading;
    if (!this.panel) return this._renderTrigger(label);
    const nightLight = this._liveEntity(duty.night_light);
    const nextFilter = this._liveEntity(duty.next_filter_replacement);
    const changeFilter = this._liveEntity(duty.change_filter);
    const shown = (rows: unknown[]) => rows.filter((row) => row !== nothing);
    const group = (rows: unknown[]) => html`<div class="group">${rows}</div>`;
    // Rows that belong together share a group, the way a settings list sets them.
    const groups = [
      [
        this._row(duty.cycle_delay, localize('controls.cycle_delay'), {
          unit: localize('controls.minutes'),
        }),
        this._schedule(),
        // a Litter-Robot 3 sleeps for eight hours from one nightly time
        this._row(duty.sleep_start, localize('controls.sleep_start')),
      ],
      [
        nightLight
          ? keyed(
              nightLight,
              html`<litter-robot-night-light
                .hass=${this.hass}
                .entity=${nightLight}
                .modeEntity=${duty.globe_light}
                .presetEntity=${duty.globe_brightness}
              ></litter-robot-night-light>`,
            )
          : this._row(duty.globe_light, localize('controls.globe_light')),
        // a Litter-Robot 3 has a plain on/off night light and nothing finer
        nightLight || duty.globe_light
          ? nothing
          : this._row(
              duty.night_light_switch,
              localize('controls.night_light'),
            ),
        nightLight
          ? nothing
          : this._row(
              duty.globe_brightness,
              localize('controls.globe_brightness'),
            ),
        this._row(duty.brightness_level, localize('controls.panel_brightness')),
        this._row(duty.panel_lockout, localize('controls.panel_lock')),
      ],
    ]
      .map(shown)
      .filter((rows) => rows.length)
      .map(group);
    // the filter's action sits on the sheet, close under the group it
    // belongs to, so it is filled exactly like the reset action below it
    const filterRows = shown([
      nextFilter
        ? group([
            this._disclosure(
              localize('controls.filter'),
              this._row(nextFilter, localize('controls.next_filter'), {
                date: true,
              }),
            ),
          ])
        : nothing,
      this._action('change_filter', changeFilter),
    ]);
    const rows = shown([
      ...groups,
      filterRows.length
        ? html`<div class="paired">${filterRows}</div>`
        : nothing,
      this._action('reset', duty.reset),
    ]);
    return html`
      <section
        class="controls-view"
        aria-label=${label}
        @keydown=${this._onKeyDown}
      >
        <header class="panel-heading">
          <h2>${heading}</h2>
          <button
            type="button"
            class="controls-button panel-close"
            aria-label=${this.hass?.localize?.('ui.common.close') || localize('controls.close')}
            @click=${this._close}
          >
            <span>${controlSymbol('close', 17)}</span>
          </button>
        </header>
        <div class="controls-rows" @scroll=${this._onScroll}>
          <div class="controls-list">
            ${rows.length ? rows : html`<p>${localize('controls.none')}</p>`}
          </div>
        </div>
      </section>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-controls-entity': LitterRobotControlsEntity;
  }

  /** The panel asks whatever holds it to be opened or closed; both events cross shadow roots. */
  interface HASSDomEvents {
    'open-controls': undefined;
    'close-controls': undefined;
  }
}
