import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { localizedOptions, selectSchema } from '@cards/editors/select-options';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage, type TranslationKey } from '@common/localize';
import { deviceName } from '@common/pet-entities';
import { herdKitties } from '@delegates/utils/herd-kitties';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HaFormSchema } from '@hass/components/ha-form/types';
// declares the `config-changed` event fired below
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  DEFAULT_PET_DISPLAY,
  PET_DISPLAYS,
  type PetConfig,
  type PetDisplay,
} from '@type/config';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

const DISPLAY_LABELS: Record<PetDisplay, TranslationKey> = {
  states: 'editor.display.states',
  graphs: 'editor.display.graphs',
  both: 'editor.display.both',
};

/**
 * Builds the pet card schema. The graph sections only appear once the card is
 * actually showing graphs, and swap fields with each section's `graph_type`.
 * @param {PetConfig} [config] - The current card config
 * @param {{ value: string; label: string }[]} pets - The pets to choose from
 * @returns {HaFormSchema[]} The ha-form schema
 */
const getSchema = (
  config: PetConfig | undefined,
  pets: { value: string; label: string }[],
): HaFormSchema[] => {
  const display = config?.display ?? DEFAULT_PET_DISPLAY;

  return [
    {
      name: 'title',
      label: localize('editor.title'),
      required: false,
      selector: { text: {} },
    },
    {
      name: 'pets',
      label: localize('editor.pets'),
      selector: {
        // Home Assistant's device picker cannot tell a pet from a robot (both
        // are devices of the integration), so the pets are listed by name
        select: { multiple: true, options: pets },
      },
    },
    selectSchema(
      'display',
      localize('editor.display'),
      localizedOptions(PET_DISPLAYS, DISPLAY_LABELS),
    ),
    ...(display === 'states' ? [] : graphSectionSchemas(config, 'graph')),
  ];
};

export class LitterRobotPetCardEditor extends LitElement {
  @state()
  private _config!: PetConfig;

  public hass!: HomeAssistant;

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) {
      return nothing;
    }
    // the editor may open before a card on the page has set the language
    setLanguage(viewerLanguage(this.hass));

    const data = graphFormData(this._config, 'graph');
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${getSchema(data, this._petOptions())}
        .computeLabel=${(s: HaFormSchema) => s.label}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  /**
   * The household's pets by name, then any chosen id that is no longer a pet
   * (a robot picked before, or a pet since removed) so it can be unticked.
   */
  private _petOptions(): { value: string; label: string }[] {
    const pets = herdKitties(this.hass).map((pet) => ({
      value: pet.id,
      label: pet.name,
    }));
    const known = new Set(pets.map((pet) => pet.value));
    const stray = (this._config.pets ?? [])
      .filter((id) => !known.has(id))
      .map((id) => ({
        value: id,
        label: localize('editor.not_a_pet', {
          name: deviceName(this.hass, id) ?? id,
        }),
      }));
    return [...pets, ...stray];
  }

  setConfig(config: PetConfig) {
    this._config = config;
  }

  private _valueChanged(ev: CustomEvent) {
    const config = ev.detail.value as PetConfig;

    cleanGraphSections(config, 'graph');

    // handle pets
    if (!config.pets?.length) {
      delete config.pets;
    }

    // handle display
    if (!config.display || config.display === DEFAULT_PET_DISPLAY) {
      delete config.display;
    }

    fireEvent(this, 'config-changed', { config });
  }
}
