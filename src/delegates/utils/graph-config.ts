import type { PetReport } from '@/types/types';
import type { LovelaceCardConfig } from '@hass/data/lovelace/config/card';
import {
  WHOLE_NUMBER_AXIS_MIN_MAX,
  type GraphDefaults,
  type GraphPresentation,
  type GraphSectionConfig,
  type GraphType,
  type PetMetric,
} from '@type/config';

/** How a graph section shows its metric, `off` until it is asked to. */
export const graphPresentation = (
  section: GraphSectionConfig | undefined,
): GraphPresentation => section?.presentation ?? 'off';

/**
 * The sensors a graph section plots: the ones it lists, else every pet's
 * sensor for its metric, in the pets' order.
 * @param {GraphSectionConfig | undefined} section - The section's config
 * @param {PetReport[]} pets - The household's pets
 * @param {PetMetric} metric - What the section plots
 * @returns {string[]} Entity ids
 */
export const graphEntities = (
  section: GraphSectionConfig | undefined,
  pets: PetReport[],
  metric: PetMetric,
): string[] =>
  section?.entities?.length
    ? section.entities
    : pets.flatMap((pet) => pet[metric] ?? []);

/**
 * Builds the wrapped HA card config for a graph: `history-graph` or
 * `statistics-graph`, as the section's presentation says. Pure — the caller
 * owns both the entity list and the metric's defaults.
 * @param {string[]} entities - Entity ids to plot
 * @param {GraphType} type - Which of Home Assistant's graphs
 * @param {GraphSectionConfig | undefined} options - The section's options
 * @param {GraphDefaults} defaults - Fallbacks for unset options
 * @returns {LovelaceCardConfig} The history-graph or statistics-graph config
 */
export const buildGraphConfig = (
  entities: string[],
  type: GraphType,
  options: GraphSectionConfig | undefined,
  defaults: GraphDefaults,
): LovelaceCardConfig => {
  // both graph cards take the same y-axis bounds; fit_y_data lets the axis
  // grow past the minimum on busier days
  const axis = options?.whole_numbers
    ? { min_y_axis: 0, max_y_axis: WHOLE_NUMBER_AXIS_MIN_MAX, fit_y_data: true }
    : {};

  if (type === 'statistics') {
    return {
      type: 'statistics-graph',
      entities,
      days_to_show: options?.days_to_show ?? defaults.days_to_show,
      stat_types: options?.stat_types?.length
        ? options.stat_types
        : defaults.stat_types,
      chart_type: options?.chart_type ?? defaults.chart_type,
      hide_legend: !!options?.hide_names,
      period: options?.period ?? defaults.period,
      ...axis,
    };
  }

  return {
    type: 'history-graph',
    entities,
    hours_to_show: options?.hours_to_show ?? defaults.hours_to_show,
    show_names: !options?.hide_names,
    ...axis,
  };
};
