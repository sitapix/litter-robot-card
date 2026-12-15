import {
  CHART_TYPES,
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  type Config,
  GRAPH_PRESENTATIONS,
  type GraphSectionConfig,
  PET_METRICS,
  type PetConfig,
  STAT_ITEMS,
  STATISTIC_PERIODS,
  STATISTIC_TYPES,
} from '@type/config';

type Settings = Record<string, unknown>;

/**
 * Home Assistant shows what `setConfig` throws in the editor and in place of
 * the card, so each message is a sentence someone editing YAML can act on.
 */
const settings = (config: unknown, card: string): Settings => {
  if (typeof config !== 'object' || config === null || Array.isArray(config)) {
    throw new Error(`${card} needs a card configuration.`);
  }
  return config as Settings;
};

const text = (config: Settings, key: string): void => {
  const value = config[key];
  if (value !== undefined && typeof value !== 'string') {
    throw new Error(`The setting ${key} must be text.`);
  }
};

const flag = (config: Settings, key: string, within = ''): void => {
  const value = config[key];
  if (value !== undefined && typeof value !== 'boolean') {
    throw new Error(`The setting ${within}${key} must be true or false.`);
  }
};

const count = (config: Settings, key: string, within = ''): void => {
  const value = config[key];
  if (
    value !== undefined &&
    (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
  ) {
    throw new Error(`The setting ${within}${key} must be a number above 0.`);
  }
};

const choice = (
  config: Settings,
  key: string,
  choices: readonly string[],
  within = '',
): void => {
  const value = config[key];
  if (
    value !== undefined &&
    (typeof value !== 'string' || !choices.includes(value))
  ) {
    throw new Error(
      `The setting ${within}${key} must be one of: ${choices.join(', ')}.`,
    );
  }
};

const list = (
  config: Settings,
  key: string,
  choices?: readonly string[],
  within = '',
): void => {
  const value = config[key];
  if (value === undefined) return;
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`The setting ${within}${key} must be a list.`);
  }
  if (!choices) return;
  const unknown = value.find((item) => !choices.includes(item));
  if (unknown !== undefined) {
    throw new Error(
      `The setting ${within}${key} has "${unknown}", which is not one of: ${choices.join(', ')}.`,
    );
  }
};

/** Every key a graph section takes. The section is the card's own, so any other is a mistake. */
const GRAPH_KEYS = [
  'presentation',
  'entities',
  'collapsed',
  'hours_to_show',
  'days_to_show',
  'period',
  'stat_types',
  'chart_type',
  'hide_names',
  'whole_numbers',
] as const satisfies readonly (keyof GraphSectionConfig)[];

const graph = (config: Settings, key: string): void => {
  const value = config[key];
  if (value === undefined) return;
  const section = settings(value, `The setting ${key}`);
  const within = `${key}.`;
  const stray = Object.keys(section).find(
    (name) => !(GRAPH_KEYS as readonly string[]).includes(name),
  );
  if (stray !== undefined) {
    throw new Error(
      `The setting ${within}${stray} is not one this card knows. It takes: ${GRAPH_KEYS.join(', ')}.`,
    );
  }
  choice(section, 'presentation', GRAPH_PRESENTATIONS, within);
  list(section, 'entities', undefined, within);
  choice(section, 'period', STATISTIC_PERIODS, within);
  choice(section, 'chart_type', CHART_TYPES, within);
  list(section, 'stat_types', STATISTIC_TYPES, within);
  count(section, 'hours_to_show', within);
  count(section, 'days_to_show', within);
  for (const name of ['collapsed', 'hide_names', 'whole_numbers']) {
    flag(section, name, within);
  }
};

/** Checks what both cards share: their switches and their graph sections. */
const shared = (card: Settings): void => {
  for (const key of Object.keys(CONFIG_SWITCHES)) {
    flag(card, key);
  }
  for (const metric of PET_METRICS) graph(card, metric);
};

/*
 * A card's top level also holds keys that are Home Assistant's (`type`,
 * `grid_options`, `visibility`) or another card's (`view_layout`, `card_mod`),
 * and Home Assistant adds more over time, so keys the card does not know are
 * left alone there. Only the graph sections, which are the card's own, refuse
 * them.
 */

/**
 * Refuses a robot card configuration the card could not draw from.
 * @param {unknown} config - What the dashboard holds for the card
 * @throws {Error} A sentence naming the setting that is wrong
 */
export function assertConfig(config: unknown): asserts config is Config {
  const card = settings(config, 'Litter-Robot Card');
  // an empty device is the picker's card before a robot is chosen: the card
  // says so itself, where an error would hide the editor's preview
  if (typeof card['device_id'] !== 'string') {
    throw new Error(
      'Choose a Litter-Robot: set device_id to the robot’s device.',
    );
  }
  text(card, 'title');
  text(card, 'cleaning_entity');
  for (const [key, choices] of Object.entries(CONFIG_CHOICES)) {
    choice(card, key, choices);
  }
  list(card, 'stats', STAT_ITEMS);
  shared(card);
}

/**
 * Refuses a pet card configuration the card could not draw from.
 * @param {unknown} config - What the dashboard holds for the card
 * @throws {Error} A sentence naming the setting that is wrong
 */
export function assertPetConfig(config: unknown): asserts config is PetConfig {
  const card = settings(config, 'Litter-Robot Pet Card');
  text(card, 'title');
  list(card, 'pets');
  shared(card);
}
