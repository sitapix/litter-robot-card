import { choiceOf, switchOf } from '@/config/choice';
import { dropDefaults } from '@/config/normalize';
import { offeredSettings, type RobotView, viewOf } from '@/config/view';
import { LocalizedElement } from '@cards/components/localized-element';
import { choiceSchema } from '@cards/editors/choice-fields';
import {
  type EditorField,
  type EditorForm,
  type EditorSection,
  renderEditor,
  titleField,
} from '@cards/editors/editor-form';
import {
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import { booleanSchema, localizedOptions } from '@cards/editors/select-options';
import { editorStyles } from '@cards/editors/styles';
import { faceActions } from '@common/action-reading';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage, type TranslationKey } from '@common/localize';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import {
  identifyModelKey,
  MODEL_LABELS,
  type ModelKey,
} from '@common/robot-model';
import { statChoices } from '@common/stat-slots';
import { editorHassChanged } from '@delegates/utils/card-snapshot';
import { herdKitties } from '@delegates/utils/herd-kitties';
import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import { fireEvent } from '@hass/common/dom/fire_event';
import { getDevice } from '@hass/delegates/retrievers/device';
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  type ChoiceKey,
  COMPACT_DEFAULTS,
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  type Config,
  type LayoutDefaultKey,
  type PetMetric,
  type StatItem,
  type SwitchKey,
} from '@type/config';
import type { DutyReport } from '@type/types';
import equal from 'fast-deep-equal';
import { nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { robotPicture } from './picture';

/** Settings at the top stay in reach while the other sections open. */
const SECTION_OF = {
  title: 'top',
  layout: 'top',
  picture: 'picture_settings',
  picture_side: 'picture_settings',
  artwork: 'picture_settings',
  color: 'picture_settings',
  hopper_artwork: 'picture_settings',
  levels: 'status',
  gauges: 'status',
  hopper_status: 'status',
  show_timing: 'status',
  show_actions: 'controls',
  button_style: 'controls',
  show_controls: 'controls',
  controls_style: 'controls',
  cleaning_entity: 'reminders',
  show_filter_reminder: 'reminders',
  details: 'details_settings',
  show_activity: 'details_settings',
  show_pets: 'details_settings',
  stats: 'details_settings',
} as const satisfies Record<
  Exclude<keyof Config, 'device_id' | PetMetric>,
  string
>;

type Section = Exclude<(typeof SECTION_OF)[keyof typeof SECTION_OF], 'top'>;

const SECTIONS: Record<Section, { label: TranslationKey; icon: string }> = {
  picture_settings: { label: 'editor.picture', icon: 'mdi:image-outline' },
  status: { label: 'editor.status', icon: 'mdi:gauge' },
  controls: { label: 'editor.controls', icon: 'mdi:tune-variant' },
  reminders: { label: 'editor.reminders', icon: 'mdi:bell-outline' },
  details_settings: {
    label: 'card.activity',
    icon: 'mdi:format-list-bulleted',
  },
};

const pair = (
  first: boolean,
  second: boolean,
  one: TranslationKey,
  two: TranslationKey,
) =>
  localize(
    first && second
      ? 'editor.both'
      : first
        ? one
        : second
          ? two
          : 'editor.presentation.off',
  );

type Placed = keyof typeof SECTION_OF;

const isSwitch = (key: Placed): key is SwitchKey => key in CONFIG_SWITCHES;

/**
 * The editor field for one setting: a select for a choice, a switch for an
 * on/off setting, and the few that are neither by hand.
 * @param {Placed} key - The setting
 * @param {Config} config - The current card config
 * @param {StatItem[]} stats - The selected robot's stats
 * @param {string} title - The title when left blank
 * @returns {EditorField} Its field
 */
const field = (
  key: Placed,
  config: Config,
  stats: StatItem[],
  title: string,
): EditorField => {
  if (isSwitch(key)) return booleanSchema(key, localize(`editor.${key}`));
  switch (key) {
    case 'title':
      return titleField(title);
    case 'picture':
      return {
        ...choiceSchema(key, config),
        label: localize('editor.picture_size'),
      };
    case 'cleaning_entity':
      return {
        name: 'cleaning_entity',
        label: localize('editor.cleaning_entity'),
        selector: {
          entity: {
            filter: {
              domain: ['input_boolean', 'alert', 'binary_sensor', 'switch'],
            },
          },
        },
      };
    case 'stats':
      return {
        name: 'stats',
        label: localize('editor.stats'),
        selector: {
          select: {
            options: localizedOptions(stats, 'editor.stats'),
            multiple: true,
            mode: 'dropdown',
            reorder: true,
          },
        },
      };
    default:
      return choiceSchema(key, config);
  }
};

/** Describe the buttons Home Assistant supplies, wherever the layout puts them. */
const actionHint = (
  data: Config,
  duty: DutyReport,
  model?: ModelKey,
): string => {
  if (!data.show_actions && !data.show_controls) {
    return localize('editor.help.hidden', {
      section: localize('editor.controls'),
    });
  }
  const drawer = faceActions(duty).includes('reset_waste_drawer');
  if (data.show_actions && model === 'lr4' && !drawer) {
    return localize('editor.help.lr4', { drawer: localize('action.drawer') });
  }
  const cycle = localize('action.cycle');
  const buttons = drawer
    ? localize('editor.help.both', { cycle, drawer: localize('action.drawer') })
    : localize('editor.help.cycle', { cycle });
  return localize(
    data.show_actions ? 'editor.help.actions' : 'editor.help.menu',
    { buttons },
  );
};

/** A connection sensor alone cannot report a refill or a fault. */
const hopperHint = (data: Config, duty?: DutyReport): string => {
  if (data.hopper_status !== 'attention') return '';
  if (duty?.hopper_status) return localize('editor.help.hopper');
  if (!duty?.hopper_connected) return '';
  return localize('editor.help.connection', {
    always: localize('editor.hopper_status.always'),
  });
};

/** The form data already includes layout defaults. Artwork only affects the picture. */
const fieldHelpers = (
  data: Config,
  picture: ModelKey,
  duty?: DutyReport,
): Partial<Record<keyof Config, string>> => {
  const model = identifyModelKey(duty?.model, duty?.serial_number);
  let device = duty ? actionHint(data, duty, model) : '';
  if (model && data.picture !== 'none' && model !== picture) {
    device +=
      '\n' +
      localize('editor.help.override', {
        robot: MODEL_LABELS[model],
        picture: MODEL_LABELS[picture],
      });
  }
  return {
    device_id: device,
    layout: viewOf(data).compact ? localize('editor.compact_hint') : '',
    cleaning_entity: localize('editor.cleaning_hint'),
    artwork: localize('editor.help.artwork'),
    hopper_status: hopperHint(data, duty),
  };
};

/** The form shows the effective values, including each layout's own defaults. */
const formData = (config: Config, stats: StatItem[]): Config => ({
  ...graphFormData(config),
  ...Object.fromEntries(
    (Object.keys(CONFIG_CHOICES) as ChoiceKey[]).map((key) => [
      key,
      choiceOf(config, key),
    ]),
  ),
  ...Object.fromEntries(
    (Object.keys(CONFIG_SWITCHES) as SwitchKey[]).map((key) => [
      key,
      switchOf(config, key),
    ]),
  ),
  stats: config.stats?.filter((key) => stats.includes(key)) ?? [],
  picture: viewOf(config).picture,
});

const dutyFor = (
  hass: HomeAssistant,
  config: Config,
): DutyReport | undefined => {
  const duty = scoopDroppings(hass, config);
  return duty?.litter_box ? duty : undefined;
};

/** What each closed section says follows the same rules as the fields inside. */
const summaries = (
  config: Config,
  view: RobotView,
  offered: ReadonlySet<keyof Config>,
  model: string,
): Record<Section, string> => ({
  picture_settings:
    view.picture === 'none' ? localize('editor.picture.none') : model,
  status: offered.has('gauges')
    ? localize(`editor.gauges.${choiceOf(config, 'gauges')}`)
    : '',
  controls: pair(
    view.actions,
    view.controls,
    'editor.actions_only',
    'editor.controls_only',
  ),
  reminders: pair(
    offered.has('show_filter_reminder') &&
      switchOf(config, 'show_filter_reminder'),
    !!config.cleaning_entity,
    'editor.filter',
    'editor.cleaning',
  ),
  details_settings: offered.has('details')
    ? localize(`editor.details.${choiceOf(config, 'details')}`)
    : localize('editor.presentation.off'),
});

export const robotForm = (
  hass: HomeAssistant,
  config: Config,
): EditorForm<Config> => {
  const device: EditorField = {
    name: 'device_id',
    label: localize('editor.device'),
    required: true,
    selector: {
      device: {
        filter: { integration: LITTERROBOT_PLATFORM },
        entity: { domain: 'vacuum' },
      },
    },
  };
  // The picker has no robot yet. Avoid suggesting a model or controls
  // before there is a device to read them from.
  if (!config.device_id) return { data: config, schema: [device] };
  const duty = dutyFor(hass, config);
  const { options } = statChoices(duty);
  const picture = robotPicture(getDevice(hass, config.device_id), config);
  const pets = herdKitties(hass);
  const offered = offeredSettings(
    config,
    picture.offers,
    duty,
    duty ? pets : undefined,
  );
  const data = formData(config, options);
  const helpers = fieldHelpers(data, picture.model, duty);
  const summary = summaries(
    config,
    viewOf(config),
    offered,
    MODEL_LABELS[picture.model],
  );
  const fields: Record<Section | 'top', EditorField[]> = {
    top: [{ ...device, hint: helpers.device_id ?? '' }],
    picture_settings: [],
    status: [],
    controls: [],
    reminders: [],
    details_settings: [],
  };
  for (const key of offered) {
    if (key in SECTION_OF) {
      const placed = key as Placed;
      fields[SECTION_OF[placed]].push({
        ...field(placed, config, options, duty?.name ?? localize('name.robot')),
        hint: helpers[placed] ?? '',
      });
    }
  }
  const sections = (Object.keys(SECTIONS) as Section[]).flatMap(
    (name): EditorSection[] => {
      const { label, icon } = SECTIONS[name];
      return fields[name].length
        ? [
            {
              name,
              label: localize(label),
              icon,
              summary: summary[name],
              schema: fields[name],
            },
          ]
        : [];
    },
  );
  return {
    data,
    schema: [
      ...fields.top,
      ...sections,
      ...(offered.has('weight') ? graphSectionSchemas(config, pets) : []),
    ],
  };
};

export class LitterRobotCardEditor extends LocalizedElement {
  static override readonly styles = editorStyles;

  @state()
  private _config!: Config;

  @property({ attribute: false, hasChanged: editorHassChanged })
  public hass!: HomeAssistant;

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) return nothing;
    setLanguage(viewerLanguage(this.hass));
    return renderEditor(
      this.hass,
      robotForm(this.hass, this._config),
      this._save,
    );
  }

  setConfig(config: Config) {
    this._config = config;
  }

  private _save = (config: Config) => {
    // Clearing the device keeps the picker and preview usable.
    config.device_id ??= '';
    // the form holds what the card draws, so a setting left to its layout
    // comes back as that layout's default. Under a new layout it goes back
    // to being unset, and follows the new one.
    if (choiceOf(config, 'layout') !== choiceOf(this._config, 'layout')) {
      const settings = config as Partial<Record<LayoutDefaultKey, unknown>>;
      for (const key of Object.keys(COMPACT_DEFAULTS) as LayoutDefaultKey[]) {
        if (this._config?.[key] === undefined) delete settings[key];
      }
    }
    if (config.picture !== undefined) config.picture = viewOf(config).picture;
    // Changing another field must not discard a stat whose sensor is missing.
    const savedStats = this._config?.stats;
    if (config.stats && savedStats) {
      const { options } = statChoices(dutyFor(this.hass, this._config));
      const before = savedStats.filter((key) => options.includes(key));
      if (equal(config.stats, before)) config.stats = savedStats;
    }
    dropDefaults(config);
    this._config = config;
    fireEvent(this, 'config-changed', { config });
  };
}
