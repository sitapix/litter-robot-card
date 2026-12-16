import { dropDefaults } from '@/config/normalize';
import { petViewOf } from '@/config/view';
import { LocalizedElement } from '@cards/components/localized-element';
import {
  type EditorEdit,
  type EditorForm,
  renderEditor,
  titleField,
} from '@cards/editors/editor-form';
import {
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { booleanSchema } from '@cards/editors/select-options';
import { editorStyles } from '@cards/editors/styles';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage } from '@common/localize';
import { deviceName, petName } from '@common/pet-entities';
import { editorHassChanged, petSnapshot } from '@delegates/utils/card-snapshot';
import { herdKitties } from '@delegates/utils/herd-kitties';
import { fireEvent } from '@hass/common/dom/fire_event';
// declares the `config-changed` event fired below
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import type { PetConfig } from '@type/config';
import type { PetReport } from '@type/types';
import { nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';

export class LitterRobotPetCardEditor extends LocalizedElement {
  static override readonly styles = editorStyles;

  @state()
  private _config!: PetConfig;

  @property({ attribute: false, hasChanged: editorHassChanged })
  public hass!: HomeAssistant;

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) {
      return nothing;
    }
    // the editor may open before a card on the page has set the language
    setLanguage(viewerLanguage(this.hass));

    return renderEditor(this.hass, this._form(), this._save);
  }

  private _form(): EditorForm<PetConfig> {
    const { pets, plotted } = petSnapshot(this.hass, this._config);
    const household = this._config.pets?.length ? herdKitties(this.hass) : pets;
    const options = this._petOptions(household);
    return {
      data: {
        ...graphFormData(this._config),
        show_pets: petViewOf(this._config).showPets,
      },
      schema: [
        titleField(localize('card.pets')),
        {
          name: 'pets',
          label: localize('editor.pets'),
          selector: { select: { multiple: true, options, mode: 'dropdown' } },
          ...(!options.length && { hint: localize('pets.missing') }),
        },
        ...(petViewOf(this._config, plotted).graphs.length
          ? [booleanSchema('show_pets', localize('editor.show_pets'))]
          : []),
        ...graphSectionSchemas(this._config, household, pets),
      ],
    };
  }

  /**
   * The household's pets by name, then any chosen id that is no longer a pet
   * (a robot picked before, or a pet since removed) so it can be unticked.
   */
  private _petOptions(
    household: PetReport[],
  ): { value: string; label: string }[] {
    const pets = household.map((pet) => ({
      value: pet.id,
      label: petName(pet),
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

  private _save = (edit: EditorEdit<PetConfig>) => {
    const config = edit(this._config);
    dropDefaults(config);
    if (!petViewOf(config).graphs.length) delete config.show_pets;
    if (!config.pets?.length) delete config.pets;

    this._config = config;
    fireEvent(this, 'config-changed', { config });
  };
}
