import {
  booleanSchema,
  localizedOptions,
  selectSchema,
} from '@cards/editors/select-options';
import { localize } from '@common/localize';
import { petName } from '@common/pet-entities';
import {
  graphEntities,
  graphPresentation,
} from '@delegates/utils/graph-config';
import {
  CHART_TYPES,
  GRAPH_DEFAULTS,
  GRAPH_PRESENTATIONS,
  type GraphPresentation,
  type GraphSectionConfig,
  PET_METRICS,
  type PetMetric,
  STATISTIC_PERIODS,
  type StatisticType,
} from '@type/config';
import type { PetReport } from '@type/types';
import type { EditorField, EditorSection } from './editor-form';

/**
 * Editor pieces for the `weight` / `visits` graph sections, shared by the
 * robot card and pet card editors — both store the same
 * {@link GraphSectionConfig}.
 */

/** A config with graph sections, i.e. either card's config. */
type ConfigWithGraphs = Partial<Record<PetMetric, GraphSectionConfig>>;

/**
 * Show the same range and series as the graph, even before the first edit.
 * @param {T} config - Either card's config
 * @returns {T} The form's data
 */
export const graphFormData = <T extends ConfigWithGraphs>(config: T): T => ({
  ...config,
  weight: graphData(config.weight, 'weight'),
  visits: graphData(config.visits, 'visits'),
});

const graphData = (
  section: GraphSectionConfig | undefined,
  metric: PetMetric,
): GraphSectionConfig => {
  const presentation = graphPresentation(section);
  const defaults = GRAPH_DEFAULTS[metric];
  if (presentation === 'history')
    return { hours_to_show: defaults.hours_to_show, ...section, presentation };
  if (presentation === 'statistics')
    return {
      days_to_show: defaults.days_to_show,
      period: defaults.period,
      chart_type: defaults.chart_type,
      ...section,
      stat_types: section?.stat_types?.length
        ? section.stat_types
        : [...defaults.stat_types],
      presentation,
    };
  return { ...section, presentation };
};

const historyGraphSchema = (): EditorField[] => [
  {
    name: 'hours_to_show',
    label: localize('editor.graph.hours'),
    selector: { number: { min: 1, max: 720, mode: 'box' } },
  },
];

/** The statistic series the editor names, and so can offer. */
type OfferedStat = Extract<
  StatisticType,
  'mean' | 'min' | 'max' | 'change' | 'sum'
>;

/**
 * Builds the fields shown only for the `statistics-graph`.
 * @param {readonly OfferedStat[]} stats - Statistic series this section offers
 * @returns {EditorField[]} The statistics-graph-only fields
 */
const statisticsGraphSchema = (
  stats: readonly OfferedStat[],
): EditorField[] => [
  {
    name: 'days_to_show',
    label: localize('editor.graph.days'),
    selector: {
      number: {
        min: 1,
        max: 365,
        mode: 'box',
      },
    },
  },
  selectSchema(
    'period',
    localize('editor.graph.period'),
    localizedOptions(STATISTIC_PERIODS, 'editor.period'),
  ),
  {
    name: 'stat_types',
    label: localize('editor.graph.stat_types'),
    selector: {
      select: {
        options: localizedOptions(stats, 'editor.stat'),
        multiple: true,
      },
    },
  },
  selectSchema(
    'chart_type',
    localize('editor.graph.chart_type'),
    localizedOptions(CHART_TYPES, 'editor.chart'),
  ),
];

/** What sets one graph section apart from the other, in the form. */
interface GraphSection {
  icon: string;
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
    stats: ['mean', 'min', 'max'],
  },
  visits: {
    icon: 'mdi:paw',
    stats: ['change', 'sum'],
    wholeNumbers: true,
  },
};

/**
 * Builds one expandable graph section for an editor, with the fields its
 * chosen presentation calls for.
 * @param {PetMetric} metric - The section
 * @param {GraphPresentation} presentation - How it shows now
 * @param {PetReport[]} household - All pets whose sensors the picker offers
 * @param {PetReport[]} pets - The pets the card follows when no sensors are chosen
 * @returns {EditorSection} The expandable section schema
 */
const graphSectionSchema = (
  metric: PetMetric,
  presentation: GraphPresentation,
  household: PetReport[],
  pets: PetReport[],
): EditorSection => {
  const section = GRAPH_SECTIONS[metric];
  const fields: EditorField[] = [
    selectSchema(
      'presentation',
      localize('editor.presentation'),
      localizedOptions(GRAPH_PRESENTATIONS, 'editor.presentation'),
    ),
  ];
  if (presentation !== 'off') {
    const names = pets.filter((pet) => pet[metric]).map((pet) => petName(pet));
    fields.push(
      {
        name: 'entities',
        hint: names.length
          ? localize('editor.graph.automatic', { pets: names.join(', ') })
          : localize('editor.graph.no_sensors'),
        label: localize(`editor.${metric}.entities`),
        selector: {
          entity: {
            multiple: true,
            reorder: true,
            include_entities: graphEntities(undefined, household, metric),
          },
        },
      },
      booleanSchema('collapsed', localize('editor.collapsed')),
    );
  }
  if (presentation === 'history' || presentation === 'statistics') {
    fields.push(
      ...(presentation === 'statistics'
        ? statisticsGraphSchema(section.stats)
        : historyGraphSchema()),
      booleanSchema('hide_names', localize('editor.hide_names')),
    );
    if (section.wholeNumbers)
      fields.push(
        booleanSchema('whole_numbers', localize('editor.whole_numbers')),
      );
  }
  return {
    name: metric,
    label: localize(`editor.${metric}`),
    summary: localize(`editor.presentation.${presentation}`),
    nested: true,
    icon: section.icon,
    schema: fields,
  };
};

/**
 * Builds both expandable graph sections for an editor, each with the fields
 * its chosen presentation calls for.
 * @param {ConfigWithGraphs | undefined} config - The card's configuration so far
 * @param {PetReport[]} household - All pets whose sensors the picker offers
 * @param {PetReport[]} pets - The pets selected for this card
 * @returns {EditorSection[]} The weight section, then the visits section
 */
export const graphSectionSchemas = (
  config: ConfigWithGraphs | undefined,
  household: PetReport[],
  pets: PetReport[] = household,
): EditorSection[] =>
  PET_METRICS.map((metric) =>
    graphSectionSchema(
      metric,
      graphPresentation(config?.[metric]),
      household,
      pets,
    ),
  );
