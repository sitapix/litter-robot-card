import '@/cards/components/pet-states/pet-states';
import { assertPetConfig } from '@/config/validate';
import { petViewOf } from '@/config/view';
import { CardReader } from '@cards/components/card-reader';
import { cardTitleStyles, designTokens } from '@cards/components/design-tokens';
import { LocalizedElement } from '@cards/components/localized-element';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { configElement } from '@cards/editors/config-element';
import { styles } from '@cards/pet/styles';
import { DEFAULT_GRID_OPTIONS } from '@common/grid-options';
import { localize } from '@common/localize';
import { type PetSnapshot, petSnapshot } from '@delegates/utils/card-snapshot';
import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';
import type { HomeAssistant } from '@hass/types';
import { PET_METRICS, type PetConfig } from '@type/config';
import { type CSSResult, html, nothing, type TemplateResult } from 'lit';

/**
 * Standalone card for the household's pets. The integration reports weight and
 * visits per pet, so this card shows them once however many Litter-Robots are
 * on the dashboard.
 */
export class LitterRobotPetCard extends LocalizedElement {
  /** The card's reading of Home Assistant, from its config. */
  private readonly _reader = new CardReader(this, petSnapshot);

  /** The card's config */
  private get _config(): PetConfig {
    return this._reader.config as PetConfig;
  }

  /** Home Assistant, as the card last had it */
  private get _hass(): HomeAssistant {
    return this._reader.hass as HomeAssistant;
  }

  /**
   * What the card reads from the registries: the pets, and what the graphs
   * plot. Worked out again only when the registries or the config change.
   */
  private get _snapshot(): PetSnapshot | undefined {
    return this._reader.snapshot;
  }

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult[] {
    return [designTokens, cardTitleStyles, styles];
  }

  /**
   * Sets up the card configuration
   * @param {PetConfig} config - The card configuration
   */
  setConfig(config: PetConfig) {
    assertPetConfig(config);
    this._reader.setConfig(config);
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  set hass(hass: HomeAssistant) {
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    this._reader.setHass(hass);
  }

  // card configuration
  static getConfigElement() {
    return configElement('litter-robot-pet-card-editor');
  }

  /**
   * The card's height on a masonry dashboard, in rows of about 50px. An
   * estimate, used only to balance columns.
   */
  getCardSize(): number {
    const { showPets, graphs } = petViewOf(
      this._config,
      this._snapshot?.plotted,
    );
    const pets = showPets ? (this._snapshot?.pets.length ?? 1) : 0;
    return 1 + pets + graphs.length * 3;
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
    const { pets, plotted } = this._snapshot ?? {};
    const { showPets, graphs } = petViewOf(this._config, plotted);
    if (!pets || !plotted || (!pets.length && !graphs.length)) {
      // a card that draws nothing looks like a broken dashboard; say why
      return this._hass
        ? html`<ha-card class="missing">
            <p>${localize('pets.missing')}</p>
          </ha-card>`
        : nothing;
    }

    const title = this._config?.title?.trim() || localize('card.pets');

    return html`
      <ha-card>
        <h2 class="card-title">${title}</h2>
        ${
          showPets && pets.length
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
            plotted[metric],
          ),
        )}
      </ha-card>
    `;
  }
}
