import { selectOptions } from '@cards/editors/select-options';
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
  GRAPH_PRESENTATIONS,
  GRAPH_TYPES,
  type GraphSectionConfig,
  type GraphType,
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

/** Statistic series offered for the pet weight graph (a continuous measurement). */
const WEIGHT_STAT_OPTIONS = [
  { value: 'mean', label: 'Mean' },
  { value: 'min', label: 'Min' },
  { value: 'max', label: 'Max' },
];

/**
 * Statistic series offered for the visits graph. `visits_today` resets daily,
 * so only running totals make sense — mean/min/max would be meaningless.
 */
const VISITS_STAT_OPTIONS = [
  { value: 'change', label: 'Total per period' },
  { value: 'sum', label: 'Sum' },
];

const PRESENTATION_LABELS: Record<
  (typeof GRAPH_PRESENTATIONS)[number],
  string
> = { off: 'Off', trend: '7-day trend', graph: 'Detailed graph' };

const GRAPH_TYPE_LABELS: Record<GraphType, string> = {
  history: 'History',
  statistics: 'Statistics',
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
    label: `${prefix} hours to show`,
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
    label: `${prefix} days to show`,
    selector: {
      number: {
        min: 1,
        max: 365,
        mode: 'box',
        unit_of_measurement: 'days',
      },
    },
  },
  {
    name: 'period',
    label: `${prefix} statistics period`,
    selector: {
      select: {
        options: [
          { value: 'auto', label: 'Automatic' },
          { value: '5minute', label: '5 minutes' },
          { value: 'hour', label: 'Hour' },
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
        ],
      },
    },
  },
  {
    name: 'stat_types',
    label: `${prefix} statistic types`,
    selector: {
      select: {
        options: statOptions,
        multiple: true,
      },
    },
  },
  {
    name: 'chart_type',
    label: `${prefix} chart type`,
    selector: {
      select: {
        options: [
          { value: 'line', label: 'Line' },
          { value: 'line-stack', label: 'Stacked line' },
          { value: 'bar', label: 'Bar' },
          { value: 'bar-stack', label: 'Stacked bar' },
        ],
      },
    },
  },
];

/** Inputs shared by both graph editor sections. */
interface GraphSectionSchemaOptions {
  name: GraphSectionKey;
  label: string;
  icon: string;
  entitiesLabel: string;
  presentation: GraphSectionConfig['presentation'];
  entityFilter: EntitySelectorFilter;
  prefix: string;
  graphType: GraphType;
  statOptions: { value: string; label: string }[];
  wholeNumbers?: boolean;
}

/**
 * Builds one expandable graph section (`chonk` / `visits`) for an editor.
 * @param {GraphSectionSchemaOptions} opts - Section labels, filters, and type
 * @returns {HaFormSchema} The expandable section schema
 */
const graphSectionSchema = (opts: GraphSectionSchemaOptions): HaFormSchema => {
  const fields: HaFormSchema[] = [
    {
      name: 'presentation',
      label: 'Display',
      selector: {
        select: {
          options: selectOptions(GRAPH_PRESENTATIONS, PRESENTATION_LABELS),
        },
      },
    },
  ];
  if (opts.presentation !== 'off') {
    fields.push(
      {
        name: 'kitties',
        label: opts.entitiesLabel,
        selector: {
          entity: { multiple: true, reorder: true, filter: opts.entityFilter },
        },
      },
      {
        name: 'collapsed',
        label: 'Start collapsed',
        selector: { boolean: {} },
      },
    );
  }
  if (opts.presentation === 'graph') {
    fields.push(
      {
        name: 'graph_type',
        label: 'Graph type',
        selector: {
          select: {
            options: selectOptions(GRAPH_TYPES, GRAPH_TYPE_LABELS),
          },
        },
      },
      ...(opts.graphType === 'statistics'
        ? statisticsGraphSchema(opts.prefix, opts.statOptions)
        : historyGraphSchema(opts.prefix)),
      {
        name: 'hide_names',
        label: 'Hide pet names',
        selector: { boolean: {} },
      },
    );
    if (opts.wholeNumbers)
      fields.push({
        name: 'whole_numbers',
        label: 'Whole-number axis',
        selector: { boolean: {} },
      });
  }
  return {
    name: opts.name,
    label: opts.label,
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
    hide: !section.hide,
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

  if (section.presentation === fallback && Object.keys(section).length === 1) {
    delete section.presentation;
  }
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
    label: 'Weight history',
    icon: 'mdi:weight',
    entitiesLabel: 'Weight entities',
    entityFilter: WEIGHT_ENTITY_FILTER,
    prefix: 'Weight graph',
    statOptions: WEIGHT_STAT_OPTIONS,
    defaults: WEIGHT_GRAPH_DEFAULTS,
  },
  {
    name: 'visits',
    label: 'Visit history',
    icon: 'mdi:paw',
    entitiesLabel: 'Visit entities',
    entityFilter: VISITS_ENTITY_FILTER,
    prefix: 'Visits graph',
    statOptions: VISITS_STAT_OPTIONS,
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
