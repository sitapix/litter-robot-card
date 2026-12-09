import '@/cards/components/pet-states/pet-states';
import { switchOf } from '@/config/choice';
import { assertPetConfig } from '@/config/validate';
import type { PetReport } from '@/types/types';
import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { styles } from '@cards/pet/styles';
import { viewerLanguage } from '@common/frontend-hass';
import { DEFAULT_GRID_OPTIONS } from '@common/grid-options';
import { entitiesChanged } from '@common/hass-changed';
import { localize, setLanguage } from '@common/localize';
import { makeupChanged } from '@common/pet-entities';
import {
  graphEntities,
  graphPresentation,
} from '@delegates/utils/graph-config';
import { herdKitties } from '@delegates/utils/herd-kitties';
import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';
import type { HomeAssistant } from '@hass/types';
import { PET_METRICS, type PetConfig, type PetMetric } from '@type/config';
import equal from 'fast-deep-equal';
import {
  html,
  LitElement,
  nothing,
  type CSSResult,
  type TemplateResult,
} from 'lit';
import { state } from 'lit/decorators.js';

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

  /**
   * Every entity a part of the card reads. The parts draw again only when
   * the card hands them a new `hass`, so the card draws again for all of them.
   */
  private _watched: (string | undefined)[] = [];

  /** The sensors each graph plots: configured, else the pets'. */
  private _plotted: Record<PetMetric, string[]> = { weight: [], visits: [] };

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
    if (setLanguage(viewerLanguage(hass))) this.requestUpdate();
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    if (makeupChanged(previous, hass)) this._resolve(hass);
    if (previous && entitiesChanged(previous, hass, this._watched))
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

    for (const metric of PET_METRICS) {
      const plotted = graphEntities(this._config?.[metric], herded, metric);
      if (!equal(plotted, this._plotted[metric]))
        this._plotted = { ...this._plotted, [metric]: plotted };
    }

    this._watched = [
      // the pets' sensors, and their photos, whose links are replaced every
      // few minutes
      ...herded.flatMap((pet) => [pet.weight, pet.visits, pet.image]),
      ...PET_METRICS.flatMap((metric) => this._plotted[metric]),
    ];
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
    const pets = switchOf(this._config, 'show_pets')
      ? (this._pets?.length ?? 1)
      : 0;
    const graphs = PET_METRICS.filter(
      (metric) => graphPresentation(this._config?.[metric]) !== 'off',
    ).length;
    return 1 + pets + graphs * 3;
  }

  /** A section's full width by default, down to half; as tall as its pets. */
  getGridOptions(): LovelaceGridOptions {
    return DEFAULT_GRID_OPTIONS;
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    const pets = this._pets;
    if (!pets?.length) {
      // a card that draws nothing looks like a broken dashboard; say why
      return this._hass
        ? html`<ha-card class="missing">
            <p>${localize('pets.missing')}</p>
          </ha-card>`
        : nothing;
    }

    const title = this._config?.title ?? localize('card.pets');

    return html`
      <ha-card>
        <h2 class="card-title">${title}</h2>
        ${
          switchOf(this._config, 'show_pets')
            ? html`<litter-robot-pet-states
                .hass=${this._hass}
                .pets=${pets}
              ></litter-robot-pet-states>`
            : nothing
        }
        ${PET_METRICS.map((metric) =>
          renderPetHistory(
            this._hass,
            metric,
            this._config?.[metric],
            this._plotted[metric],
            pets,
          ),
        )}
      </ha-card>
    `;
  }
}
