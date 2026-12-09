import { dropDefaults, switchOf } from '@/config/choice';
import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { booleanSchema } from '@cards/editors/select-options';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage } from '@common/localize';
import { deviceName } from '@common/pet-entities';
import { herdKitties } from '@delegates/utils/herd-kitties';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HaFormSchema } from '@hass/components/ha-form/types';
// declares the `config-changed` event fired below
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import type { PetConfig } from '@type/config';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

/**
 * Builds the pet card schema. Each graph section swaps fields with its
 * presentation.
 * @param {PetConfig} [config] - The current card config
 * @param {{ value: string; label: string }[]} pets - The pets to choose from
 * @returns {HaFormSchema[]} The ha-form schema
 */
const getSchema = (
  config: PetConfig | undefined,
  pets: { value: string; label: string }[],
): HaFormSchema[] => [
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
  booleanSchema('show_pets', localize('editor.show_pets')),
  ...graphSectionSchemas(config),
];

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

    const data = {
      ...graphFormData(this._config),
      show_pets: switchOf(this._config, 'show_pets'),
    };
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

    cleanGraphSections(config);
    dropDefaults(config);
    if (!config.pets?.length) delete config.pets;

    fireEvent(this, 'config-changed', { config });
  }
}
