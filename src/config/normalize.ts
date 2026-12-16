import {
  COMPACT_DEFAULTS,
  type Config,
  DEFAULT_GRAPH_PRESENTATION,
  GRAPH_DEFAULTS,
  GROUP_DEFAULTS,
  type GraphSectionConfig,
  PET_METRICS,
  type PetConfig,
  type PetMetric,
  ROBOT_CHOICES,
  ROBOT_FIELDS,
  type RobotConfig,
} from '@type/config';
import equal from 'fast-deep-equal';
import { defaultsFor } from './choice';

type SavedConfig = Partial<Config & PetConfig>;

/** Copy the section first because the form can share it with the live card. */
const dropGraphDefaults = (config: SavedConfig, metric: PetMetric): void => {
  if (!config[metric]) return;
  const section = { ...config[metric] };
  const defaults: GraphSectionConfig = {
    ...GRAPH_DEFAULTS[metric],
    presentation: DEFAULT_GRAPH_PRESENTATION,
    collapsed: false,
    hide_names: false,
    whole_numbers: false,
  };
  for (const key of Object.keys(section) as (keyof GraphSectionConfig)[]) {
    const value = section[key];
    const empty =
      value === undefined || (Array.isArray(value) && !value.length);
    if (empty || equal(value, defaults[key])) delete section[key];
  }
  if (Object.keys(section).length === 0) delete config[metric];
  else config[metric] = section;
};

/** Strip empty lists and defaults from either card's draft in place. */
export const dropDefaults = (
  config: SavedConfig,
  previous?: SavedConfig,
): void => {
  // Pick the defaults before removing layout, regardless of the key order.
  const defaults = defaultsFor(config);
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    const value = config[key];
    // A saved choice can match the default only while a second robot is
    // present (or absent). Keep it across saves until the user changes it.
    if (
      value !== undefined &&
      previous?.[key] === value &&
      (key in GROUP_DEFAULTS || key in COMPACT_DEFAULTS)
    )
      continue;
    if (value === undefined || value === defaults[key]) delete config[key];
  }
  if (config.robots) {
    config.robots = config.robots.map((robot) => {
      const saved = { ...robot };
      for (const key of ROBOT_CHOICES) {
        if (saved[key] === defaults[key]) delete saved[key];
      }
      return saved;
    });
  }
  if (Array.isArray(config.stats) && !config.stats.length) delete config.stats;
  for (const metric of PET_METRICS) dropGraphDefaults(config, metric);
};

/** List the selected robots without copying dashboard or shared settings into a row. */
export const robotsOf = (config: Config): RobotConfig[] => {
  if (config.robots) return config.robots;
  if (!config.device_id) return [];
  const row: RobotConfig = { device_id: config.device_id };
  for (const key of ROBOT_FIELDS) {
    if (config[key] !== undefined) Object.assign(row, { [key]: config[key] });
  }
  return [row];
};

/** Save a single robot in the short form. Keep every other card setting intact. */
export const withRobots = (config: Config, robots: RobotConfig[]): Config => {
  const shared: Partial<Config> = { ...config };
  for (const key of ROBOT_FIELDS) delete shared[key];
  delete shared.robots;
  const settings: Omit<Config, keyof RobotConfig | 'robots'> = shared;
  return robots.length > 1
    ? { ...settings, robots }
    : { ...settings, ...(robots[0] ?? { device_id: '' }) };
};

/** A one-item YAML list has the same defaults and editor as a single device. */
export const singleRobot = (config: Config): Config =>
  config.robots?.length === 1 ? withRobots(config, config.robots) : config;
