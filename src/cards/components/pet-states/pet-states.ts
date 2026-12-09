import type { PetReport } from '@/types/types';
import { localize } from '@common/localize';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { stateDisplay } from '@hass/render/state-display';
import type { EntityState } from '@type/entity';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { petAvatar, petAvatarStyles } from './avatar';
import { petStatesStyles as styles } from './styles';

/**
 * A pet's visits today in words: "1 visit today", "3 visits today". The
 * sensor's own unit is always "visits", which would read "1 visits"; and a
 * sensor with no count to give ("Unavailable") is not "today" anything, so
 * that case is left to the plain state.
 * @param {EntityState} state - The visits sensor state
 * @returns {string | undefined} The caption, or undefined without a count
 */
export const visitsToday = (state: EntityState): string | undefined => {
  const count = Number(state.state);
  if (state.state.trim() === '' || !Number.isFinite(count)) return undefined;
  return localize(
    count === 1 ? 'pets.visits_today.one' : 'pets.visits_today.other',
    { count },
  );
};

/** One row per pet: its name, visits today, and current weight. */
@customElement('litter-robot-pet-states')
export class LitterRobotPetStates extends SubscribeEntityStateMixin(
  HassConfigMixin(LitElement),
) {
  static override readonly styles = [petAvatarStyles, styles];

  /** Pets to list, in display order. */
  @property({ attribute: false })
  pets: PetReport[] = [];

  /**
   * Populate the mixin's entity list before it subscribes (same pattern as the
   * hopper badge). Pets come from the device registry, so the list is settled
   * by the time the card renders this element.
   */
  override connectedCallback(): void {
    this.entities = this.pets.flatMap((pet) =>
      [pet.weight, pet.visits, pet.image].filter((id): id is string => !!id),
    );
    super.connectedCallback();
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
              ${petAvatar(this.hass, pet, index, this.states[pet.image ?? ''])}
              <div class="pet-text">
                <span class="pet-name">${pet.name}</span>
                ${this._renderStat(pet.visits, 'pet-visits')}
              </div>
              ${this._renderStat(pet.weight, 'pet-weight')}
            </div>
          `,
        )}
      </div>
    `;
  }

  /**
   * Renders one metric as a button that opens the sensor's more-info dialog,
   * or nothing when the pet has no such sensor (or it has not reported yet).
   * Reading through `states` keeps the value live.
   * @param {string | undefined} entityId - The pet sensor to render
   * @param {'pet-visits' | 'pet-weight'} kind - The metric, also its class
   * @returns {TemplateResult} The rendered metric
   */
  private _renderStat(
    entityId: string | undefined,
    kind: 'pet-visits' | 'pet-weight',
  ): TemplateResult | typeof nothing {
    const state = entityId ? this.states[entityId] : undefined;
    if (!entityId || !state) {
      return nothing;
    }

    return html`
      <button
        type="button"
        class="pet-stat ${kind}"
        @click=${() => moreInfo(this, entityId)}
      >
        ${(kind === 'pet-visits' && visitsToday(state)) || stateDisplay(this.hass, state)}
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-pet-states': LitterRobotPetStates;
  }
}
