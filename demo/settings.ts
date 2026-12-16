import { robotPicture } from '../src/cards/robot/picture';
import { robotChoices } from '../src/config/choice';
import { dropDefaults, withRobots } from '../src/config/normalize';
import {
  offeredRobotSettings,
  offeredSettings,
  petViewOf,
} from '../src/config/view';
import { CONFIG_SWITCHES, type RobotConfig } from '../src/types/config';
import type { DutyReport } from '../src/types/types';
import {
  type CardKind,
  type DemoDraft,
  held,
  kindOf,
  type LinkScope,
  previewRobots,
  SETTINGS,
} from './draft';
import { canFitHopper, MODELS, type Model, ROBOT } from './house';

export interface DemoSettings extends LinkScope {
  kind: CardKind;
  tag: 'litter-robot-card' | 'litter-robot-pet-card';
  config: Record<string, unknown>;
  picture: Model | undefined;
  listOnly: boolean;
}

/** What the pet card offers: it has no picture, layout or buttons. */
const PET_SETTINGS: ReadonlySet<string> = new Set([
  'title',
  'show_pets',
  'weight',
  'visits',
]);

const settingOf = (name: string, value: string): unknown => {
  if (name === 'stats') return value ? value.split(',') : [];
  if (name === 'title') return value || undefined;
  if (name === 'weight' || name === 'visits') return { presentation: value };
  return name in CONFIG_SWITCHES ? value === 'true' : value;
};

/** The selected preview model describes the hardware. Only explicit picture
 * overrides belong in the dashboard config. */
const groupRows = (draft: DemoDraft): RobotConfig[] =>
  draft.robots.map(({ robot, values }) => ({
    device_id: robot,
    ...(values.title && { title: values.title }),
    ...robotChoices(values as Partial<RobotConfig>),
  }));

/** Only the sensors a device has can be changed in the preview. */
const absentReadings = (
  model: Model,
  duty: DutyReport | undefined,
): ReadonlySet<string> => {
  const has = {
    hopper: canFitHopper(model),
    litter: !!duty?.litter_level,
    filter_due: !!duty?.next_filter_replacement,
    power_warning: !!duty?.power_status,
    laser_dirty: !!duty?.laser_dirty,
  };
  return new Set(
    Object.entries(has)
      .filter(([, available]) => !available)
      .map(([name]) => name),
  );
};

/**
 * Works out a draft's demo settings once, so the preview, the shared link
 * and the copied YAML agree.
 * @param {DemoDraft} draft - The demo draft
 * @param {DutyReport[]} robots - The duty report of each robot the preview shows, in order
 * @returns {DemoSettings} The card, its config and what it offers
 */
export const settingsFor = (
  draft: DemoDraft,
  robots: DutyReport[],
): DemoSettings => {
  const kind = kindOf(draft);
  const pets = kind === 'pets';
  const model = held(draft, 'model') as Model;
  const edited = previewRobots(draft).findIndex((row) => row.editing);
  const absent = absentReadings(model, robots[edited]);
  const values: Record<string, unknown> = {};
  const previous: Record<string, unknown> = {};
  for (const key of pets ? PET_SETTINGS : SETTINGS) {
    // what the visitor chose for the grouped card, not the thumbnail shown for it
    const saved = kind === 'group' ? draft.chosen[key] : undefined;
    const value = settingOf(key, saved ?? held(draft, key));
    if (value !== undefined) values[key] = value;
    if (saved !== undefined) previous[key] = value;
  }

  if (pets) {
    const tag = 'litter-robot-pet-card';
    const listOnly = !petViewOf(values).graphs.length;
    dropDefaults(values);
    return {
      kind,
      tag,
      offered: PET_SETTINGS,
      absent,
      config: { type: `custom:${tag}`, ...values },
      picture: undefined,
      listOnly,
    };
  }

  const robot = MODELS[model];
  const card = {
    device_id: ROBOT,
    ...values,
    layout: kind === 'group' ? ('full' as const) : kind,
  };
  const photo = robotPicture(
    { model: robot.model, serial_number: robot.serial },
    card,
  );
  const selection =
    kind === 'group' ? withRobots(card, groupRows(draft)) : card;
  // Visibility only controls the form. Keep hidden settings on save, as
  // the visual editor does, so they return when the controls reappear.
  const offered = new Set<string>([
    ...offeredSettings(selection, photo.offers, robots),
    // the form edits the selected robot's own settings beside the card's
    ...offeredRobotSettings(selection, photo.offers),
  ]);
  dropDefaults(selection, previous);
  const tag = 'litter-robot-card';
  return {
    kind,
    tag,
    offered,
    absent,
    config: { type: `custom:${tag}`, ...selection },
    picture: photo.model,
    listOnly: false,
  };
};
