import type { PetReport } from '@/types/types';
import { calendarDay } from '@common/day';
import { recorderTimeZone, viewerLanguage } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { memo } from '@common/memo';
import type { petWeek } from '@delegates/utils/pet-history';
import { DAY, type HistoryLength, pageEnd } from '@delegates/utils/pet-trend';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';
import { html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { guard } from 'lit/directives/guard.js';
import { controlSymbol } from '../control-symbol';
import { HassElement } from '../hass-element';
import { petHistory } from './history';
import { Scrub } from './scrub';
import { tile, visitBars, weightLine } from './trend-tiles';
import { chartStyles } from './week-styles';

const iso = (day: number) => new Date(day).toISOString().slice(0, 10);

// The sheet also listens for touch pulls independently of pointer capture.
const chartTouch = {
  passive: true,
  handleEvent: (event: TouchEvent) => event.stopPropagation(),
};

function formats(language: string | undefined) {
  const date = { month: 'short', day: 'numeric', timeZone: 'UTC' } as const;
  return {
    date: new Intl.DateTimeFormat(language, date),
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
  @state() private _length: HistoryLength = 7;
  @state() private _before: number | undefined;
  @state() private _day: number | undefined;
  @state() private _preview: number | undefined;

  private readonly _scrub = new Scrub(
    (day) => {
      this._preview = day;
    },
    (day, toggle) =>
      this._select(toggle && day === this._day ? undefined : day),
  );

  private get _today() {
    return calendarDay(Date.now(), recorderTimeZone(this.hass));
  }

  private readonly _history = petHistory(this, () =>
    this.active
      ? {
          pet: this.pet,
          trends: this.trends,
          length: this._length,
          before: this._before ?? this._today,
        }
      : undefined,
  );

  protected override hassChanged(previous: HomeAssistant) {
    return super.hassChanged(previous) || this._history.hassChanged(previous);
  }

  private readonly _outside = (event: PointerEvent) => {
    if (!event.composedPath().includes(this)) this._select();
  };

  private _select(day?: number) {
    this._scrub.cancel();
    if (day === this._day) return;
    if (day === undefined) {
      this.ownerDocument.removeEventListener(
        'pointerdown',
        this._outside,
        true,
      );
    } else if (this._day === undefined) {
      this.ownerDocument.addEventListener('pointerdown', this._outside, true);
    }
    this._day = day;
  }

  protected override willUpdate() {
    if (!this.active) this._select();
  }

  override disconnectedCallback() {
    this._select();
    super.disconnectedCallback();
  }

  private _navigate(before: number, day?: number) {
    this._before = before >= this._today ? undefined : before;
    this._select(day);
  }

  private _range(length: HistoryLength) {
    if (length === this._length) return this._select();
    const today = this._today;
    const anchor = this._day ?? (this._before ?? today) - DAY;
    this._length = length;
    this._navigate(pageEnd(today, length, anchor), this._day);
  }

  private _pick(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    if (!input.value) return this._select();
    const day = input.valueAsNumber;
    if (!Number.isFinite(day) || day >= this._today) return;
    const end = this._before ?? this._today;
    const inside = day < end && day >= end - this._length * DAY;
    this._navigate(inside ? end : pageEnd(this._today, this._length, day), day);
  }

  private _clear() {
    this._select();
    const target =
      this.renderRoot.querySelector<HTMLElement>('.plot') ??
      this.renderRoot.querySelector('input');
    target?.focus({ preventScroll: true });
  }

  private _keys(event: KeyboardEvent, days: number[], index: number) {
    let next = index;
    const forward = this.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight';
    switch (event.key) {
      case 'Escape':
        if (index < 0) return;
        event.stopPropagation();
        event.preventDefault();
        this._clear();
        return;
      case 'Home':
        next = -1;
        break;
      case 'End':
        next = days.length - 1;
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        next += event.key === forward ? 1 : -1;
        break;
      case 'ArrowUp':
        next++;
        break;
      case 'ArrowDown':
        next--;
        break;
      default:
        return;
    }
    event.preventDefault();
    this._select(days[Math.max(-1, Math.min(next, days.length - 1))]);
  }

  private _toolbar(range: string) {
    const today = this._today;
    const before = this._before ?? today;
    const days = this._length;
    return html`<div class="period">
      <div class="pager">
        <button class="previous" aria-label=${localize('week.previous', { days })}
          @click=${() => this._navigate(before - days * DAY)}>${controlSymbol('chevron', 13)}</button>
        <strong aria-live="polite">${range.replace(/\s*–\s*/g, '–')}</strong>
        <button class="next" aria-label=${localize('week.next', { days })}
          ?disabled=${before >= today}
          @click=${() => this._navigate(before + days * DAY)}>${controlSymbol('chevron', 13)}</button>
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
            .value=${this._day === undefined ? '' : iso(this._day)}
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
    const before = this._before ?? today;
    const first = before - this._length * DAY;
    const withYear =
      new Date(first).getUTCFullYear() !== new Date(today).getUTCFullYear();
    const range = (withYear ? fmt.withYear : fmt.date).formatRange(
      first,
      before - DAY,
    );
    const selected = this._preview ?? this._day;
    const index = selected === undefined ? -1 : days.indexOf(selected);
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

  private _selectedDate(day: string) {
    const content = html`<bdi>${day}</bdi><span class="dismiss" aria-hidden="true">${controlSymbol('close', 11)}</span>`;
    if (this._preview !== undefined) {
      return html`<span class="date-info preview" aria-hidden="true">${content}</span>`;
    }
    // A real button beside the slider keeps both controls keyboard accessible.
    return html`<button type="button" class="date-info clear"
      aria-label=${`${localize('week.clear')}, ${day}`} @click=${this._clear}>${content}</button>`;
  }

  private _charts(
    week: ReturnType<typeof petWeek>,
    fmt: ReturnType<typeof formats>,
    index: number,
    period: string,
  ) {
    const { days, weights, counts, measured, counted } = week;
    const { date, weightNumber, count } = fmt;
    const full = index === -1;
    const weight = full ? week.averageWeight : weights?.[index];
    const visits = full ? week.visitsPerDay : counts?.[index];
    const w = weight == null ? undefined : weightNumber.format(weight);
    const v = visits == null ? undefined : count.format(visits);
    const rate = full ? localize('week.rate') : '';
    const missing = localize('trend.no_data');
    const average = localize('week.average');
    const visitsLabel = localize('week.visits');
    const coverage = (known: number[]) =>
      full && known.length && known.length < days.length
        ? localize('week.partial', { known: known.length, days: days.length })
        : '';
    const value = [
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
      <div class="chart-pair" ?data-paired=${!!(weights && counts)}>
        <div class="plot" role="slider" tabindex="0" aria-label=${history} ?data-inspecting=${!full}
          aria-valuemin="0" aria-valuemax=${days.length} aria-valuenow=${index + 1} aria-valuetext=${value}
          @touchstart=${chartTouch}
          @pointerdown=${(e: PointerEvent) => this._scrub.start(e, days)}
          @pointermove=${(e: PointerEvent) => this._scrub.move(e, days, this._day !== undefined && days.includes(this._day))}
          @pointerup=${(e: PointerEvent) => this._scrub.end(e, days)}
          @pointercancel=${() => this._scrub.cancel()}
          @lostpointercapture=${() => this._scrub.cancel()}
          @pointerleave=${() => this._scrub.leave()}
          @keydown=${(ev: KeyboardEvent) => this._keys(ev, days, index)}>
          ${weights ? tile(average, w, this.unit, weightLine(weights, measured, index), measured.length, days.length) : nothing}
          ${counts ? tile(visitsLabel, v, rate, visitBars(counts, counted, index), counted.length, days.length) : nothing}
        </div>
        ${full ? nothing : this._selectedDate(period)}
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
