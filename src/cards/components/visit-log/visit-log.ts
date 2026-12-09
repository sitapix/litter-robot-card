import type { PetReport } from '@/types/types';
import { controlSymbol } from '@cards/components/control-symbol';
import {
  petAvatar,
  petAvatarStyles,
} from '@cards/components/pet-states/avatar';
import { startOfDay, watchDay } from '@common/day';
import { formatTime, recorderTimeZone } from '@common/frontend-hass';
import { isLitterRobotSettled } from '@common/litterrobot-status';
import { localize } from '@common/localize';
import { fetchActivityToday, visitSensors } from '@delegates/utils/visit-log';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { Task } from '@lit/task';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { visitLogStyles as styles } from './styles';

/** How many visits show before the rest fold behind "Show all". */
export const VISITS_SHOWN = 5;

/** How long the watched sensors must stay still before the day is read, in ms. */
const SETTLE_MS = 150;
/** Longer than the recorder takes to write a change (5 s by default), in ms. */
const COMMIT_MS = 8000;

/**
 * Today at the litter box, most recent first: which pet visited and when, and
 * when a clean cycle finished. A busy day folds to the latest few so the list
 * never buries what follows it. Read from the recorder's history of each
 * pet's visit counter and the robot's status, and read again whenever one of
 * them changes.
 */
@customElement('litter-robot-visit-log')
export class LitterRobotVisitLog extends SubscribeEntityStateMixin(
  HassConfigMixin(LitElement),
) {
  static override readonly styles = [petAvatarStyles, styles];

  /** Pets whose visits to list, in display order. */
  @property({ attribute: false })
  pets: PetReport[] = [];

  /** The robot's status code sensor; finished cycles are read from it. */
  @property({ attribute: false })
  statusEntity?: string | null;

  /**
   * Today's activity. It is read when asked, not when a property changes;
   * while a newer read is on its way the list from the last one stays up,
   * and of two reads only the later one is shown.
   */
  private readonly _day = new Task(this, {
    autoRun: false,
    args: () => [],
    task: () => fetchActivityToday(this.hass, this.pets, this.statusEntity),
  });

  /** Whether the viewer asked for the whole day rather than the latest few. */
  @state()
  private _showAll = false;

  /** The counter values the current list was read for. */
  private _loadedFor?: string;

  /** The robot's status when it was last looked at. */
  private _status?: string;

  /** The visit counter of every pet that has one. */
  private get _sensors(): string[] {
    return visitSensors(this.pets);
  }

  /** Every sensor whose change makes the list stale, and the pets' photos. */
  private get _watched(): string[] {
    return [
      ...this._sensors,
      ...(this.statusEntity ? [this.statusEntity] : []),
      ...this.pets.flatMap((pet) => pet.image ?? []),
    ];
  }

  protected override updated(): void {
    // any counter changing (a visit, or the midnight reset) makes the list stale
    // disconnecting clears `states`, which must not read as a change
    if (!this.isConnected || !this._sensors.length || !this.hass) return;

    const counters = this._sensors
      .map((id) => this.states[id]?.state ?? '')
      .join('|');
    const status = this.statusEntity
      ? this.states[this.statusEntity]?.state
      : undefined;
    // of the statuses a robot steps through, only settling can end a cycle,
    // and so add a row
    const settled = status !== this._status && isLitterRobotSettled(status);
    this._status = status;
    if (counters !== this._loadedFor || settled) {
      // the first read is at once; after that, wait until the sensors are still
      if (this._loadedFor === undefined) this._read();
      else this._read(SETTLE_MS, true);
      this._loadedFor = counters;
    }
  }

  private _settle?: ReturnType<typeof setTimeout>;
  private _confirm?: ReturnType<typeof setTimeout>;
  private _dayCheck?: ReturnType<typeof setInterval>;

  /**
   * Reads the day. A read that a sensor's change prompted is made once more:
   * the recorder writes a change to disk a few seconds after it happens, so
   * the first read can miss the very event that prompted it.
   * @param {number} wait - How long to let the sensors settle first, in ms
   * @param {boolean} confirm - Whether a change prompted the read
   */
  private _read(wait = 0, confirm = false): void {
    clearTimeout(this._settle);
    clearTimeout(this._confirm);
    const read = () => {
      void this._day.run();
      if (confirm)
        this._confirm = setTimeout(() => void this._day.run(), COMMIT_MS);
    };
    if (wait) this._settle = setTimeout(read, wait);
    else read();
  }

  override connectedCallback(): void {
    this.entities = this._watched;
    super.connectedCallback();
    // A quiet night changes no sensor, so nothing else would clear
    // yesterday's rows from under "Today".
    this._dayCheck = watchDay(
      () =>
        this.hass
          ? startOfDay(Date.now(), recorderTimeZone(this.hass))
          : undefined,
      () => this._read(),
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._settle);
    clearTimeout(this._confirm);
    clearInterval(this._dayCheck);
    // read again when it comes back: the day may have moved on meanwhile
    this._loadedFor = undefined;
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._sensors.length) {
      return nothing;
    }
    if (this._day.error !== undefined) {
      return html`<p class="note">
        ${localize('log.error')}
        <button type="button" class="more" @click=${() => this._read()}>
          ${localize('retry')}
        </button>
      </p>`;
    }
    const all = this._day.value;
    if (!all) {
      return nothing;
    }
    if (!all.length) {
      return html`<p class="note">${localize('log.empty')}</p>`;
    }

    const hidden = this._showAll ? 0 : all.length - VISITS_SHOWN;
    const visits = hidden > 0 ? all.slice(0, VISITS_SHOWN) : all;

    return html`
      <ol class="log">
        ${repeat(
          visits,
          // rows are added at the top, so a place counted from the end is
          // stable; two visits reported together share a time
          (visit, place) => `${visit.kind}:${visit.time}:${all.length - place}`,
          (visit) => {
            const pet =
              visit.kind === 'visit' ? this.pets[visit.petIndex] : undefined;
            if (visit.kind === 'visit' && !pet) return nothing;

            return html`
              <li class="visit">
                ${
                  visit.kind === 'visit'
                    ? petAvatar(
                        this.hass,
                        pet!,
                        visit.petIndex,
                        this.states[pet!.image ?? ''],
                      )
                    : html`<span class="event-sign" aria-hidden="true"
                        >${controlSymbol('cycle', 15)}</span
                      >`
                }
                <span class="visit-name"
                  >${pet?.name ?? localize('log.cycle')}</span
                >
                <span class="visit-time"
                  >${formatTime(this.hass, visit.time)}</span
                >
              </li>
            `;
          },
        )}
      </ol>
      ${
        hidden > 0
          ? html`<button
              type="button"
              class="more"
              @click=${() => {
                this._showAll = true;
              }}
            >
              ${localize(all.some((entry) => entry.kind === 'cycle') ? 'log.all_events' : 'log.all_visits', { count: all.length })}
            </button>`
          : nothing
      }
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-visit-log': LitterRobotVisitLog;
  }
}
