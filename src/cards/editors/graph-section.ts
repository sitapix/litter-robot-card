import {
  booleanSchema,
  localizedOptions,
  selectSchema,
} from '@cards/editors/select-options';
import { localize, type TranslationKey } from '@common/localize';
import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import {
  graphPresentation,
  VISITS_GRAPH_DEFAULTS,
  WEIGHT_GRAPH_DEFAULTS,
  type GraphDefaults,
} from '@delegates/utils/graph-config';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import type { EntitySelectorFilter } from '@hass/data/selector';
import {
  CHART_TYPES,
  GRAPH_PRESENTATIONS,
  GRAPH_TYPES,
  STATISTIC_PERIODS,
  type ChartType,
  type GraphSectionConfig,
  type GraphType,
  type StatisticPeriod,
  type StatisticType,
} from '@type/config';
import equal from 'fast-deep-equal';

/**
 * Editor pieces for the `chonk` / `visits` graph sections, shared by the robot
 * card and pet card editors — both store the same {@link GraphSectionConfig}.
 */

/** A config with graph sections, i.e. either card's config. */
export type GraphSectionKey = 'chonk' | 'visits';
type ConfigWithGraphs = Partial<Record<GraphSectionKey, GraphSectionConfig>>;

export const graphFormData = <T extends ConfigWithGraphs>(
  config: T,
  fallback: 'off' | 'graph',
) => ({
  ...config,
  chonk: {
    ...config.chonk,
    presentation: graphPresentation(config.chonk, fallback),
  },
  visits: {
    ...config.visits,
    presentation: graphPresentation(config.visits, fallback),
  },
});

/** What the editor calls each statistic series it offers. */
const STAT_LABELS = {
  mean: 'editor.stat.mean',
  min: 'editor.stat.min',
  max: 'editor.stat.max',
  change: 'editor.stat.change',
  sum: 'editor.stat.sum',
} satisfies Partial<Record<StatisticType, TranslationKey>>;

/** Statistic series offered for the pet weight graph (a continuous measurement). */
const WEIGHT_STATS = ['mean', 'min', 'max'] as const;

const PERIOD_LABELS: Record<StatisticPeriod, TranslationKey> = {
  auto: 'editor.period.auto',
  '5minute': 'editor.period.5minute',
  hour: 'editor.period.hour',
  day: 'editor.period.day',
  week: 'editor.period.week',
  month: 'editor.period.month',
};

const CHART_TYPE_LABELS: Record<ChartType, TranslationKey> = {
  line: 'editor.chart.line',
  'line-stack': 'editor.chart.line-stack',
  bar: 'editor.chart.bar',
  'bar-stack': 'editor.chart.bar-stack',
};

/**
 * Statistic series offered for the visits graph. `visits_today` resets daily,
 * so only running totals make sense — mean/min/max would be meaningless.
 */
const VISITS_STATS = ['change', 'sum'] as const;

const PRESENTATION_LABELS: Record<
  (typeof GRAPH_PRESENTATIONS)[number],
  TranslationKey
> = {
  off: 'editor.presentation.off',
  trend: 'editor.presentation.trend',
  graph: 'editor.presentation.graph',
};

const GRAPH_TYPE_LABELS: Record<GraphType, TranslationKey> = {
  history: 'editor.graph_type.history',
  statistics: 'editor.graph_type.statistics',
};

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

/**
 * Builds the fields shown only for the `statistics-graph`.
 * @param {string} prefix - Section label prefix, e.g. `Weight graph`
 * @param {object[]} statOptions - Statistic series options for this section
 * @returns {HaFormSchema[]} The statistics-graph-only fields
 */
const statisticsGraphSchema = (
  prefix: string,
  statOptions: { value: string; label: string }[],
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
    localizedOptions(STATISTIC_PERIODS, PERIOD_LABELS),
  ),
  {
    name: 'stat_types',
    label: localize('editor.graph.stat_types', { graph: prefix }),
    selector: {
      select: {
        options: statOptions,
        multiple: true,
      },
    },
  },
  selectSchema(
    'chart_type',
    localize('editor.graph.chart_type', { graph: prefix }),
    localizedOptions(CHART_TYPES, CHART_TYPE_LABELS),
  ),
];

/** Inputs shared by both graph editor sections. */
interface GraphSectionSchemaOptions {
  name: GraphSectionKey;
  label: TranslationKey;
  icon: string;
  entitiesLabel: TranslationKey;
  presentation: GraphSectionConfig['presentation'];
  entityFilter: EntitySelectorFilter;
  prefix: TranslationKey;
  graphType: GraphType;
  stats: readonly (keyof typeof STAT_LABELS)[];
  wholeNumbers?: boolean;
}

/**
 * Builds one expandable graph section (`chonk` / `visits`) for an editor.
 * @param {GraphSectionSchemaOptions} opts - Section labels, filters, and type
 * @returns {HaFormSchema} The expandable section schema
 */
const graphSectionSchema = (opts: GraphSectionSchemaOptions): HaFormSchema => {
  const fields: HaFormSchema[] = [
    selectSchema(
      'presentation',
      localize('editor.presentation'),
      localizedOptions(GRAPH_PRESENTATIONS, PRESENTATION_LABELS),
    ),
  ];
  if (opts.presentation !== 'off') {
    fields.push(
      {
        name: 'kitties',
        label: localize(opts.entitiesLabel),
        selector: {
          entity: { multiple: true, reorder: true, filter: opts.entityFilter },
        },
      },
      booleanSchema('collapsed', localize('editor.collapsed')),
    );
  }
  if (opts.presentation === 'graph') {
    fields.push(
      selectSchema(
        'graph_type',
        localize('editor.graph_type'),
        localizedOptions(GRAPH_TYPES, GRAPH_TYPE_LABELS),
      ),
      ...(opts.graphType === 'statistics'
        ? statisticsGraphSchema(
            localize(opts.prefix),
            localizedOptions(opts.stats, STAT_LABELS),
          )
        : historyGraphSchema(localize(opts.prefix))),
      booleanSchema('hide_names', localize('editor.hide_names')),
    );
    if (opts.wholeNumbers)
      fields.push(
        booleanSchema('whole_numbers', localize('editor.whole_numbers')),
      );
  }
  return {
    name: opts.name,
    label: localize(opts.label),
    type: 'expandable',
    icon: opts.icon,
    schema: fields,
  };
};

/**
 * Strips empty/default values from a graph section (`chonk` / `visits`) in
 * place, deleting the whole object when nothing meaningful remains. Keeps
 * stored configs minimal.
 * @param {ConfigWithGraphs} config - The card config to normalize
 * @param {GraphSectionKey} key - Which graph section to clean
 * @param {GraphDefaults} defaults - Values considered redundant
 * @param {'off' | 'graph'} fallback - The presentation the card assumes unset
 */
const cleanGraphSection = (
  config: ConfigWithGraphs,
  key: GraphSectionKey,
  defaults: GraphDefaults,
  fallback: 'off' | 'graph',
): void => {
  const section = config[key];
  if (!section) {
    return;
  }

  const isDefault: Partial<Record<keyof GraphSectionConfig, boolean>> = {
    collapsed: !section.collapsed,
    hide_names: !section.hide_names,
    whole_numbers: !section.whole_numbers,
    kitties: !section.kitties?.length,
    graph_type:
      !section.graph_type || section.graph_type === defaults.graph_type,
    hours_to_show:
      !section.hours_to_show ||
      section.hours_to_show === defaults.hours_to_show,
    days_to_show:
      !section.days_to_show || section.days_to_show === defaults.days_to_show,
    period: !section.period || section.period === defaults.period,
    stat_types:
      !section.stat_types?.length ||
      equal(section.stat_types, defaults.stat_types),
    chart_type:
      !section.chart_type || section.chart_type === defaults.chart_type,
  };

  for (const [prop, drop] of Object.entries(isDefault)) {
    if (drop) {
      delete section[prop as keyof typeof section];
    }
  }

  if (section.presentation === fallback) delete section.presentation;
  if (Object.keys(section).length === 0) {
    delete config[key];
  }
};

/** What sets one graph section apart from the other, in the form and on save. */
interface GraphSection extends Omit<
  GraphSectionSchemaOptions,
  'presentation' | 'graphType'
> {
  /** What the card draws until chosen, and so what saving leaves out */
  defaults: GraphDefaults;
}

const GRAPH_SECTIONS: readonly GraphSection[] = [
  {
    name: 'chonk',
    label: 'editor.weight',
    icon: 'mdi:weight',
    entitiesLabel: 'editor.weight.entities',
    entityFilter: WEIGHT_ENTITY_FILTER,
    prefix: 'editor.weight.graph',
    stats: WEIGHT_STATS,
    defaults: WEIGHT_GRAPH_DEFAULTS,
  },
  {
    name: 'visits',
    label: 'editor.visits',
    icon: 'mdi:paw',
    entitiesLabel: 'editor.visits.entities',
    entityFilter: VISITS_ENTITY_FILTER,
    prefix: 'editor.visits.graph',
    stats: VISITS_STATS,
    wholeNumbers: true,
    defaults: VISITS_GRAPH_DEFAULTS,
  },
];

/**
 * Builds both expandable graph sections for an editor, each with the fields
 * its chosen presentation and graph type call for.
 * @param {ConfigWithGraphs} [config] - The card's configuration so far
 * @param {'off' | 'graph'} fallback - The presentation the card assumes unset
 * @returns {HaFormSchema[]} The weight section, then the visits section
 */
export const graphSectionSchemas = (
  config: ConfigWithGraphs | undefined,
  fallback: 'off' | 'graph',
): HaFormSchema[] =>
  GRAPH_SECTIONS.map(({ defaults, ...section }) =>
    graphSectionSchema({
      ...section,
      presentation: config?.[section.name]?.presentation ?? fallback,
      graphType: config?.[section.name]?.graph_type ?? defaults.graph_type,
    }),
  );

/**
 * Strips empty and default values from both graph sections, in place.
 * @param {ConfigWithGraphs} config - The card config to normalize
 * @param {'off' | 'graph'} fallback - The presentation the card assumes unset
 */
export const cleanGraphSections = (
  config: ConfigWithGraphs,
  fallback: 'off' | 'graph',
): void => {
  for (const { name, defaults } of GRAPH_SECTIONS) {
    cleanGraphSection(config, name, defaults, fallback);
  }
};
