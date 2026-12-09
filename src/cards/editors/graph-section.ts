import {
  booleanSchema,
  localizedOptions,
  selectSchema,
} from '@cards/editors/select-options';
import { localize, type TranslationKey } from '@common/localize';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import { graphPresentation } from '@delegates/utils/graph-config';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import type { EntitySelectorFilter } from '@hass/data/selector';
import {
  CHART_TYPES,
  GRAPH_DEFAULTS,
  GRAPH_PRESENTATIONS,
  PET_METRICS,
  STATISTIC_PERIODS,
  type GraphPresentation,
  type GraphSectionConfig,
  type PetMetric,
  type StatisticType,
} from '@type/config';
import equal from 'fast-deep-equal';

/**
 * Editor pieces for the `weight` / `visits` graph sections, shared by the
 * robot card and pet card editors — both store the same
 * {@link GraphSectionConfig}.
 */

/** A config with graph sections, i.e. either card's config. */
type ConfigWithGraphs = Partial<Record<PetMetric, GraphSectionConfig>>;

/**
 * The config as the form shows it: each section's presentation filled in.
 * @param {T} config - Either card's config
 * @returns {T} The form's data
 */
export const graphFormData = <T extends ConfigWithGraphs>(config: T): T => ({
  ...config,
  weight: {
    ...config.weight,
    presentation: graphPresentation(config.weight),
  },
  visits: {
    ...config.visits,
    presentation: graphPresentation(config.visits),
  },
});

/** Entity picker filter for weight sensors (they expose a device class). */
const WEIGHT_ENTITY_FILTER: EntitySelectorFilter = {
  integration: LITTERROBOT_PLATFORM,
  device_class: 'weight',
};

/**
 * Entity picker filter for visit counters. `visits_today` has no device class,
 * so this can only narrow to litterrobot sensors.
 */
const VISITS_ENTITY_FILTER: EntitySelectorFilter = {
  integration: LITTERROBOT_PLATFORM,
  domain: 'sensor',
};

/**
 * Builds the fields shown only for the live `history-graph`.
 * @param {string} prefix - Section label prefix, e.g. `Weight graph`
 * @returns {HaFormSchema[]} The history-graph-only fields
 */
const historyGraphSchema = (prefix: string): HaFormSchema[] => [
  {
    name: 'hours_to_show',
    label: localize('editor.graph.hours', { graph: prefix }),
    selector: {
      number: {
        min: 1,
        max: 720,
        mode: 'box',
        unit_of_measurement: 'hours',
      },
    },
  },
];

/** The statistic series the editor names, and so can offer. */
type OfferedStat = Extract<
  StatisticType,
  'mean' | 'min' | 'max' | 'change' | 'sum'
>;

/**
 * Builds the fields shown only for the `statistics-graph`.
 * @param {string} prefix - Section label prefix, e.g. `Weight graph`
 * @param {readonly OfferedStat[]} stats - Statistic series this section offers
 * @returns {HaFormSchema[]} The statistics-graph-only fields
 */
const statisticsGraphSchema = (
  prefix: string,
  stats: readonly OfferedStat[],
): HaFormSchema[] => [
  {
    name: 'days_to_show',
    label: localize('editor.graph.days', { graph: prefix }),
    selector: {
      number: {
        min: 1,
        max: 365,
        mode: 'box',
        unit_of_measurement: 'days',
      },
    },
  },
  selectSchema(
    'period',
    localize('editor.graph.period', { graph: prefix }),
    localizedOptions(STATISTIC_PERIODS, 'editor.period'),
  ),
  {
    name: 'stat_types',
    label: localize('editor.graph.stat_types', { graph: prefix }),
    selector: {
      select: {
        options: localizedOptions(stats, 'editor.stat'),
        multiple: true,
      },
    },
  },
  selectSchema(
    'chart_type',
    localize('editor.graph.chart_type', { graph: prefix }),
    localizedOptions(CHART_TYPES, 'editor.chart'),
  ),
];

/** What sets one graph section apart from the other, in the form. */
interface GraphSection {
  icon: string;
  entityFilter: EntitySelectorFilter;
  /**
   * The statistic series offered. Weight is a continuous measurement, so its
   * mean, min and max; `visits_today` resets daily, so only running totals.
   */
  stats: readonly OfferedStat[];
  /** Offer the whole-number axis: a count of visits has no fractions */
  wholeNumbers?: boolean;
}

const GRAPH_SECTIONS: Record<PetMetric, GraphSection> = {
  weight: {
    icon: 'mdi:weight',
    entityFilter: WEIGHT_ENTITY_FILTER,
    stats: ['mean', 'min', 'max'],
  },
  visits: {
    icon: 'mdi:paw',
    entityFilter: VISITS_ENTITY_FILTER,
    stats: ['change', 'sum'],
    wholeNumbers: true,
  },
};

/**
 * Builds one expandable graph section for an editor, with the fields its
 * chosen presentation calls for.
 * @param {PetMetric} metric - The section
 * @param {GraphPresentation} presentation - How it shows now
 * @returns {HaFormSchema} The expandable section schema
 */
const graphSectionSchema = (
  metric: PetMetric,
  presentation: GraphPresentation,
): HaFormSchema => {
  const section = GRAPH_SECTIONS[metric];
  const prefix = localize(`editor.${metric}.graph`);
  const fields: HaFormSchema[] = [
    selectSchema(
      'presentation',
      localize('editor.presentation'),
      localizedOptions(GRAPH_PRESENTATIONS, 'editor.presentation'),
    ),
  ];
  if (presentation !== 'off') {
    fields.push(
      {
        name: 'entities',
        label: localize(`editor.${metric}.entities`),
        selector: {
          entity: {
            multiple: true,
            reorder: true,
            filter: section.entityFilter,
          },
        },
      },
      booleanSchema('collapsed', localize('editor.collapsed')),
    );
  }
  if (presentation === 'history' || presentation === 'statistics') {
    fields.push(
      ...(presentation === 'statistics'
        ? statisticsGraphSchema(prefix, section.stats)
        : historyGraphSchema(prefix)),
      booleanSchema('hide_names', localize('editor.hide_names')),
    );
    if (section.wholeNumbers)
      fields.push(
        booleanSchema('whole_numbers', localize('editor.whole_numbers')),
      );
  }
  return {
    name: metric,
    label: localize(`editor.${metric}` satisfies TranslationKey),
    type: 'expandable',
    icon: section.icon,
    schema: fields,
  };
};

/**
 * Strips empty and default values from one graph section in place, deleting
 * the whole object when nothing meaningful remains, so a saved config holds
 * only what was chosen.
 * @param {ConfigWithGraphs} config - The card config to normalize
 * @param {PetMetric} metric - Which graph section to clean
 */
const cleanGraphSection = (
  config: ConfigWithGraphs,
  metric: PetMetric,
): void => {
  const section = config[metric];
  if (!section) return;
  const defaults: GraphSectionConfig = {
    ...GRAPH_DEFAULTS[metric],
    presentation: 'off',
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
};

/**
 * Builds both expandable graph sections for an editor, each with the fields
 * its chosen presentation calls for.
 * @param {ConfigWithGraphs} [config] - The card's configuration so far
 * @returns {HaFormSchema[]} The weight section, then the visits section
 */
export const graphSectionSchemas = (
  config: ConfigWithGraphs | undefined,
): HaFormSchema[] =>
  PET_METRICS.map((metric) =>
    graphSectionSchema(metric, graphPresentation(config?.[metric])),
  );

/**
 * Strips empty and default values from both graph sections, in place.
 * @param {ConfigWithGraphs} config - The card config to normalize
 */
export const cleanGraphSections = (config: ConfigWithGraphs): void => {
  for (const metric of PET_METRICS) cleanGraphSection(config, metric);
};
