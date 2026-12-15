import '@/cards/components/controls/controls-entity-row';
import type { DutyReport } from '@/types/types';
import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import type {
  DeviceControls,
  NightLight,
  ScheduleDay,
} from '@common/device-controls';
import { dutyEntityIds } from '@common/duty-entities';
import { observeResize } from '@common/environment';
import { formatWeekday } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { fireEvent } from '@hass/common/dom/fire_event';
import equal from 'fast-deep-equal';
import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import '../status-panel/status-panel';
import '../status-panel/status-panel-item';
import { controlsEntityStyles as styles } from './controls-entity-styles';
import type { SheetContent } from './controls-sheet';
import { groupStyles } from './group-styles';
import './night-light';

/** The same accessible name on the menu button, panel and dialog. */
export const controlsLabel = (name?: string) =>
  name
    ? localize('controls.heading_for', { name })
    : localize('controls.heading');

@customElement('litter-robot-controls-entity')
export class LitterRobotControlsEntity
  extends HassElement
  implements SheetContent
{
  static override readonly styles = [styles, groupStyles];
  @property({ attribute: false }) duty: Partial<DutyReport> = {};
  @property({ type: Boolean, reflect: true }) panel = false;
  @property({ type: Boolean }) expanded = false;
  @property({ attribute: false }) label?: string;

  /** The panel can skip an unrelated update even when the card drew again. */
  @property({
    attribute: false,
    hasChanged: (now, before) => !equal(now, before),
  })
  controls?: DeviceControls;

  private _ids: string[] = [];

  /** The controls draw again only when an entity of this robot did. */
  protected override get watched() {
    return this._ids;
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
  private _sized: ResizeObserver | undefined;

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
            .duty=${this.duty}
          ></litter-robot-status-panel-item>`,
        )
      : nothing;
  }

  private _schedule(days: ScheduleDay[]) {
    const entries = days.map(({ index, enabled, start, end }) => {
      const name = formatWeekday(this.hass, index);
      return html`<section class="day" aria-label=${name}>
        ${enabled ? this._row(enabled, name) : html`<h3>${name}</h3>`}
        ${this._row(start, localize('controls.start_time'))}${this._row(end, localize('controls.end_time'))}
      </section>`;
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

  private _nightLight(light: NightLight) {
    return keyed(
      light.entity,
      html`<litter-robot-night-light
        .hass=${this.hass}
        .entity=${light.entity}
        .modeEntity=${light.mode}
        .presetEntity=${light.preset}
      ></litter-robot-night-light>`,
    );
  }

  private _renderTrigger(label: string): TemplateResult {
    return html`<button
      type="button"
      class="controls-button controls-menu-trigger"
      aria-label=${label}
      aria-expanded=${this.expanded}
      @click=${() => fireEvent(this, 'open-controls')}
    >
      <span>${controlSymbol('more', 22)}</span>
    </button>`;
  }

  /**
   * Group related settings in the controls panel.
   * @param {DeviceControls} controls - What the robot offers
   * @returns {unknown[]} The action buttons, the groups, then the filter, then the reset
   */
  private _rows(controls: DeviceControls): unknown[] {
    const { timing, lights, filter } = controls;
    const shown = (rows: unknown[]) => rows.filter((row) => row !== nothing);
    const group = (rows: unknown[]) => html`<div class="group">${rows}</div>`;
    const groups = [
      [
        this._row(timing.cycleDelay, localize('controls.cycle_delay'), {
          unit: localize('controls.minutes'),
        }),
        this._schedule(timing.schedule),
        this._row(timing.sleepStart, localize('controls.sleep_start')),
      ],
      [
        lights.nightLight
          ? this._nightLight(lights.nightLight)
          : this._row(lights.globeLight, localize('controls.globe_light')),
        this._row(lights.nightLightSwitch, localize('controls.night_light')),
        this._row(
          lights.globeBrightness,
          localize('controls.globe_brightness'),
        ),
        this._row(
          lights.panelBrightness,
          localize('controls.panel_brightness'),
        ),
        this._row(lights.panelLock, localize('controls.panel_lock')),
      ],
    ]
      .map(shown)
      .filter((rows) => rows.length)
      .map(group);
    // the filter's action sits on the sheet, close under the group it
    // belongs to, so it is filled exactly like the reset action below it
    const filterRows = shown([
      filter.next
        ? group([
            this._disclosure(
              localize('controls.filter'),
              this._row(filter.next, localize('controls.next_filter'), {
                date: true,
              }),
            ),
          ])
        : nothing,
      this._action('change_filter', filter.change),
    ]);
    return shown([
      // first, as on the card's face: they are what the card is most used for
      controls.actions.length
        ? html`<litter-robot-status-panel
            .hass=${this.hass}
            .duty=${this.duty}
          ></litter-robot-status-panel>`
        : nothing,
      ...groups,
      filterRows.length
        ? html`<div class="paired">${filterRows}</div>`
        : nothing,
      this._action('reset', controls.reset),
    ]);
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.panel)
      return this.label ? this._renderTrigger(this.label) : nothing;

    const heading = localize('controls.heading');
    const label = this.label ?? controlsLabel(this.duty.name);
    const rows = this.controls ? this._rows(this.controls) : [];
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
