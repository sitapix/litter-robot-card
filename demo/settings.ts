import { robotPicture } from '../src/cards/robot/picture';
import { dropDefaults } from '../src/config/normalize';
import { offeredSettings, petViewOf } from '../src/config/view';
import { CONFIG_SWITCHES, type Layout } from '../src/types/config';
import type { DutyReport } from '../src/types/types';
import { controls, read, settingNames } from './form';
import { MODELS, type Model, ROBOT } from './house';

export type CardKind = Layout | 'pets';

export interface DemoSettings {
  kind: CardKind;
  tag: 'litter-robot-card' | 'litter-robot-pet-card';
  offered: ReadonlySet<string>;
  config: Record<string, unknown>;
  picture: Model | undefined;
  listOnly: boolean;
  stats: string[];
}

/** What the pet card offers: it has no picture, layout or buttons. */
const PET_SETTINGS: ReadonlySet<string> = new Set([
  'title',
  'show_pets',
  'weight',
  'visits',
]);

const settingOf = (name: string): unknown => {
  if (!controls(name).length) return undefined;
  const value = read(name);
  if (name === 'title') return value.trim() || undefined;
  if (name === 'weight' || name === 'visits') return { presentation: value };
  return name in CONFIG_SWITCHES ? value === 'true' : value;
};

/** Read the form once so the preview, address and copied YAML agree. */
export const settingsFor = (
  kind: CardKind,
  model: Model,
  duty: DutyReport,
  stats: string[],
): DemoSettings => {
  const pets = kind === 'pets';
  let values: Record<string, unknown> = {};
  for (const key of pets ? PET_SETTINGS : settingNames) {
    values[key] = key === 'stats' ? stats : settingOf(key);
  }

  let offered = PET_SETTINGS;
  let picture: Model | undefined;
  const listOnly = pets && !petViewOf(values).graphs.length;
  if (listOnly) delete values['show_pets'];
  if (!pets) {
    const robot = MODELS[model];
    const draft = { ...values, layout: kind, device_id: ROBOT };
    const photo = robotPicture(
      { model: robot.model, serial_number: robot.serial },
      draft,
    );
    picture = photo.model;
    offered = offeredSettings(draft, photo.offers, duty);
    values = draft;
  }

  const tag = pets ? 'litter-robot-pet-card' : 'litter-robot-card';
  const config: Record<string, unknown> = { type: `custom:${tag}` };
  for (const name of offered) {
    if (values[name] !== undefined) config[name] = values[name];
  }
  dropDefaults(config);
  return { kind, tag, offered, config, picture, listOnly, stats };
};
