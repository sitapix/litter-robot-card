import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { selectOptions } from '@cards/editors/select-options';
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

const DISPLAY_LABELS: Record<PetDisplay, string> = {
  states: 'States',
  graphs: 'Graphs',
  both: 'States and graphs',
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
      label: 'Card Title',
      required: false,
      selector: { text: {} },
    },
    {
      name: 'pets',
      label: 'Pets (all when empty)',
      selector: {
        // Home Assistant's device picker cannot tell a pet from a robot (both
        // are devices of the integration), so the pets are listed by name
        select: { multiple: true, options: pets },
      },
    },
    {
      name: 'display',
      label: 'Show',
      selector: {
        select: { options: selectOptions(PET_DISPLAYS, DISPLAY_LABELS) },
      },
    },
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
        label: `${deviceName(this.hass, id) ?? id} (not a pet)`,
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
