import type { PetReport } from '@/types/types';
import { HassElement } from '@cards/components/hass-element';
import { localize } from '@common/localize';
import { isUnavailableState } from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import { stateDisplay } from '@hass/render/state-display';
import type { HassEntity } from '@hass/ws/types';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { petAvatar, petAvatarStyles } from './avatar';
import { petStatesStyles as styles } from './styles';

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
@customElement('litter-robot-pet-states')
export class LitterRobotPetStates extends HassElement {
  static override readonly styles = [petAvatarStyles, styles];

  /** Pets to list, in display order. */
  @property({ attribute: false })
  pets: PetReport[] = [];

  protected override get watched() {
    return this.pets.flatMap((pet) => [pet.weight, pet.visits, pet.image]);
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.pets.length) {
      return nothing;
    }

    return html`
      <div class="pets">
        ${repeat(
          this.pets,
          (pet) => pet.id,
          (pet, index) => html`
            <div class="pet">
              ${petAvatar(this.hass, pet, index, this.stateOf(pet.image))}
              <div class="pet-readings">
                <div class="pet-text">
                  <span class="pet-name">${pet.name}</span>
                  ${this._renderStat(pet.visits, 'pet-visits')}
                </div>
                ${this._renderStat(pet.weight, 'pet-weight')}
              </div>
            </div>
          `,
        )}
      </div>
    `;
  }

  /**
   * Renders one metric as a button that opens the sensor's more-info dialog,
   * or nothing when the pet has no such sensor (or it has not reported yet).
   * @param {string | undefined} entityId - The pet sensor to render
   * @param {'pet-visits' | 'pet-weight'} kind - The metric, also its class
   * @returns {TemplateResult} The rendered metric
   */
  private _renderStat(
    entityId: string | undefined,
    kind: 'pet-visits' | 'pet-weight',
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

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-pet-states': LitterRobotPetStates;
  }
}
