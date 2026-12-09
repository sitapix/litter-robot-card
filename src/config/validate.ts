import {
  CHART_TYPES,
  CONFIG_CHOICES,
  FEATURES,
  FOOTER_ITEMS,
  GRAPH_PRESENTATIONS,
  GRAPH_TYPES,
  PET_DISPLAYS,
  STATISTIC_PERIODS,
  STATISTIC_TYPES,
  type Config,
  type PetConfig,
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
  if (value !== undefined && !choices.includes(value as string)) {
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
  const unknown = choices && value.find((item) => !choices.includes(item));
  if (unknown !== undefined) {
    throw new Error(
      `The setting ${within}${key} has "${unknown}", which is not one of: ${choices!.join(', ')}.`,
    );
  }
};

const graph = (config: Settings, key: string): void => {
  const value = config[key];
  if (value === undefined) return;
  const section = settings(value, `The setting ${key}`);
  const within = `${key}.`;
  choice(section, 'presentation', GRAPH_PRESENTATIONS, within);
  choice(section, 'graph_type', GRAPH_TYPES, within);
  list(section, 'kitties', undefined, within);
  choice(section, 'period', STATISTIC_PERIODS, within);
  choice(section, 'chart_type', CHART_TYPES, within);
  list(section, 'stat_types', STATISTIC_TYPES, within);
  count(section, 'hours_to_show', within);
  count(section, 'days_to_show', within);
  for (const name of ['collapsed', 'hide_names', 'whole_numbers']) {
    flag(section, name, within);
  }
};

/**
 * Refuses a robot card configuration the card could not draw from.
 * @param {unknown} config - What the dashboard holds for the card
 * @throws {Error} A sentence naming the setting that is wrong
 */
export function assertConfig(config: unknown): asserts config is Config {
  const card = settings(config, 'Litter-Robot Card');
  // an empty device is the picker's card before a robot is chosen: the card
  // says so itself, where an error would hide the editor's preview
  if (typeof card.device_id !== 'string') {
    throw new Error(
      'Choose a Litter-Robot: set device_id to the robot’s device.',
    );
  }
  text(card, 'title');
  text(card, 'cleaning_entity');
  for (const [key, choices] of Object.entries(CONFIG_CHOICES)) {
    choice(card, key, choices);
  }
  flag(card, 'mini');
  list(card, 'features', FEATURES);
  list(card, 'footer', FOOTER_ITEMS);
  graph(card, 'chonk');
  graph(card, 'visits');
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
  choice(card, 'display', PET_DISPLAYS);
  graph(card, 'chonk');
  graph(card, 'visits');
}
