import {
  CHART_TYPES,
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  type Config,
  GRAPH_PRESENTATIONS,
  type GraphSectionConfig,
  PET_METRICS,
  type PetConfig,
  ROBOT_CHOICES,
  ROBOT_FIELDS,
  ROBOT_TEXTS,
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

const text = (config: Settings, key: string, within = ''): void => {
  const value = config[key];
  if (value !== undefined && typeof value !== 'string') {
    throw new Error(`The setting ${within}${key} must be text.`);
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
 * left alone there. The card owns the keys inside graph sections and robot rows, so it checks those.
 */

/**
 * Refuses a robot card configuration the card could not draw from.
 * @param {unknown} config - What the dashboard holds for the card
 * @throws {Error} A sentence naming the setting that is wrong
 */
export function assertConfig(config: unknown): asserts config is Config {
  const card = settings(config, 'Litter-Robot Card');
  const robots = card['robots'];
  if (robots === undefined) {
    // An empty device lets the picker open before the first selection.
    if (typeof card['device_id'] !== 'string')
      throw new Error(
        'Choose a Litter-Robot with device_id or list the devices under robots.',
      );
    for (const key of ROBOT_TEXTS) text(card, key);
  } else {
    if (!Array.isArray(robots) || !robots.length)
      throw new Error(
        'The setting robots must be a nonempty list. Give each entry a device_id.',
      );
    const misplaced = ROBOT_FIELDS.find((key) => card[key] !== undefined);
    if (misplaced)
      throw new Error(`Move ${misplaced} inside the matching entry in robots.`);
    const ids = new Set<string>();
    for (const [index, item] of robots.entries()) {
      const path = `robots[${index}]`;
      const robot = settings(item, path);
      const id = robot['device_id'];
      if (typeof id !== 'string' || !id.trim() || id !== id.trim())
        throw new Error(`Choose a device_id for ${path}.`);
      if (ids.has(id))
        throw new Error(
          `Choose each Litter-Robot only once. Check ${path}.device_id.`,
        );
      ids.add(id);
      for (const key of Object.keys(robot)) {
        if (key === 'device_id') continue;
        const own = ROBOT_CHOICES.find((name) => name === key);
        if (ROBOT_TEXTS.some((name) => name === key))
          text(robot, key, `${path}.`);
        else if (own) choice(robot, own, CONFIG_CHOICES[own], `${path}.`);
        else if (
          Object.hasOwn(CONFIG_CHOICES, key) ||
          Object.hasOwn(CONFIG_SWITCHES, key) ||
          key === 'stats' ||
          PET_METRICS.some((metric) => metric === key)
        )
          throw new Error(
            `Move ${path}.${key} to the top level. It applies to the whole card.`,
          );
        else throw new Error(`Unknown setting ${path}.${key}.`);
      }
    }
  }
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
