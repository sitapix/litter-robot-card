import {
  choiceOf,
  grouped,
  robotChoices,
  settingsOf,
  switchOf,
} from '@/config/choice';
import {
  dropDefaults,
  robotsOf,
  singleRobot,
  withRobots,
} from '@/config/normalize';
import { assertConfig } from '@/config/validate';
import {
  controlsStyleOf,
  offeredRobotSettings,
  offeredSettings,
  type RobotView,
  viewOf,
} from '@/config/view';
import { LocalizedElement } from '@cards/components/localized-element';
import { choiceSchema } from '@cards/editors/choice-fields';
import {
  type EditorEdit,
  type EditorField,
  type EditorForm,
  type EditorSection,
  renderEditor,
  titleField,
  withField,
} from '@cards/editors/editor-form';
import {
  graphFormData,
  graphSectionSchemas,
} from '@cards/editors/graph-section';
import {
  booleanSchema,
  localizedOptions,
  selectSchema,
} from '@cards/editors/select-options';
import { editorStyles } from '@cards/editors/styles';
import { faceActions } from '@common/action-reading';
import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage, type TranslationKey } from '@common/localize';
import { LITTERROBOT_PLATFORM, robotVacuums } from '@common/pet-entities';
import {
  identifyModelKey,
  MODEL_LABELS,
  type ModelKey,
} from '@common/robot-model';
import { statChoices } from '@common/stat-slots';
import { editorHassChanged } from '@delegates/utils/card-snapshot';
import { herdKitties } from '@delegates/utils/herd-kitties';
import {
  robotDevices,
  robotNames,
  scoopDroppings,
} from '@delegates/utils/scoop-droppings';
import { fireEvent } from '@hass/common/dom/fire_event';
import { getDevice } from '@hass/delegates/retrievers/device';
import '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import {
  CONFIG_SWITCHES,
  type Config,
  type PetMetric,
  type RobotConfig,
  type StatItem,
  type SwitchKey,
} from '@type/config';
import type { DutyReport } from '@type/types';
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
  Exclude<keyof Config, 'device_id' | 'robots' | PetMetric>,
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
  const actions = faceActions(duty);
  if (!actions.length) return '';
  if (!data.show_actions && !data.show_controls) {
    return localize('editor.help.hidden', {
      section: localize('editor.controls'),
    });
  }
  if (
    data.show_actions &&
    model === 'lr4' &&
    !actions.includes('reset_waste_drawer')
  ) {
    return localize('editor.help.lr4', { drawer: localize('action.drawer') });
  }
  const cycle = localize('action.cycle');
  const drawer = localize('action.drawer');
  const buttons =
    actions.length === 2
      ? localize('editor.help.both', { cycle, drawer })
      : localize('editor.help.single', {
          button: actions.includes('vacuum') ? cycle : drawer,
        });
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
  const device = duty ? actionHint(data, duty, model) : '';
  const override =
    model && data.picture !== 'none' && model !== picture
      ? localize('editor.help.override', {
          robot: MODEL_LABELS[model],
          picture: MODEL_LABELS[picture],
        })
      : '';
  return {
    device_id: [device, override].filter(Boolean).join('\n'),
    layout: grouped(data)
      ? localize('editor.shared_activity')
      : viewOf(data).compact
        ? localize('editor.compact_hint')
        : '',
    cleaning_entity: localize('editor.cleaning_hint'),
    artwork: localize('editor.help.artwork'),
    hopper_status: hopperHint(data, duty),
  };
};

/** The form shows the effective values, including each layout's own defaults. */
const formData = (config: Config, stats: StatItem[]): Config => ({
  ...graphFormData(config),
  // typed loosely: a grouped form also holds each robot setting's default
  ...(settingsOf(config) as object),
  stats: config.stats?.filter((key) => stats.includes(key)) ?? [],
  picture: viewOf(config).picture,
  controls_style: controlsStyleOf(config),
});

/** What each closed section says follows the same rules as the fields inside. */
const summaries = (
  config: Config,
  view: RobotView,
  offered: ReadonlySet<keyof Config>,
  model: string,
): Record<Section, string> => ({
  picture_settings:
    view.picture === 'none' || grouped(config)
      ? localize(`editor.picture.${view.picture}`)
      : model,
  status: offered.has('gauges')
    ? localize(`editor.gauges.${choiceOf(config, 'gauges')}`)
    : '',
  controls: pair(
    view.actions && offered.has('show_actions'),
    view.controls,
    'editor.actions_only',
    'editor.controls_only',
  ),
  reminders: pair(
    offered.has('show_filter_reminder') &&
      switchOf(config, 'show_filter_reminder'),
    !grouped(config) && !!config.cleaning_entity,
    'editor.filter',
    'editor.cleaning',
  ),
  details_settings: offered.has('details')
    ? localize(`editor.details.${choiceOf(config, 'details')}`)
    : localize('editor.presentation.off'),
});

/** Use the standard device selector for a one-robot household. Otherwise the
 * same ordered picker handles adding, removing and moving any row. */
const robotPicker = (
  hass: HomeAssistant,
  config: Config,
  selected: RobotConfig[],
  reports: (DutyReport | undefined)[],
  data: Config,
) => {
  const choices = new Set(robotDevices(hass));
  const multiple =
    !!config.robots ||
    (choices.size > 1 && (!config.device_id || choices.has(config.device_id)));
  const ids = [
    ...new Set([...choices, ...selected.map((row) => row.device_id)]),
  ];
  const names = robotNames(
    hass,
    ids.map((device_id) => ({ device_id })),
    true,
  );
  const options = [...names].map(([value, { full: name }]) => ({
    value,
    label: choices.has(value)
      ? name
      : localize('editor.robot_missing', { name }),
  }));
  const assigned = new Set(selected.map((row) => row.device_id));
  const available = options.filter(
    ({ value }) => choices.has(value) && !assigned.has(value),
  );
  const needsDevice =
    available.length > 0 && selected.some((row) => !choices.has(row.device_id));
  // Home Assistant's filtered device selector cannot list a robot without a vacuum.
  const vacuums = robotVacuums(hass);
  const device: EditorField = multiple
    ? {
        name: 'robots',
        label: localize('editor.robots'),
        required: true,
        selector: {
          select: { options, multiple: true, mode: 'dropdown', reorder: true },
        },
        hint: localize(
          needsDevice ? 'editor.assign_hint' : 'editor.robot_order',
        ),
      }
    : [...choices].some((id) => !vacuums.has(id))
      ? {
          ...selectSchema(
            'device_id',
            localize('editor.device'),
            config.device_id
              ? options
              : [
                  { value: '', label: localize('editor.assign_device') },
                  ...options,
                ],
          ),
          required: true,
        }
      : {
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
  const sections: EditorSection[] = [];
  const bySection = new Map<string, RobotConfig>();
  for (const [index, robot] of (config.robots ?? []).entries()) {
    const id = robot.device_id;
    const name = `robot_${id}`;
    bySection.set(name, { ...robot, ...robotChoices(robot) });
    const registered = getDevice(hass, id);
    const photo = robotPicture(registered, robot);
    const perRobot = fieldHelpers(data, photo.model, reports[index]);
    const { name: label, detail, full } = names.get(id)!;
    const title = robot.title?.trim() || label;
    const schema: EditorField[] = [];
    // Assign a placeholder or a missing device in place. Removing the row
    // and adding a fresh one would discard its title, artwork and reminder.
    if (!choices.has(id) && available.length) {
      schema.unshift(
        selectSchema('device_id', localize('editor.assign_device'), [
          {
            value: id,
            label: localize('editor.robot_missing', { name: label }),
          },
          ...available,
        ]),
      );
    }
    for (const key of offeredRobotSettings(config, photo.offers)) {
      schema.push(
        key === 'title'
          ? {
              ...titleField(label),
              label: localize('editor.robot_title'),
              // what this robot's buttons do, where a single card says it
              // under the device
              hint: perRobot.device_id ?? '',
            }
          : { ...field(key, robot, [], label), hint: perRobot[key] ?? '' },
      );
    }
    sections.push({
      name,
      label: title,
      summary: !choices.has(id)
        ? localize('editor.robot_missing', { name: label })
        : title === label
          ? detail
          : full,
      icon: 'mdi:tune-variant',
      nested: true,
      schema,
    });
  }
  const bind: NonNullable<EditorForm<Config>['bind']> = (key, section) => {
    if (key === 'robots')
      return {
        value: selected.map((r) => r.device_id),
        edit: (value) => (current) => {
          const ids = Array.isArray(value) ? (value as string[]) : [];
          const saved = new Map(
            robotsOf(current).map((row) => [row.device_id, row]),
          );
          return withRobots(
            current,
            [...new Set(ids)].map(
              (device_id) => saved.get(device_id) ?? { device_id },
            ),
          );
        },
      };
    const robot = section ? bySection.get(section) : undefined;
    if (!robot) return undefined;
    return {
      value: robot[key as keyof RobotConfig],
      edit: (value) => (current) =>
        withRobots(
          current,
          robotsOf(current).map((item) => {
            if (item.device_id !== robot.device_id) return item;
            return withField(item, key, value);
          }),
        ),
    };
  };
  return { device, sections, bind };
};

export const robotForm = (
  hass: HomeAssistant,
  config: Config,
): EditorForm<Config> => {
  const selected = robotsOf(config);
  const reports = selected.map((robot) => scoopDroppings(hass, robot));
  const duty = config.robots ? undefined : reports[0];
  const available = reports.filter((report) => report !== undefined);
  const { options } = statChoices(...available);
  const picture = robotPicture(
    config.device_id ? getDevice(hass, config.device_id) : undefined,
    config,
  );
  const pets = herdKitties(hass);
  const offered = offeredSettings(
    config,
    picture.offers,
    available,
    available.length ? pets : undefined,
  );
  const data = formData(config, options);
  const {
    device,
    sections: robots,
    bind,
  } = robotPicker(hass, config, selected, reports, data);
  if (!selected.length) return { data: config, bind, schema: [device] };
  const helpers = fieldHelpers(data, picture.model, duty);
  const summary = summaries(
    config,
    viewOf(config),
    offered,
    MODEL_LABELS[picture.model],
  );
  const fields: Record<Section | 'top', EditorField[]> = {
    top: [],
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
    bind,
    schema: [
      {
        ...device,
        hint: [device.hint, helpers.device_id].filter(Boolean).join('\n'),
      },
      ...robots,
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
    assertConfig(config);
    this._config = singleRobot(config);
  }

  private _save = (edit: EditorEdit<Config>) => {
    const config = edit(this._config);
    // Clearing the device keeps the picker and preview usable.
    if (!config.robots) config.device_id ??= '';
    const layoutChanged =
      !grouped(config) &&
      choiceOf(config, 'layout') !== choiceOf(this._config, 'layout');
    if (layoutChanged && config.picture !== undefined) {
      config.picture = viewOf(config).picture;
    }
    dropDefaults(config, layoutChanged ? undefined : this._config);
    this._config = config;
    fireEvent(this, 'config-changed', { config });
  };
}
