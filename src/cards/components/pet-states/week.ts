import type { PetReport } from '@/types/types';
import { calendarDay, DAY } from '@common/day';
import { recorderTimeZone, viewerLanguage } from '@common/frontend-hass';
import { haptic } from '@common/haptic';
import { localize } from '@common/localize';
import { memo } from '@common/memo';
import { type ChartPointer, WeekCursor } from '@common/week-cursor';
import type { petWeek } from '@delegates/utils/pet-history';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';
import { html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { guard } from 'lit/directives/guard.js';
import { controlSymbol } from '../control-symbol';
import { HassElement } from '../hass-element';
import { petHistory } from './history';
import { dayLabels, metric, visitBars, weightLine } from './trend-tiles';
import { chartStyles } from './week-styles';

const iso = (day: number) => new Date(day).toISOString().slice(0, 10);

function formats(language: string | undefined) {
  const date = { month: 'short', day: 'numeric', timeZone: 'UTC' } as const;
  return {
    date: new Intl.DateTimeFormat(language, date),
    weekday: new Intl.DateTimeFormat(language, {
      weekday: 'short',
      timeZone: 'UTC',
    }),
    withYear: new Intl.DateTimeFormat(language, { ...date, year: 'numeric' }),
    weightNumber: new Intl.NumberFormat(language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    count: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }),
  };
}
const byLanguage = new Map<string | undefined, ReturnType<typeof formats>>();

/** One rolling page and one date selection for both of this pet's metrics. */
export class PetWeek extends HassElement {
  static override readonly styles = chartStyles;
  @property({ attribute: false }) pet!: PetReport;
  @property({ attribute: false }) trends!: Record<PetMetric, string[]>;
  @property({ attribute: false }) active = false;
  @property() unit = '';
  @property() name = '';
  /** Decides the page, the selected day and the preview. */
  private readonly _cursor = new WeekCursor();
  @state() private _view = this._cursor.view;

  private get _today() {
    return calendarDay(Date.now(), recorderTimeZone(this.hass));
  }

  private readonly _history = petHistory(this, () =>
    this.active
      ? {
          pet: this.pet,
          trends: this.trends,
          length: this._view.length,
          before: this._cursor.end(this._today),
        }
      : undefined,
  );

  protected override hassChanged(previous: HomeAssistant) {
    return super.hassChanged(previous) || this._history.hassChanged(previous);
  }

  private readonly _outside = (event: PointerEvent) => {
    if (!event.composedPath().includes(this)) this._clear();
  };

  /** Takes up what the cursor decided, and listens outside while a day is selected. */
  private _sync() {
    const view = this._cursor.view;
    if (view.day === undefined && this._view.day !== undefined) {
      this.ownerDocument.removeEventListener(
        'pointerdown',
        this._outside,
        true,
      );
    } else if (view.day !== undefined && this._view.day === undefined) {
      this.ownerDocument.addEventListener('pointerdown', this._outside, true);
    }
    this._view = view;
  }

  private _clear() {
    this._cursor.clear();
    this._sync();
  }

  protected override willUpdate() {
    if (!this.active) this._clear();
  }

  override disconnectedCallback() {
    this._clear();
    super.disconnectedCallback();
  }

  private _turn(by: -1 | 1) {
    this._cursor.turn(by, this._today);
    this._sync();
  }

  private _range(length: 7 | 30) {
    this._cursor.range(length, this._today);
    this._sync();
  }

  private _pick(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    this._cursor.pick(
      input.value ? input.valueAsNumber : undefined,
      this._today,
    );
    this._sync();
  }

  private _clearAndFocus() {
    this._clear();
    this._focusCharts();
  }

  private _focusCharts() {
    const target =
      this.renderRoot.querySelector<HTMLElement>('.plot') ??
      this.renderRoot.querySelector('input');
    target?.focus({ preventScroll: true });
  }

  /** Both drawings share the same span. Measure it on press and hover only. */
  private _pointer(event: PointerEvent, measure: boolean): ChartPointer {
    const plot = event.currentTarget as HTMLElement;
    const rect = measure ? plot.getBoundingClientRect() : undefined;
    return {
      id: event.pointerId,
      x: event.clientX,
      tile: rect && {
        left: rect.left,
        width: rect.width,
        rtl: plot.matches(':dir(rtl)'),
      },
    };
  }

  private _press(event: PointerEvent, days: number[]) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (!this._cursor.press(this._pointer(event, true), days)) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this._sync();
  }

  private _move(event: PointerEvent, days: number[]) {
    const hover = event.pointerType === 'mouse' && !event.buttons;
    const previous = this._view.preview;
    this._cursor.move({ ...this._pointer(event, hover), hover }, days);
    this._sync();
    if (event.pointerType === 'touch' && this._view.preview !== previous) {
      haptic('selection');
    }
  }

  private _release(event: PointerEvent, days: number[]) {
    this._cursor.release(this._pointer(event, false), days);
    this._sync();
  }

  private _cancel() {
    this._cursor.cancel();
    this._sync();
  }

  private _leave() {
    this._cursor.leave();
    this._sync();
  }

  private _keys(event: KeyboardEvent, days: number[]) {
    const taken = this._cursor.key(event.key, days, this.matches(':dir(rtl)'));
    if (!taken) return;
    event.preventDefault();
    this._sync();
    if (taken !== 'clear') return;
    // Escape cleared a day: the sheet stays open and the charts keep focus.
    event.stopPropagation();
    this._focusCharts();
  }

  private _toolbar(range: string) {
    const today = this._today;
    const before = this._cursor.end(today);
    const days = this._view.length;
    return html`<div class="period">
      <div class="pager">
        <button class="previous" aria-label=${localize('week.previous', { days })}
          @click=${() => this._turn(-1)}>${controlSymbol('chevron', 13)}</button>
        <strong aria-live="polite">${range.replace(/\s*–\s*/g, '–')}</strong>
        <button class="next" aria-label=${localize('week.next', { days })}
          ?disabled=${before >= today}
          @click=${() => this._turn(1)}>${controlSymbol('chevron', 13)}</button>
      </div>
      <div class="tools">
        <div class="ranges">${([7, 30] as const).map(
          (length) => html`
          <button aria-pressed=${length === days} aria-label=${localize('week.length', { days: length })}
            @click=${() => this._range(length)}>${localize('week.span', { days: length })}</button>`,
        )}</div>
        <label class="calendar">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="3"/>
            <path d="M7 2v5m10-5v5M3 10h18M8 14h1m4 0h3m-8 3.5h1"/>
          </svg>
          <input type="date" aria-label=${localize('week.pick')} max=${iso(today - DAY)}
            .value=${this._view.day === undefined ? '' : iso(this._view.day)}
            @change=${this._pick} />
        </label>
      </div>
    </div>`;
  }

  override render() {
    if (!this.active || !this.hass) return nothing;
    const week = this._history.page(this.pet);
    const { days, measured, counted, quiet } = week;
    const status = this._history.failed
      ? html`<div class="notice" role="status">
          ${localize('trend.error')} <button @click=${this._history.retry}>${localize('retry')}</button>
        </div>`
      : this._history.pending
        ? html`<div role="status" class="notice">${localize('trend.loading')}</div>`
        : nothing;

    const language = viewerLanguage(this.hass);
    const fmt = memo(byLanguage, language, () => formats(language));
    const today = this._today;
    const before = this._cursor.end(today);
    const first = before - this._view.length * DAY;
    const withYear =
      new Date(first).getUTCFullYear() !== new Date(today).getUTCFullYear();
    const range = (withYear ? fmt.withYear : fmt.date).formatRange(
      first,
      before - DAY,
    );
    const index = this._cursor.index(days);
    const day = index === -1 ? undefined : fmt.date.format(days[index]!);
    const empty = !measured.length && !counted.length;
    // Keep the focused pager mounted while a page is loading or empty.
    return html`${this._toolbar(range)}
      ${status}
      ${
        empty
          ? status === nothing
            ? html`<div class="notice">${localize('trend.empty')}
                ${day ? this._selectedDate(day) : nothing}
              </div>`
            : nothing
          : quiet
            ? html`<div class="notice">${localize('week.none')}
              ${day ? this._selectedDate(day) : nothing}
              ${measured.length ? html`<small>${localize('week.saved')}</small>` : nothing}
            </div>`
            : this._charts(week, fmt, index, day ?? range)
      }
    `;
  }

  private _selectedDate(day: string, weekday?: string) {
    const content = html`${weekday ? html`<span class="weekday">${weekday}</span>` : nothing}
      <bdi>${day}</bdi>`;
    if (this._view.preview !== undefined) {
      return html`<span class="date-info preview" aria-hidden="true">${content}</span>`;
    }
    // A real button beside the slider keeps both controls keyboard accessible.
    return html`<button type="button" class="date-info clear"
      aria-label=${[localize('week.clear'), weekday, day].filter(Boolean).join(', ')} @click=${this._clearAndFocus}>
      ${content}<span class="dismiss" aria-hidden="true">${controlSymbol('close', 11)}</span>
    </button>`;
  }

  private _charts(
    week: ReturnType<typeof petWeek>,
    fmt: ReturnType<typeof formats>,
    index: number,
    period: string,
  ) {
    const { days, weights, counts, measured, counted } = week;
    const { date, weekday, weightNumber, count } = fmt;
    const full = index === -1;
    const dayName = full ? undefined : weekday.format(days[index]!);
    const weight = full ? week.averageWeight : weights?.[index];
    const visits = full ? week.visitsPerDay : counts?.[index];
    const w = weight == null ? undefined : weightNumber.format(weight);
    const v = visits == null ? undefined : count.format(visits);
    const widestWeight = measured.length
      ? weightNumber.format(Math.max(...measured))
      : undefined;
    const averageVisits =
      week.visitsPerDay === undefined
        ? undefined
        : count.format(week.visitsPerDay);
    const perDay = localize('week.rate');
    const rate = full ? perDay : '';
    const missing = localize('trend.no_data');
    const average = localize('week.average');
    const visitsLabel = localize('week.visits');
    const coverage = (known: number[]) =>
      full && known.length && known.length < days.length
        ? localize('week.partial', { known: known.length, days: days.length })
        : '';
    const value = [
      dayName,
      period,
      weights &&
        [average, w ?? missing, w && this.unit, coverage(measured)]
          .filter(Boolean)
          .join(' '),
      counts &&
        [visitsLabel, v ?? missing, v && rate, coverage(counted)]
          .filter(Boolean)
          .join(' '),
    ]
      .filter(Boolean)
      .join(', ');
    const history = localize('week.history', { name: this.name });
    const missingCell = html`<span role="img" aria-label=${missing}>—</span>`;
    return html`
      <div class="chart-pair" ?data-paired=${!!(weights && counts)} ?data-inspecting=${!full}>
        <div class="readings">
          ${weights ? metric('weight', average, [w, this.unit], [widestWeight, this.unit], measured.length, days.length) : nothing}
          ${counts ? metric('visits', visitsLabel, [v, rate], [averageVisits, perDay], counted.length, days.length) : nothing}
          <span class="averages" aria-hidden="true">${localize('week.averages')}</span>
          ${full ? nothing : this._selectedDate(period, dayName)}
        </div>
        <div class="plot" data-own-drag role="slider" tabindex="0" aria-label=${history}
          aria-valuemin="0" aria-valuemax=${days.length} aria-valuenow=${index + 1} aria-valuetext=${value}
          @pointerdown=${(e: PointerEvent) => this._press(e, days)}
          @pointermove=${(e: PointerEvent) => this._move(e, days)}
          @pointerup=${(e: PointerEvent) => this._release(e, days)}
          @pointercancel=${this._cancel}
          @lostpointercapture=${this._cancel}
          @pointerleave=${this._leave}
          @keydown=${(ev: KeyboardEvent) => this._keys(ev, days)}>
          ${weights ? weightLine(weights, measured, index) : nothing}
          ${counts ? visitBars(counts, counted, index) : nothing}
          ${guard([days, fmt], () => dayLabels(days, weekday, date))}
        </div>
      </div>
      ${guard(
        [week, this.unit, history, fmt, average, visitsLabel],
        () => html`
      <details>
        <summary>${localize('week.daily')}${controlSymbol('chevron', 11)}</summary>
        <table aria-label=${history}>
          <thead><tr><th scope="col">${localize('week.day')}</th>
          ${weights ? html`<th scope="col">${average}</th>` : nothing}
          ${counts ? html`<th scope="col">${visitsLabel}</th>` : nothing}</tr></thead>
          <tbody>${days.map(
            (day, i) => html`<tr><th scope="row">${date.format(day)}</th>
          ${weights ? html`<td>${weights[i] == null ? missingCell : [weightNumber.format(weights[i]!), this.unit].filter(Boolean).join(' ')}</td>` : nothing}
          ${counts ? html`<td>${counts[i] == null ? missingCell : count.format(counts[i]!)}</td>` : nothing}</tr>`,
          )}</tbody>
        </table>
      </details>`,
      )}
    `;
  }
}
