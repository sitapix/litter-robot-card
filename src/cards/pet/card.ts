import '@/cards/components/pet-states/pet-states';
import { assertPetConfig } from '@/config/validate';
import type { PetReport } from '@/types/types';
import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { styles } from '@cards/pet/styles';
import {
  DEFAULT_GRID_OPTIONS,
  legacyLayoutOptions,
  type LovelaceGridOptions,
  type LovelaceLayoutOptions,
} from '@common/grid-options';
import { entitiesChanged } from '@common/hass-changed';
import { makeupChanged } from '@common/pet-entities';
import { herdKitties, petKey } from '@delegates/utils/herd-kitties';
import type { HomeAssistant } from '@hass/types';
import { DEFAULT_PET_DISPLAY, type PetConfig } from '@type/config';
import equal from 'fast-deep-equal';
import {
  html,
  LitElement,
  nothing,
  type CSSResult,
  type TemplateResult,
} from 'lit';
import { state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';

/**
 * Standalone card for the household's pets. Pet weight and visits are reported
 * per pet rather than per robot, so this card shows them once no matter how
 * many Litter-Robots are on the dashboard.
 */
export class LitterRobotPetCard extends LitElement {
  /**
   * Card configuration object
   */
  @state()
  private _config!: PetConfig;

  /**
   * The pets resolved from Home Assistant
   */
  @state()
  private _pets?: PetReport[];

  /** The pets' photo entities: the states this card draws again for */
  private _photos: (string | undefined)[] = [];

  /** The weight and visit sensors the graphs plot: configured, else the pets'. */
  private _weights: string[] = [];
  private _visits: string[] = [];

  /**
   * Home Assistant instance
   */
  private _hass!: HomeAssistant;

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult[] {
    return [iosTokens, cardTitleStyles, styles];
  }

  /**
   * Sets up the card configuration
   * @param {PetConfig} config - The card configuration
   */
  setConfig(config: PetConfig) {
    assertPetConfig(config);
    if (!equal(config, this._config)) {
      this._config = config;
      // a changed pet filter applies now, not at the next state change
      if (this._hass) this.hass = this._hass;
    }
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  set hass(hass: HomeAssistant) {
    const previous = this._hass;
    this._hass = hass;
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    if (makeupChanged(previous, hass)) this._resolve(hass);
    // a photo's link is replaced every few minutes, and the trends draw
    // their avatars from this `hass`
    if (previous && entitiesChanged(previous, hass, this._photos))
      this.requestUpdate();
  }

  /**
   * Works out the household's pets and the sensors their graphs plot. They
   * come from the registries, so this runs when those change, not on every
   * state change. The lists keep their identity while nothing in them
   * changed, so a graph is not built again for a card that only drew again.
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  private _resolve(hass: HomeAssistant): void {
    const herded = herdKitties(hass, this._config?.pets);
    if (!equal(herded, this._pets)) this._pets = herded;
    this._photos = herded.map((pet) => pet.image);

    // a configured entity list wins over the pets resolved from the registry
    const weights = this._config?.chonk?.kitties?.length
      ? this._config.chonk.kitties
      : herded.flatMap((pet) => pet.weight ?? []);
    const visits = this._config?.visits?.kitties?.length
      ? this._config.visits.kitties
      : herded.flatMap((pet) => pet.visits ?? []);
    if (!equal(weights, this._weights)) this._weights = weights;
    if (!equal(visits, this._visits)) this._visits = visits;
  }

  // card configuration
  static getConfigElement() {
    return document.createElement('litter-robot-pet-card-editor');
  }

  /**
   * The card's height on a masonry dashboard, in rows of about 50px. An
   * estimate, used only to balance columns.
   */
  getCardSize(): number {
    const display = this._config?.display ?? DEFAULT_PET_DISPLAY;
    const pets = display === 'graphs' ? 0 : (this._pets?.length ?? 1);
    return 1 + pets + (display === 'states' ? 0 : 6);
  }

  /** A section's full width by default, down to half; as tall as its pets. */
  getGridOptions(): LovelaceGridOptions {
    return DEFAULT_GRID_OPTIONS;
  }

  /** The same, for sections dashboards before Home Assistant 2024.11. */
  getLayoutOptions(): LovelaceLayoutOptions {
    return legacyLayoutOptions(this.getGridOptions());
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    if (!this._pets?.length) {
      // a card that draws nothing looks like a broken dashboard; say why
      return this._hass
        ? html`<ha-card class="missing">
            <p>
              No pets found. Add a pet in the Whisker app and it will appear
              here.
            </p>
          </ha-card>`
        : nothing;
    }

    const display = this._config?.display ?? DEFAULT_PET_DISPLAY;

    return html`
      <ha-card>
        <h2 class="card-title">${this._config?.title ?? 'Pets'}</h2>
        ${
          display === 'graphs'
            ? nothing
            : keyed(
                petKey(this._pets),
                html`<litter-robot-pet-states
                  .hass=${this._hass}
                  .pets=${this._pets}
                ></litter-robot-pet-states>`,
              )
        }
        ${
          display === 'states'
            ? nothing
            : html`${renderPetHistory(this._hass, 'weight', this._weights, this._config?.chonk, this._pets, 'graph')}
              ${renderPetHistory(this._hass, 'visits', this._visits, this._config?.visits, this._pets, 'graph')}`
        }
      </ha-card>
    `;
  }
}
