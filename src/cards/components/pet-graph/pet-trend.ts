import type { PetReport } from '@/types/types';
import { controlSymbol } from '@cards/components/control-symbol';
import {
  petAvatar,
  petAvatarStyles,
} from '@cards/components/pet-states/avatar';
import { calendarDay, watchDay } from '@common/day';
import { recorderTimeZone, viewerLanguage } from '@common/frontend-hass';
import { entitiesChanged, soleHassChange } from '@common/hass-changed';
import { localize } from '@common/localize';
import { memo } from '@common/memo';
import { deviceName } from '@common/pet-entities';
import {
  fetchPetTrend,
  type PetMetric,
  type PetTrend,
} from '@delegates/utils/pet-trend';
import type { HomeAssistant } from '@hass/types';
import { Task } from '@lit/task';
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit';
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
export class LitterRobotPetTrend extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) entities: string[] = [];

  /** The pets the card lists, so a row wears the avatar its pet has there. */
  @property({ attribute: false }) pets: PetReport[] = [];
  @property() metric: PetMetric = 'weight';
  @property({ type: Boolean }) collapsed = false;
  @state() private _expanded?: boolean;

  private get open() {
    return this._expanded ?? !this.collapsed;
  }

  /**
   * Home Assistant hands over a new `hass` whenever anything in the house
   * changes. A finished week draws again only for what it shows: its pets'
   * sensors (their names and units), their photos, and how it is all worded.
   */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const previous = soleHassChange(changed);
    if (!previous || !this.hass) return true;
    return (
      entitiesChanged(previous, this.hass, [
        ...this.entities,
        ...this.pets.map((pet) => pet.image),
      ]) ||
      previous.entities !== this.hass.entities ||
      previous.devices !== this.hass.devices ||
      previous.connection !== this.hass.connection ||
      previous.locale !== this.hass.locale ||
      recorderTimeZone(previous) !== recorderTimeZone(this.hass)
    );
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('collapsed')) this._expanded = undefined;
  }

  private _dayCheck?: ReturnType<typeof setInterval>;

  // A dashboard left open overnight would go on showing yesterday's week:
  // nothing else makes the trend look at the date again.
  override connectedCallback(): void {
    super.connectedCallback();
    this._dayCheck = watchDay(
      () => calendarDay(Date.now(), this.hass && recorderTimeZone(this.hass)),
      () => this.requestUpdate(),
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearInterval(this._dayCheck);
  }

  private readonly _history = new Task(this, {
    args: () => {
      const zone = this.hass && recorderTimeZone(this.hass);
      return [
        this.open && this.hass ? this.entities.join(',') : '',
        this.metric,
        calendarDay(Date.now(), zone),
        zone,
        this.hass?.connection,
        this.entities
          .map((id) => this.hass?.states?.[id]?.attributes.unit_of_measurement)
          .join(','),
      ] as const;
    },
    task: async ([ids, metric, today, zone]) =>
      ids
        ? fetchPetTrend(this.hass, ids.split(','), metric, today, zone)
        : undefined,
  });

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
        this.entities,
        (id) => id,
        (id, position) => this._row(data, id, position, visitCeiling, formats),
      )}`;
  }

  /** One pet's week: its name, a plot and a reading, over the days one by one. */
  private _row(
    data: PetTrend,
    id: string,
    position: number,
    visitCeiling: number,
    { date, number }: ReturnType<typeof formatsFor>,
  ) {
    const deviceId = this.hass.entities?.[id]?.device_id;
    const name =
      deviceName(this.hass, deviceId) ||
      this.hass.states?.[id]?.attributes.friendly_name ||
      id;
    // the same avatar, in the same colour, as the pet has in the other lists
    const listed = this.pets.findIndex((pet) => pet.id === deviceId);
    const label = html`<span class="name"
      >${petAvatar(
        this.hass,
        this.pets[listed] ?? { id: deviceId ?? id, name },
        listed < 0 ? position : listed,
      )}<span>${name}</span></span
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
    if (!this.entities.length) return nothing;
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
        ${
          this.open
            ? this._history.render({
                pending: () =>
                  html`<p role="status">${localize('trend.loading')}</p>`,
                error: () =>
                  html`<p role="status">
                    ${localize('trend.error')}
                    <button class="retry" @click=${() => this._history.run()}>
                      ${localize('retry')}
                    </button>
                  </p>`,
                complete: (data) => (data ? this._series(data) : nothing),
              })
            : nothing
        }
      </div>`;
  }

  static override readonly styles = [petAvatarStyles, petTrendStyles];
}
