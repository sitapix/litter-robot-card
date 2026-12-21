import { localize } from '@common/localize';
import { PLOT_WIDTH, slotMiddle, slotStep } from '@common/week-cursor';
import type { PetMetric } from '@type/config';
import { html, nothing, svg, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

type Values = (number | null)[];

const position = (index: number, length: number) =>
  styleMap({
    insetInlineStart: `${(100 * slotMiddle(index, length)) / PLOT_WIDTH}%`,
  });

function marker(index: number, length: number, y?: number) {
  if (index < 0) return nothing;
  return html`<span class="marker" style=${position(index, length)}>
    ${y === undefined ? nothing : html`<span class="point" style=${styleMap({ insetBlockStart: `${y}px` })}></span>`}
  </span>`;
}

/** Label every weekday on a week and four dates a week apart on a month. */
export function dayLabels(
  days: number[],
  weekday: Intl.DateTimeFormat,
  date: Intl.DateTimeFormat,
) {
  const week = days.length === 7;
  return html`<div class="axis" aria-hidden="true">
    ${days.map((day, i) =>
      week || i % 7 === 4
        ? html`<span style=${position(i, days.length)}>${(week ? weekday : date).format(day)}</span>`
        : nothing,
    )}
  </div>`;
}

export function weightLine(values: Values, known: number[], index: number) {
  const lo = known.length ? Math.min(...known) : 0;
  const hi = known.length ? Math.max(...known) : 0;
  const middle = (hi + lo) / 2;
  // Reserve a band of at least 7% of body weight for small variations.
  const span = Math.max((hi - lo) * 1.15, Math.abs(middle) * 0.07, 0.01);
  const y = (n: number) => 30 - (46 * (n - middle)) / span;
  const count = values.length;
  const paths: TemplateResult[] = [];
  let d = '';
  let start = 0;
  for (const [i, n] of values.entries()) {
    if (n === null) continue;
    const prev = values[i - 1];
    const at = slotMiddle(i, count);
    if (prev == null && values[i + 1] == null) {
      paths.push(svg`<path class="trace" d=${`M${at} ${y(n)}h0.1`}/>`);
      continue;
    }
    if (prev == null) {
      start = i === 0 ? 0 : at;
      d = `M${start} ${y(n)} H${at}`;
    } else {
      // Horizontal tangents cannot overshoot a recorded peak or trough.
      const mid = at - slotStep(count) / 2;
      d += ` C${mid} ${y(prev)} ${mid} ${y(n)} ${at} ${y(n)}`;
    }
    if (values[i + 1] != null) continue;
    // Close each contiguous area separately. Never bridge missing days.
    const end = i === count - 1 ? PLOT_WIDTH : at;
    paths.push(svg`<path d=${`${d} H${end} V60 H${start}Z`} fill="url(#fade)"/>
      <path class="trace" d=${`${d} H${end}`}/>`);
  }
  const selected = values[index];
  return html`<div class="drawing line" aria-hidden="true">
    <svg viewBox="0 0 300 60" preserveAspectRatio="none">
      <defs><linearGradient id="fade" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".52"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".06"/>
      </linearGradient></defs>
      ${paths}
    </svg>
    ${marker(index, count, selected == null ? undefined : y(selected))}
  </div>`;
}

export function visitBars(values: Values, known: number[], index: number) {
  const max = Math.max(1, ...known);
  const bar = slotStep(values.length) * 0.76;
  return html`<div class="drawing bars" aria-hidden="true">
    ${marker(index, values.length)}
    <svg viewBox="0 0 300 60" preserveAspectRatio="none">
      ${values.map((n, i) => {
        if (n === null) return nothing;
        const h = n ? Math.max(4, (52 * n) / max) : 2;
        return svg`<rect x=${slotMiddle(i, values.length) - bar / 2} width=${bar} rx="1.6" ry="1.6"
          y=${n ? 60 - h : 54} height=${h} ?data-zero=${n === 0}
          ?data-selected=${index === i} ?data-muted=${index >= 0 && index !== i}/>`;
      })}
    </svg>
  </div>`;
}

type Amount = [value: string | undefined, unit: string];

const amount = ([value, unit]: Amount) =>
  html`<bdi>${value ?? '—'}${value && unit ? html` <small>${unit}</small>` : nothing}</bdi>`;

export function metric(
  kind: PetMetric,
  label: string,
  reading: Amount,
  reserve: Amount,
  known: number,
  days: number,
) {
  const sign =
    kind === 'weight'
      ? html`<svg class="line-key" width="15" height="12" viewBox="0 0 15 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9l4-5 4 3 5-5"/></svg>`
      : html`<svg class="bar-key" width="13" height="12" viewBox="0 0 13 12" fill="currentColor"><path d="M0 5h3v7H0zM5 0h3v12H5zM10 3h3v9h-3z"/></svg>`;
  return html`<div class="metric" aria-hidden="true">
    <span>${sign}${label}</span>
    <div class="amount">
      <span>${amount(reserve)}</span>
      <b>${amount(reading)}</b>
    </div>
    ${known < days ? html`<small>${known ? localize('week.partial', { known, days }) : localize('trend.empty')}</small>` : nothing}
  </div>`;
}
