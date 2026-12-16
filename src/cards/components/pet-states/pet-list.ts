import type { PetReport } from '@/types/types';
import { HassElement } from '@cards/components/hass-element';
import { formatTime } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { petName } from '@common/pet-entities';
import { LAST_VISITS } from '@delegates/utils/recorder-views';
import { isUnavailableState } from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import { stateDisplay } from '@hass/render/state-display';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { PetMetric } from '@type/config';
import { html, nothing, type TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { controlSymbol } from '../control-symbol';
import { RecorderRead } from '../recorder-read';
import { petAvatar, petAvatarStyles } from './avatar';
import { petStatesStyles as styles } from './styles';
import { weekStyles } from './week-styles';

/**
 * A pet's visits today in words: "1 visit today", "3 visits today". The
 * sensor's own unit is always "visits", which would read "1 visits".
 * A missing count must stay distinct from zero visits.
 * @param {HassEntity} state - The visits sensor state
 * @returns {string | undefined} The caption, or undefined without a count
 */
export const visitsToday = (
  state: Pick<HassEntity, 'state'>,
): string | undefined => {
  const count = Number(state.state);
  if (state.state.trim() === '' || !Number.isFinite(count)) return undefined;
  return localize(
    count === 1 ? 'pets.visits_today.one' : 'pets.visits_today.other',
    { count },
  );
};

/** One row per pet: its name, visits today, and current weight. */
export class LitterRobotPetStates extends HassElement {
  static override readonly styles = [petAvatarStyles, styles, weekStyles];

  /** Pets to list, in display order. */
  @property({ attribute: false })
  pets: PetReport[] = [];

  protected override get watched() {
    return this.pets.flatMap((pet) => [pet.weight, pet.visits, pet.image]);
  }

  /** The robot groups just these trend sensors with their owners. */
  @property({ attribute: false }) trends?: Record<PetMetric, string[]>;
  @property({ attribute: false }) showLast = false;

  private readonly _today = new RecorderRead(this, LAST_VISITS, () =>
    this.showLast ? { pets: this.pets } : undefined,
  );

  protected override hassChanged(previous: HomeAssistant) {
    return super.hassChanged(previous) || this._today.hassChanged(previous);
  }

  // Closed rows have no history subscriptions. Open rows on the same page
  // share one batched recorder request per enabled metric.
  private _toggle(event: Event) {
    const row = event.currentTarget as HTMLDetailsElement;
    const history = row.querySelector('litter-robot-pet-week');
    if (history) history.active = row.open;
  }

  private _last(pet: PetReport, index: number) {
    if (!this.showLast || !(Number(this.stateOf(pet.visits)?.state) > 0))
      return nothing;
    const visit = this._today.value?.find(
      (v) => v.kind === 'visit' && v.petIndex === index,
    );
    return visit
      ? html`<span class="pet-last">${localize('pets.last', { time: formatTime(this.hass, visit.time) })}</span>`
      : nothing;
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.pets.length) return nothing;
    return html`<div class="pets" ?data-history=${!!this.trends}>
      ${repeat(
        this.pets,
        (pet) => pet.id,
        (pet, index) => {
          const grouped = !!(
            (pet.weight && this.trends?.weight.includes(pet.weight)) ||
            (pet.visits && this.trends?.visits.includes(pet.visits))
          );
          const label = petName(pet);
          const readings = html`
            ${petAvatar(this.hass, pet, index, this.stateOf(pet.image))}
            <span class="pet-readings">
              <span class="pet-text">
                <span class="pet-name">${label}</span>
                ${this._renderStat(pet.visits, 'pet-visits', grouped)}
                ${this._last(pet, index)}
              </span>
              ${this._renderStat(pet.weight, 'pet-weight', grouped)}
            </span>
          `;
          if (!grouped) return html`<div class="pet">${readings}</div>`;
          const unit =
            this.stateOf(pet.weight)?.attributes.unit_of_measurement ?? '';
          return html`<div class="pet with-week">
            <details @toggle=${this._toggle}>
              <summary>${readings}${controlSymbol('chevron', 12)}</summary>
              <litter-robot-pet-week
                .name=${label}
                .hass=${this.hass}
                .unit=${unit}
                .pet=${pet}
                .trends=${this.trends}
              ></litter-robot-pet-week>
            </details>
          </div>`;
        },
      )}
    </div>`;
  }

  /**
   * A reading opens the sensor unless the whole row opens the pet’s week.
   * @param {string | undefined} entityId - The pet sensor to render
   * @param {'pet-visits' | 'pet-weight'} kind - The metric, also its class
   * @param {boolean} inSummary - Whether the row opens the pet’s week
   * @returns {TemplateResult} The rendered metric
   */
  private _renderStat(
    entityId: string | undefined,
    kind: 'pet-visits' | 'pet-weight',
    inSummary = false,
  ): TemplateResult | typeof nothing {
    const state = this.stateOf(entityId);
    if (!entityId || !state) {
      return nothing;
    }

    const missing = isUnavailableState(state.state);
    const visits = kind === 'pet-visits';
    const reading = missing
      ? localize(visits ? 'pets.visits_unavailable' : 'pets.weight_unavailable')
      : (visits && visitsToday(state)) || stateDisplay(this.hass, state);
    if (inSummary)
      return html`<span class=${kind}>${!visits && !missing ? html`<span class="latest">${localize('pets.latest')}</span> ` : nothing}${reading}</span>`;
    return html`
      <button
        type="button"
        class="pet-stat ${kind}"
        ?data-missing=${missing}
        @click=${() => moreInfo(this, entityId)}
      >
        ${reading}
      </button>
    `;
  }
}
