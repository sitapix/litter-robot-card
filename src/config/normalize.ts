import {
  type Config,
  DEFAULT_GRAPH_PRESENTATION,
  GRAPH_DEFAULTS,
  type GraphSectionConfig,
  PET_METRICS,
  type PetConfig,
  type PetMetric,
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
export const dropDefaults = (config: SavedConfig): void => {
  // Pick the defaults before removing layout, regardless of the key order.
  const defaults = defaultsFor(config);
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    if (config[key] === undefined || config[key] === defaults[key]) {
      delete config[key];
    }
  }
  if (Array.isArray(config.stats) && !config.stats.length) delete config.stats;
  for (const metric of PET_METRICS) dropGraphDefaults(config, metric);
};
