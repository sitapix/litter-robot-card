import { hasFeature } from '@/config/feature';
import {
  cleanGraphSections,
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { selectOptions } from '@cards/editors/select-options';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import { accessoryFamily, isStandardLr5 } from '@common/robot-model';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import { getDevice } from '@hass/delegates/retrievers/device';
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  CONTROLS_STYLES,
  DEFAULT_COLOR,
  DEFAULT_CONTROLS_STYLE,
  DEFAULT_FOOTER,
  FEATURES,
  FOOTER_ITEMS,
  HOPPER_ARTWORK,
  ROBOT_COLORS,
  type Config,
  type ControlsStyle,
  type Features,
  type FooterItem,
  type HopperArtwork,
  type RobotColor,
} from '@type/config';
import equal from 'fast-deep-equal';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

const COLOR_LABELS: Record<RobotColor, string> = {
  white: 'White',
  black: 'Black',
};

/** Robot color picker, shown whenever the photo renders. */
const colorSchema: HaFormSchema = {
  name: 'color',
  label: 'Robot color',
  selector: {
    select: { options: selectOptions(ROBOT_COLORS, COLOR_LABELS) },
  },
};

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

const showPictureSchema: HaFormSchema = {
  name: 'show_picture',
  label: 'Show robot picture',
  selector: { boolean: {} },
};

const animateSchema: HaFormSchema = {
  name: 'animate_picture',
  label: 'Turn the globe while cleaning',
  selector: { boolean: {} },
};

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
type FormData = Config & { show_picture?: boolean; animate_picture?: boolean };

const rampSchema: HaFormSchema = {
  name: 'show_ramp',
  label: 'Show ramp',
  selector: { boolean: {} },
};

const HOPPER_ARTWORK_LABELS: Record<HopperArtwork, string> = {
  auto: 'Automatic',
  installed: 'Installed',
  none: 'No hopper',
};

const hopperArtworkSchema: HaFormSchema = {
  name: 'hopper_artwork',
  label: 'LitterHopper artwork',
  selector: {
    select: { options: selectOptions(HOPPER_ARTWORK, HOPPER_ARTWORK_LABELS) },
  },
};

/** What the editor calls each listed feature. A new one needs its line here. */
const FEATURE_LABELS: Record<ListedFeature, string> = {
  hide_pets: 'Hide pets',
  expand_details: 'Start with details open',
  mini_actions: 'Show action buttons in mini layout',
  hopper_status: 'Always show LitterHopper status',
  tank_gauges: 'Show levels as a globe and a bin',
};

const CONTROLS_STYLE_LABELS: Record<ControlsStyle, string> = {
  card: 'Over the card',
  auto: 'Automatic: sheet on phones, popover elsewhere',
  popover: 'Popover',
  sheet: 'Sheet',
};

/** Where the ⋯ button opens the device controls. */
const controlsStyleSchema: HaFormSchema = {
  name: 'controls_style',
  label: 'Open device controls',
  selector: {
    select: {
      mode: 'dropdown',
      options: selectOptions(CONTROLS_STYLES, CONTROLS_STYLE_LABELS),
    },
  },
};

/** What the editor calls each footer item. */
const FOOTER_ITEM_LABELS: Record<FooterItem, string> = {
  scoops_saved: 'Scoops saved',
  total_cycles: 'Total cycles',
  status_changed: 'Status last changed',
  last_seen: 'Last seen',
  pet_weight: 'Pet weight',
  status: 'Status',
  litter_level: 'Litter level',
  waste_drawer: 'Waste drawer',
  hopper_status: 'Hopper status',
  hopper_connected: 'Hopper connected',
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
    label: 'Litter Robot Device',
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
    label: 'Content',
    type: 'expandable',
    flatten: true,
    icon: 'mdi:text-short',
    schema: [
      {
        name: 'title',
        label: 'Card Title',
        required: false,
        selector: { text: {} },
      },
      {
        name: 'cleaning_entity',
        label: 'Needs-cleaning entity',
        selector: {
          entity: {
            filter: {
              domain: ['input_boolean', 'alert', 'binary_sensor', 'switch'],
            },
          },
        },
      },
      {
        name: 'mini',
        label: 'Mini layout',
        selector: { boolean: {} },
      },
    ],
  },
  {
    name: 'picture',
    label: 'Robot picture',
    type: 'expandable',
    flatten: true,
    icon: 'mdi:image-outline',
    schema: [
      showPictureSchema,
      // the rest act on the picture, so they are offered only while it shows
      ...(picture.shown
        ? [
            colorSchema,
            ...(picture.accessories ? [hopperArtworkSchema, rampSchema] : []),
            // the mini card keeps a still picture
            ...(picture.motion && !config.mini ? [animateSchema] : []),
          ]
        : []),
    ],
  },
  // the mini layout renders neither graphs nor a footer, so offering their
  // options would imply an effect they cannot have
  ...(config.mini ? [] : fullLayoutSchema(config)),
  {
    name: 'features',
    label: 'Features',
    selector: {
      select: {
        options: selectOptions(
          FEATURES.filter(isListedFeature),
          FEATURE_LABELS,
        ),
        multiple: true,
      },
    },
  },
  // the mini card has its ⋯ button only with its action buttons
  ...(!config.mini || hasFeature(config, 'mini_actions')
    ? [controlsStyleSchema]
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
    label: 'Footer items',
    selector: {
      select: {
        options: selectOptions(FOOTER_ITEMS, FOOTER_ITEM_LABELS),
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

    const device = getDevice(this.hass, this._config.device_id);
    const picture: PictureOptions = {
      shown: pictureShown(this._config),
      accessories: !!accessoryFamily(device?.model, device?.serial_number),
      motion: !!device && isStandardLr5(device.model, device.serial_number),
    };
    const features = this._config.features?.filter(isListedFeature);
    // the picker shows what the card shows: the default items until some are chosen
    const data: FormData = {
      ...graphFormData(this._config, 'off'),
      ...(picture.accessories
        ? { hopper_artwork: this._config.hopper_artwork ?? 'auto' }
        : {}),
      footer: this._config.footer ?? DEFAULT_FOOTER,
      controls_style: this._config.controls_style ?? DEFAULT_CONTROLS_STYLE,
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

    // handle color
    if (!config.color || config.color === DEFAULT_COLOR) {
      delete config.color;
    }

    // the default footer is not written out; an empty one means no footer
    if (equal(config.footer, DEFAULT_FOOTER)) delete config.footer;

    if (config.hopper_artwork === 'auto') delete config.hopper_artwork;
    if (config.controls_style === DEFAULT_CONTROLS_STYLE)
      delete config.controls_style;
    if (!config.show_ramp) delete config.show_ramp;

    // handle mini
    if (!config.mini) {
      delete config.mini;
    }

    fireEvent(this, 'config-changed', { config });
  }
}
