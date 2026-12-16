import type { PetReport } from '@/types/types';
import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import {
  petAvatar,
  petAvatarStyles,
} from '@cards/components/pet-states/avatar';
import { RecorderRead } from '@cards/components/recorder-read';
import { formatTime } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { petName } from '@common/pet-entities';
import { ACTIVITY_TODAY } from '@delegates/utils/recorder-views';
import { visitSensors } from '@delegates/utils/visit-log';
import type { HomeAssistant } from '@hass/types';
import equal from 'fast-deep-equal';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { visitLogStyles as styles } from './styles';

/** How many visits show before the rest fold behind "Show all". */
export const VISITS_SHOWN = 5;

/**
 * Today at the litter box, most recent first: which pet visited and when, and
 * when a clean cycle finished. A busy day folds to the latest few so the list
 * never buries what follows it. Read from the recorder's history of each
 * pet's visit counter and each robot's status, and read again whenever one of
 * them changes.
 */
@customElement('litter-robot-visit-log')
export class LitterRobotVisitLog extends HassElement {
  static override readonly styles = [petAvatarStyles, styles];

  /** Pets whose visits to list, in display order. */
  @property({ attribute: false })
  pets: PetReport[] = [];

  /** The robots' status sensors and their display names on grouped cards. */
  @property({ attribute: false, hasChanged: (next, old) => !equal(next, old) })
  statuses: string[] = [];
  @property({ attribute: false, hasChanged: (next, old) => !equal(next, old) })
  names: Record<string, string> = {};

  /**
   * Today's activity, read again when a visit is counted, a cycle finishes
   * or the day turns. While a newer read is on its way the list from the
   * last one stays up.
   */
  private readonly _day = new RecorderRead(this, ACTIVITY_TODAY, () => ({
    pets: this.pets,
    statuses: this.statuses,
  }));

  /** Whether the viewer asked for the whole day's visits. */
  @state()
  private _showAll = false;

  /** The pets' photos; the list itself is the read's to keep current. */
  protected override get watched() {
    return this.pets.map((pet) => pet.image);
  }

  protected override hassChanged(previous: HomeAssistant): boolean {
    return super.hassChanged(previous) || this._day.hassChanged(previous);
  }

  override render(): TemplateResult | typeof nothing {
    if (
      !this.hass ||
      (!this.statuses.length && !visitSensors(this.pets).length)
    ) {
      return nothing;
    }
    const count = this._day.value?.filter(
      (entry) => entry.kind === 'cycle',
    ).length;
    return html`
      <h4>
        ${localize('card.today')}
        ${count ? html`<span>${count === 1 ? localize('log.one_cycle') : localize('log.cycles', { count })}</span>` : nothing}
      </h4>
      ${this._rows()}
    `;
  }

  private _rows(): TemplateResult {
    if (this._day.error !== undefined) {
      return html`<p class="note">
        ${localize('log.error')}
        <button type="button" class="more" @click=${() => this._day.retry()}>
          ${localize('retry')}
        </button>
      </p>`;
    }
    const all = this._day.value;
    if (!all) {
      return html`<p class="note" role="status">${localize('log.loading')}</p>`;
    }
    if (!all.length) {
      return html`<p class="note">${localize('log.empty')}</p>`;
    }

    // a list longer than this folds, and what is shown in full folds back
    const folds = all.length > VISITS_SHOWN;
    const visits = folds && !this._showAll ? all.slice(0, VISITS_SHOWN) : all;
    const kind = all.some((entry) => entry.kind === 'cycle')
      ? 'log.all_events'
      : 'log.all_visits';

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
            const robot =
              visit.kind === 'cycle' ? this.names[visit.status] : undefined;

            return html`
              <li class="visit">
                ${
                  visit.kind === 'visit'
                    ? petAvatar(
                        this.hass,
                        pet!,
                        visit.petIndex,
                        this.stateOf(pet!.image),
                      )
                    : html`<span class="event-sign" aria-hidden="true"
                        >${controlSymbol('cycle', 15)}</span
                      >`
                }
                <div class="visit-entry">
                  <span class="visit-name"
                    >${pet ? petName(pet) : robot ? localize('log.robot_cycle', { name: robot }) : localize('log.cycle')}</span
                  >
                  <span class="visit-time"
                    >${formatTime(this.hass, visit.time)}</span
                  >
                </div>
              </li>
            `;
          },
        )}
      </ol>
      ${
        folds
          ? html`<button
              type="button"
              class="more"
              aria-expanded=${this._showAll}
              @click=${() => {
                this._showAll = !this._showAll;
              }}
            >
              ${this._showAll ? localize('log.fewer') : localize(kind, { count: all.length })}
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
