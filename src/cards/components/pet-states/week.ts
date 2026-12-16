import { viewerLanguage } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { type PetSeries, petWeek } from '@delegates/utils/pet-history';
import { html, nothing, svg } from 'lit';
import { property, state } from 'lit/decorators.js';
import { controlSymbol } from '../control-symbol';
import { HassElement } from '../hass-element';
import { chartStyles } from './week-styles';

export interface WeekRead {
  series: PetSeries | undefined;
  pending: boolean;
  error: boolean;
  retry(): void;
}

type Values = (number | null)[];
const x = (i: number) => 22 + i * 44;

function line(values: Values, known: number[], selected: number) {
  const lo = Math.min(...known);
  const hi = Math.max(...known);
  // Leave small fluctuations small. A gap starts a new segment.
  const span = Math.max(hi - lo, Math.abs(hi) * 0.04, 0.01);
  const y = (n: number) => 22 - (32 * (n - (hi + lo) / 2)) / span;
  const d = values
    .map((n, i) =>
      n === null
        ? ''
        : `${i && values[i - 1] !== null ? 'L' : 'M'}${x(i)} ${y(n)}`,
    )
    .join(' ');
  return svg`<path d=${d} fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round"/>
    ${values.map((n, i) => (n === null ? nothing : svg`<circle cx=${x(i)} cy=${y(n)} r=${i === selected ? 4.5 : 3} class=${i === selected ? 'point' : ''}/>`))}`;
}

function bars(counts: Values, known: number[], selected: number) {
  const ceiling = Math.max(1, ...known);
  return counts.map((n, i) => {
    if (n === null) return nothing;
    const height = (n / ceiling) * 38;
    return svg`<rect class=${selected >= 0 && selected !== i ? 'other' : ''} x=${x(i) - 11} width="22" y=${42 - height} height=${height} rx="4"/>`;
  });
}

/** One date selection for all of this pet's readings. */
export class PetWeek extends HassElement {
  static override readonly styles = chartStyles;
  @property({ attribute: false }) weight?: WeekRead;
  @property({ attribute: false }) visits?: WeekRead;
  @property() unit = '';
  @property() name = '';
  @state() private _day: number | undefined;

  private _keys(event: KeyboardEvent, days: number[], index: number) {
    let next = index;
    const forward = this.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight';
    switch (event.key) {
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
    this._day = days[Math.max(-1, Math.min(next, days.length - 1))];
  }

  private _select(event: MouseEvent, days: number[]) {
    const plot = event.currentTarget as HTMLElement;
    const rect = plot.getBoundingClientRect();
    const fraction = (event.clientX - rect.left) / rect.width;
    const i = Math.floor(
      (plot.matches(':dir(rtl)') ? 1 - fraction : fraction) * days.length,
    );
    const day = days[Math.max(0, Math.min(i, days.length - 1))];
    this._day = day === this._day ? undefined : day;
  }

  override render() {
    const reads = [this.weight, this.visits];
    const errors = reads.filter((read) => read?.error);
    const week = petWeek(this.weight?.series, this.visits?.series);
    const { days, weights, counts, measured, counted, sum, partial, quiet } =
      week;
    const pending = reads.some((r) => r?.pending && !r.series);
    const status = errors.length
      ? html`<div class="notice" role="status">
      ${localize('trend.error')} <button @click=${() => {
        for (const r of errors) r?.retry();
      }}>${localize('retry')}</button>
      </div>`
      : pending
        ? html`<div role="status" class="notice">${localize('trend.loading')}</div>`
        : nothing;
    if (!days.length)
      return status === nothing
        ? html`<div class="notice">${localize('trend.empty')}</div>`
        : status;
    const language = viewerLanguage(this.hass);
    const date = new Intl.DateTimeFormat(language, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const range = date.formatRange(days[0]!, days[days.length - 1]!);
    if (quiet)
      return html`${status}<div class="notice">${localize('week.none', { range })}
      ${measured.length ? html`<small>${localize('week.saved')}</small>` : nothing}</div>`;
    if (!measured.length && !counted.length)
      return html`${status}<div class="notice">${range} · ${localize('trend.empty')}</div>`;

    const dayFormat = new Intl.DateTimeFormat(language, {
      day: 'numeric',
      timeZone: 'UTC',
    });
    const number = new Intl.NumberFormat(language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const count = new Intl.NumberFormat(language);
    const weightText = (n: number) =>
      [number.format(n), this.unit].filter(Boolean).join(' ');
    const missing = localize('trend.no_data');
    const index = this._day === undefined ? -1 : days.indexOf(this._day);
    const full = index === -1;
    const period = full ? range : date.format(days[index]!);
    const min = number.format(Math.min(...measured));
    const max = number.format(Math.max(...measured));
    const weight = weights?.[index];
    const visits = counts?.[index];
    const w =
      full && measured.length
        ? [min === max ? min : `${min}–${max}`, this.unit]
            .filter(Boolean)
            .join(' ')
        : weight == null
          ? missing
          : weightText(weight);
    const v = full
      ? sum === undefined
        ? missing
        : partial
          ? `${count.format(sum)} · ${localize('week.partial', partial)}`
          : localize('week.total', { count: count.format(sum) })
      : visits == null
        ? missing
        : count.format(visits);
    const value = [
      period,
      weights && `${localize('week.weight')} ${w}`,
      counts && `${localize('week.visits')} ${v}`,
    ]
      .filter(Boolean)
      .join(', ');
    const marker = full
      ? nothing
      : svg`<path class="marker" d=${`M${x(index)} 0v44`} stroke-dasharray="2 3"/>`;
    const missingCell = html`<span role="img" aria-label=${missing}>—</span>`;
    return html`${status}
      <div class="period">
        <strong>${period}</strong>
        ${
          full
            ? nothing
            : html`<button class="reset" @click=${() => {
                this._day = undefined;
                this.renderRoot
                  .querySelector<HTMLElement>('.plot')
                  ?.focus({ preventScroll: true });
              }}>${localize('week.full')}</button>`
        }
      </div>
      <div class="plot" role="slider" tabindex="0" aria-label=${localize('week.history', { name: this.name })}
        aria-valuemin="0" aria-valuemax=${days.length} aria-valuenow=${index + 1} aria-valuetext=${value}
        @click=${(ev: MouseEvent) => this._select(ev, days)}
        @keydown=${(ev: KeyboardEvent) => this._keys(ev, days, index)}>
        ${
          !weights
            ? nothing
            : html`<div class="metric">${localize('week.weight')}<b>${w}</b></div>
          ${!measured.length ? nothing : svg`<svg class="line" viewBox="0 0 308 44" preserveAspectRatio="none" aria-hidden="true">${marker}${line(weights, measured, index)}</svg>`}`
        }
        ${
          !counts
            ? nothing
            : html`<div class="metric">${localize('week.visits')}<b>${v}</b></div>
          ${!counted.length ? nothing : svg`<svg class="bars" viewBox="0 0 308 44" preserveAspectRatio="none" aria-hidden="true">${marker}${bars(counts, counted, index)}</svg>`}`
        }
        <div class="days">${days.map((day, i) => html`<span ?data-selected=${index === i}>${dayFormat.format(day)}</span>`)}</div>
      </div>
      <details>
        <summary>${localize('week.daily')}${controlSymbol('chevron', 11)}</summary>
        <table aria-label=${localize('week.history', { name: this.name })}>
          <thead><tr><th scope="col">${localize('week.day')}</th>
          ${weights ? html`<th scope="col">${localize('week.average')}</th>` : nothing}
          ${counts ? html`<th scope="col">${localize('week.visits')}</th>` : nothing}</tr></thead>
          <tbody>${days.map(
            (day, i) => html`<tr><th scope="row">${date.format(day)}</th>
          ${weights ? html`<td>${weights[i] == null ? missingCell : weightText(weights[i]!)}</td>` : nothing}
          ${counts ? html`<td>${counts[i] == null ? missingCell : count.format(counts[i]!)}</td>` : nothing}</tr>`,
          )}</tbody>
        </table>
      </details>`;
  }
}
