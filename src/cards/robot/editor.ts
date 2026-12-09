import { choiceOf } from '@/config/choice';
import { hasFeature } from '@/config/feature';
import { isLargePicture } from '@/config/picture';
import { choiceSchema } from '@cards/editors/choice-fields';
import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { booleanSchema, localizedOptions } from '@cards/editors/select-options';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage, type TranslationKey } from '@common/localize';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import {
  accessoryFamily,
  artworkChoice,
  isStandardLr5,
} from '@common/robot-model';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import { getDevice } from '@hass/delegates/retrievers/device';
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  CONFIG_DEFAULTS,
  DEFAULT_FOOTER,
  FEATURES,
  FOOTER_ITEMS,
  type ChoiceKey,
  type Config,
  type Features,
  type FooterItem,
} from '@type/config';
import equal from 'fast-deep-equal';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

/**
 * The features that decide the robot picture. The editor offers them as
 * switches beside the picture's other settings, not in the features list.
 */
const PICTURE_FEATURES = [
  'hide_image',
  'mini_image',
  'animate_cleaning',
] as const satisfies readonly Features[];

/** A feature the features list offers: every one but the picture's. */
type ListedFeature = Exclude<Features, (typeof PICTURE_FEATURES)[number]>;

const isListedFeature = (feature: Features): feature is ListedFeature =>
  !(PICTURE_FEATURES as readonly Features[]).includes(feature);

const showPictureSchema = (): HaFormSchema =>
  booleanSchema('show_picture', localize('editor.show_picture'));

const animateSchema = (): HaFormSchema =>
  booleanSchema('animate_picture', localize('editor.animate_picture'));

/** What the picture section can offer for the robot being edited. */
interface PictureOptions {
  /** The layout being edited shows the picture */
  shown: boolean;

  /** A Litter-Robot 4, 5 or 5 Pro: it has LitterHopper and ramp artwork */
  accessories: boolean;

  /** The standard Litter-Robot 5: the one robot with a cleaning clip */
  motion: boolean;
}

/** The card config as the form holds it: the picture features as switches. */
type FormData = Config & {
  show_picture?: boolean;
  animate_picture?: boolean;
};

/** What the editor calls each listed feature. A new one needs its line here. */
const FEATURE_LABELS: Record<ListedFeature, TranslationKey> = {
  hide_pets: 'editor.feature.hide_pets',
  expand_details: 'editor.feature.expand_details',
  mini_actions: 'editor.feature.mini_actions',
  hopper_status: 'editor.feature.hopper_status',
  tank_gauges: 'editor.feature.tank_gauges',
};

/** What the editor calls each footer item. */
const FOOTER_ITEM_LABELS: Record<FooterItem, TranslationKey> = {
  scoops_saved: 'editor.footer.scoops_saved',
  total_cycles: 'editor.footer.total_cycles',
  status_changed: 'editor.footer.status_changed',
  last_seen: 'editor.footer.last_seen',
  pet_weight: 'editor.footer.pet_weight',
  status: 'editor.footer.status',
  litter_level: 'editor.footer.litter_level',
  waste_drawer: 'editor.footer.waste_drawer',
  hopper_status: 'editor.footer.hopper_status',
  hopper_connected: 'editor.footer.hopper_connected',
};

/**
 * Builds the editor schema, swapping the graph-specific fields based on each
 * section's currently selected `graph_type`.
 * @param {Config} config - The current card config
 * @param {PictureOptions} picture - What the picture section can offer
 * @returns {HaFormSchema[]} The ha-form schema
 */
const getSchema = (config: Config, picture: PictureOptions): HaFormSchema[] => [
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
      booleanSchema('mini', localize('editor.mini')),
      // beside its picture the mini card has the full card's large readings
      ...(config.mini && !picture.shown ? [choiceSchema('mini_levels')] : []),
    ],
  },
  {
    name: 'picture',
    label: localize('editor.picture'),
    type: 'expandable',
    flatten: true,
    icon: 'mdi:image-outline',
    schema: [
      showPictureSchema(),
      // the rest act on the picture, so they are offered only while it shows
      ...(picture.shown
        ? [
            // the mini card's picture has one size
            ...(config.mini ? [] : [choiceSchema('picture_size')]),
            // a thumbnail has one place, beside the name
            ...(!config.mini && isLargePicture(config)
              ? [choiceSchema('picture_side')]
              : []),
            choiceSchema('artwork'),
            choiceSchema('color'),
            ...(picture.accessories
              ? [choiceSchema('ramp'), choiceSchema('hopper_artwork')]
              : []),
            // the mini card keeps a still picture
            ...(picture.motion && !config.mini ? [animateSchema()] : []),
          ]
        : []),
    ],
  },
  // the mini layout renders neither graphs nor a footer, so offering their
  // options would imply an effect they cannot have
  ...(config.mini ? [] : fullLayoutSchema(config)),
  {
    name: 'features',
    label: localize('editor.features'),
    selector: {
      select: {
        options: localizedOptions(
          FEATURES.filter(isListedFeature),
          FEATURE_LABELS,
        ),
        multiple: true,
      },
    },
  },
  // the mini card has its ⋯ button, and a main action, only with its action buttons
  ...(!config.mini || hasFeature(config, 'mini_actions')
    ? [choiceSchema('controls_style'), choiceSchema('button_style')]
    : []),
];

/** Whether the layout being edited shows the robot picture. */
const pictureShown = (config: Config): boolean =>
  config.mini
    ? hasFeature(config, 'mini_image')
    : !hasFeature(config, 'hide_image');

/**
 * Schema entries that only apply to the full layout: both pet graph sections
 * and the footer picker.
 * @param {Config} [config] - The card's configuration so far
 * @returns {HaFormSchema[]} The full-layout-only schema entries
 */
const fullLayoutSchema = (config?: Config): HaFormSchema[] => [
  ...graphSectionSchemas(config, 'off'),
  {
    name: 'footer',
    label: localize('editor.footer'),
    selector: {
      select: {
        options: localizedOptions(FOOTER_ITEMS, FOOTER_ITEM_LABELS),
        multiple: true,
      },
    },
  },
];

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
      shown: pictureShown(this._config),
      accessories: !!accessoryFamily(
        device?.model,
        device?.serial_number,
        artwork,
      ),
      motion: isStandardLr5(device?.model, device?.serial_number, artwork),
    };
    const features = this._config.features?.filter(isListedFeature);
    // the picker shows what the card shows: the default items until some are chosen
    const data: FormData = {
      ...graphFormData(this._config, 'off'),
      ...(picture.shown
        ? {
            artwork: choiceOf(this._config, 'artwork'),
            color: choiceOf(this._config, 'color'),
          }
        : {}),
      ...(picture.shown && !this._config.mini
        ? {
            picture_size: choiceOf(this._config, 'picture_size'),
            ...(isLargePicture(this._config)
              ? {
                  picture_side: choiceOf(this._config, 'picture_side'),
                }
              : {}),
          }
        : {}),
      ...(picture.shown && picture.accessories
        ? {
            hopper_artwork: choiceOf(this._config, 'hopper_artwork'),
            ramp: choiceOf(this._config, 'ramp'),
          }
        : {}),
      footer: this._config.footer ?? DEFAULT_FOOTER,
      ...(this._config.mini && !picture.shown
        ? { mini_levels: choiceOf(this._config, 'mini_levels') }
        : {}),
      controls_style: choiceOf(this._config, 'controls_style'),
      button_style: choiceOf(this._config, 'button_style'),
      show_picture: picture.shown,
      animate_picture: hasFeature(this._config, 'animate_cleaning'),
    };
    if (features?.length) data.features = features;
    else delete data.features;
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
    const { show_picture, animate_picture, ...config } = ev.detail
      .value as FormData;

    cleanGraphSections(config, 'off');

    // The picture switches are features in the saved config. Each layout has
    // its own: the full card hides its picture, the mini card asks for one.
    const before = this._config?.features ?? [];
    const chosen = new Set<Features>([
      ...(config.features ?? []).filter(isListedFeature),
      ...before.filter((feature) => !isListedFeature(feature)),
    ]);
    const set = (feature: Features, on: boolean) =>
      on ? chosen.add(feature) : chosen.delete(feature);
    // a layout switched in this same change leaves its picture as it was
    if (show_picture !== undefined && !config.mini === !this._config?.mini) {
      if (config.mini) set('mini_image', show_picture);
      else set('hide_image', !show_picture);
    }
    if (animate_picture !== undefined) set('animate_cleaning', animate_picture);
    // features already saved keep their order; new ones follow
    config.features = [
      ...before.filter((feature) => chosen.has(feature)),
      ...[...chosen].filter((feature) => !before.includes(feature)),
    ];
    if (!config.features.length) {
      delete config.features;
    }

    // the default footer is not written out; an empty one means no footer
    if (equal(config.footer, DEFAULT_FOOTER)) delete config.footer;

    // the side means nothing to a thumbnail
    if (!isLargePicture(config)) delete config.picture_side;
    if (!config.color) delete config.color;
    // a default is not written out
    for (const key of Object.keys(CONFIG_DEFAULTS) as ChoiceKey[]) {
      if (config[key] === CONFIG_DEFAULTS[key]) delete config[key];
    }

    // handle mini
    if (!config.mini) {
      delete config.mini;
    }

    fireEvent(this, 'config-changed', { config });
  }
}
