import { choiceOf, dropDefaults, switchOf } from '@/config/choice';
import { viewOf } from '@/config/view';
import { choiceOptions, choiceSchema } from '@cards/editors/choice-fields';
import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import {
  booleanSchema,
  localizedOptions,
  selectSchema,
} from '@cards/editors/select-options';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage } from '@common/localize';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import {
  accessoryFamily,
  artworkChoice,
  hasGlobeMotion,
} from '@common/robot-model';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import { getDevice } from '@hass/delegates/retrievers/device';
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  CONFIG_CHOICES,
  DEFAULT_STATS,
  STAT_ITEMS,
  type ChoiceKey,
  type Config,
} from '@type/config';
import equal from 'fast-deep-equal';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

/** What the picture section can offer for the robot being edited. */
interface PictureOptions {
  /** A Litter-Robot 4, 5 or 5 Pro: it has LitterHopper and ramp artwork */
  accessories: boolean;

  /** A model with the clip of its globe turning */
  motion: boolean;
}

/**
 * Builds the editor schema. A field is offered only where it changes what the
 * card draws, so each layout and picture shows its own.
 * @param {Config} config - The current card config
 * @param {PictureOptions} picture - What the picture section can offer
 * @returns {HaFormSchema[]} The ha-form schema
 */
const getSchema = (config: Config, picture: PictureOptions): HaFormSchema[] => {
  const view = viewOf(config);
  const full = !view.mini;
  const shown = view.picture !== 'none';
  return [
    {
      name: 'device_id',
      label: localize('editor.device'),
      required: true,
      selector: {
        device: {
          filter: { integration: LITTERROBOT_PLATFORM },
          entity: { domain: 'vacuum' },
        },
      },
    },
    {
      name: 'content',
      label: localize('editor.content'),
      type: 'expandable',
      flatten: true,
      icon: 'mdi:text-short',
      schema: [
        {
          name: 'title',
          label: localize('editor.title'),
          required: false,
          selector: { text: {} },
        },
        {
          name: 'cleaning_entity',
          label: localize('editor.cleaning_entity'),
          selector: {
            entity: {
              filter: {
                domain: ['input_boolean', 'alert', 'binary_sensor', 'switch'],
              },
            },
          },
        },
        choiceSchema('layout'),
        // beside its picture the mini card has the full card's large readings
        ...(view.mini && !shown ? [choiceSchema('levels')] : []),
        // tanks are pictures of their own, too large for the mini card
        ...(full ? [choiceSchema('gauges')] : []),
        choiceSchema('hopper_status'),
        choiceSchema('actions'),
        // the ⋯ button and the main action come with the action buttons
        ...(view.actions
          ? [choiceSchema('controls_style'), choiceSchema('button_style')]
          : []),
      ],
    },
    {
      name: 'picture_settings',
      label: localize('editor.picture'),
      type: 'expandable',
      flatten: true,
      icon: 'mdi:image-outline',
      schema: [
        // the mini card has room for the thumbnail only
        full
          ? choiceSchema('picture')
          : selectSchema(
              'picture',
              localize('editor.picture'),
              choiceOptions('picture').filter(
                (option) => option.value !== 'large',
              ),
              true,
            ),
        // the rest act on the picture, so they are offered only while it shows
        ...(shown
          ? [
              // a thumbnail has one place, beside the name
              ...(view.picture === 'large'
                ? [choiceSchema('picture_side')]
                : []),
              choiceSchema('artwork'),
              choiceSchema('color'),
              ...(picture.accessories
                ? [choiceSchema('ramp'), choiceSchema('hopper_artwork')]
                : []),
              // the mini card keeps a still picture
              ...(picture.motion && full
                ? [
                    booleanSchema(
                      'animate_cleaning',
                      localize('editor.animate_cleaning'),
                    ),
                  ]
                : []),
            ]
          : []),
      ],
    },
    // the mini layout renders neither details nor graphs, so offering their
    // options would imply an effect they cannot have
    ...(full
      ? [
          {
            name: 'details_settings',
            label: localize('editor.details'),
            type: 'expandable',
            flatten: true,
            icon: 'mdi:chevron-down-circle-outline',
            schema: [
              choiceSchema('details'),
              booleanSchema('show_pets', localize('editor.show_pets')),
              {
                name: 'stats',
                label: localize('editor.stats'),
                selector: {
                  select: {
                    options: localizedOptions(STAT_ITEMS, 'editor.stats'),
                    multiple: true,
                  },
                },
              },
            ],
          } satisfies HaFormSchema,
          ...graphSectionSchemas(config),
        ]
      : []),
  ];
};

export class LitterRobotCardEditor extends LitElement {
  @state()
  private _config!: Config;

  public hass!: HomeAssistant;

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) {
      return nothing;
    }
    // the editor may open before a card on the page has set the language
    setLanguage(viewerLanguage(this.hass));

    const device = getDevice(this.hass, this._config.device_id);
    // the picture's own options follow the robot it shows
    const artwork = artworkChoice(this._config);
    const picture: PictureOptions = {
      accessories: !!accessoryFamily(
        device?.model,
        device?.serial_number,
        artwork,
      ),
      motion: hasGlobeMotion(device?.model, device?.serial_number, artwork),
    };
    // the form shows what the card draws: each default until something else
    // is chosen. A field not in the schema ignores its value.
    const data: Config = {
      ...graphFormData(this._config),
      ...(Object.fromEntries(
        (Object.keys(CONFIG_CHOICES) as ChoiceKey[]).map((key) => [
          key,
          choiceOf(this._config, key),
        ]),
      ) as Pick<Config, ChoiceKey>),
      animate_cleaning: switchOf(this._config, 'animate_cleaning'),
      show_pets: switchOf(this._config, 'show_pets'),
      stats: this._config.stats ?? DEFAULT_STATS,
    };
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${getSchema(data, picture)}
        .computeLabel=${(s: HaFormSchema) => s.label}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  setConfig(config: Config) {
    this._config = config;
  }

  private _valueChanged(ev: CustomEvent) {
    const config = ev.detail.value as Config;
    cleanGraphSections(config);
    dropDefaults(config);
    // the default stats are not written out; an empty list means none
    if (equal(config.stats, DEFAULT_STATS)) delete config.stats;
    fireEvent(this, 'config-changed', { config });
  }
}
