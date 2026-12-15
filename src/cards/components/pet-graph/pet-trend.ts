import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import {
  petAvatar,
  petAvatarStyles,
} from '@cards/components/pet-states/avatar';
import { RecorderRead } from '@cards/components/recorder-read';
import { viewerLanguage } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { memo } from '@common/memo';
import type { PlottedSensor } from '@delegates/utils/graph-config';
import type { PetTrend } from '@delegates/utils/pet-trend';
import { PET_WEEK } from '@delegates/utils/recorder-views';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';
import { html, nothing, type PropertyValues, svg } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { petTrendStyles } from './pet-trend-styles';

const present = (value: number | null): value is number => value !== null;

function sparkline(
  values: (number | null)[],
  metric: PetMetric,
  visitCeiling: number,
) {
  const x = (i: number) => 7 + i * 14;
  if (metric === 'visits') {
    return svg`<svg viewBox="0 0 98 32" aria-hidden="true" focusable="false">
      ${values.map((v, i) => {
        // every day keeps its slot, so a day with no visits reads as an
        // empty column and the bars all stand on one floor
        const slot = svg`<rect class="slot" x=${x(i) - 5} y="1" width="10" height="30" rx="2.5" />`;
        if (!v) return slot;
        const h = Math.max(4, (v / visitCeiling) * 30);
        // one series, one colour: the reading beside it is the week's total
        return svg`${slot}<rect x=${x(i) - 5} y=${31 - h} width="10" height=${h} rx="2.5" />`;
      })}
    </svg>`;
  }
  const readings = values.filter(present);
  const low = Math.min(...readings);
  const high = Math.max(...readings);
  const range = Math.max(high - low, Math.abs(high) * 0.09, 0.01);
  const y = (v: number) => 16 - ((v - (high + low) / 2) / range) * 24;
  const line = values
    .map((v, i) =>
      v === null
        ? ''
        : `${i && values[i - 1] !== null ? 'L' : 'M'}${x(i)} ${y(v)}`,
    )
    .join(' ');
  return svg`<svg viewBox="0 0 98 32" aria-hidden="true" focusable="false">
    <path d=${line} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    ${values.map((v, i) => (v === null ? nothing : svg`<circle cx=${x(i)} cy=${y(v)} r="1.9" />`))}
  </svg>`;
}

const formats = new Map<
  string,
  { date: Intl.DateTimeFormat; number: Intl.NumberFormat }
>();

/** The date and number formats for a language, built once. */
const formatsFor = (locale: string | undefined, metric: PetMetric) =>
  memo(formats, `${locale}|${metric}`, () => ({
    date: new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }),
    number: new Intl.NumberFormat(locale, {
      maximumFractionDigits: metric === 'weight' ? 2 : 0,
    }),
  }));

@customElement('litter-robot-pet-trend')
export class LitterRobotPetTrend extends HassElement {
  /**
   * The sensors it plots, each with the pet it is drawn as, so a row wears
   * the avatar its pet has in the card's other lists.
   */
  @property({ attribute: false }) sensors: PlottedSensor[] = [];
  @property() metric: PetMetric = 'weight';
  @property({ type: Boolean }) collapsed = false;
  @state() private _expanded: boolean | undefined;

  private get open() {
    return this._expanded ?? !this.collapsed;
  }

  /** Its sensors (their units) and its pets' photos. */
  protected override get watched() {
    return this.sensors.flatMap(({ entity, pet }) => [entity, pet.image]);
  }

  /**
   * A finished week draws again only for what it shows: its sensors, its
   * pets' photos, and whatever the week itself says bears on its read.
   */
  protected override hassChanged(previous: HomeAssistant): boolean {
    return super.hassChanged(previous) || this._week.hassChanged(previous);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('collapsed')) this._expanded = undefined;
  }

  /** The week, read while the trend is open. */
  private readonly _week = new RecorderRead(this, PET_WEEK, () =>
    this.open
      ? {
          entities: this.sensors.map(({ entity }) => entity),
          metric: this.metric,
        }
      : undefined,
  );

  /** The week as its read stands: on its way, failed, or each pet's row. */
  private _renderWeek() {
    const week = this._week;
    if (week.pending) {
      return html`<p role="status">${localize('trend.loading')}</p>`;
    }
    if (week.error !== undefined) {
      return html`<p role="status">
        ${localize('trend.error')}
        <button class="retry" @click=${() => week.retry()}>
          ${localize('retry')}
        </button>
      </p>`;
    }
    return week.value ? this._series(week.value) : nothing;
  }

  private _series(data: PetTrend) {
    const formats = formatsFor(viewerLanguage(this.hass), this.metric);
    const { date } = formats;
    const visitCeiling =
      this.metric === 'visits'
        ? Math.max(1, ...Object.values(data.readings).flat().filter(present))
        : 1;
    return html`<div class="period">
        <span
          >${localize(this.metric === 'weight' ? 'trend.weight' : 'trend.visits')}</span
        >
        <span>${date.formatRange(data.days[0]!, data.days[6]!)}</span>
      </div>
      ${repeat(
        this.sensors,
        ({ entity }) => entity,
        (sensor) => this._row(data, sensor, visitCeiling, formats),
      )}`;
  }

  /** One pet's week: its name, a plot and a reading, over the days one by one. */
  private _row(
    data: PetTrend,
    { entity: id, pet, place }: PlottedSensor,
    visitCeiling: number,
    { date, number }: ReturnType<typeof formatsFor>,
  ) {
    const label = html`<span class="name"
      >${petAvatar(this.hass, pet, place)}<span>${pet.name}</span></span
    >`;
    const weight = this.metric === 'weight';
    const unit = weight
      ? (this.hass.states?.[id]?.attributes.unit_of_measurement ?? '')
      : '';
    const values = data.readings[id]!;
    const known = values.filter(present);
    const unitOf = (v: number) =>
      weight
        ? unit
        : localize(v === 1 ? 'trend.visit.one' : 'trend.visit.other');
    const format = (v: number) =>
      [number.format(v), unitOf(v)].filter(Boolean).join(' ');
    if (!known.length)
      return html`<div class="empty">
        ${label}<span>${localize('trend.empty')}</span>
      </div>`;
    const latest = known[known.length - 1]!;
    const value = weight ? latest : known.reduce((a, b) => a + b, 0);
    const caption =
      weight && values[values.length - 1] === null
        ? date.format(data.days[values.lastIndexOf(latest)]!)
        : undefined;
    return html`<details class="pet">
      <summary
        aria-description=${!weight && known.length < values.length ? localize('trend.partial', { known: known.length, days: values.length }) : nothing}
      >
        ${label}
        <span class="plot"
          >${sparkline(values, this.metric, visitCeiling)}</span
        >
        <span class="reading"
          >${format(value)}${caption ? html`<small>${caption}</small>` : nothing}</span
        >
        ${controlSymbol('chevron', 11)}
      </summary>
      <dl>
        ${data.days.map(
          (day, i) =>
            html`<div>
              <dt>${date.format(day)}</dt>
              ${
                values[i] == null
                  ? html`<dd>
                      <span
                        class="none"
                        role="img"
                        aria-label=${localize('trend.no_data')}
                        >—</span
                      ><span></span>
                    </dd>`
                  : html`<dd>
                      <span>${number.format(values[i]!)}</span>
                      <span>${unitOf(values[i]!)}</span>
                    </dd>`
              }
            </div>`,
        )}
      </dl>
    </details>`;
  }

  override render() {
    if (!this.sensors.length) return nothing;
    return html`<button
        class="heading"
        type="button"
        aria-controls="week"
        aria-expanded=${this.open}
        @click=${() => {
          this._expanded = !this.open;
        }}
      >
        ${localize(this.metric === 'weight' ? 'trend.weight_history' : 'trend.visit_history')}${controlSymbol('chevron', 13)}
      </button>
      <div id="week" ?hidden=${!this.open}>
        ${this.open ? this._renderWeek() : nothing}
      </div>`;
  }

  static override readonly styles = [petAvatarStyles, petTrendStyles];
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-pet-trend': LitterRobotPetTrend;
  }
}
