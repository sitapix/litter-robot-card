import type { PetReport } from '@/types/types';
import { deviceName } from '@common/pet-entities';
import type { LovelaceCardConfig } from '@hass/data/lovelace/config/card';
import type { HomeAssistant } from '@hass/types';
import {
  DEFAULT_GRAPH_PRESENTATION,
  type GraphDefaults,
  type GraphPresentation,
  type GraphSectionConfig,
  type GraphType,
  type PetMetric,
  WHOLE_NUMBER_AXIS_MIN_MAX,
} from '@type/config';

/** Both cards show a seven-day trend unless the viewer chooses another display. */
export const graphPresentation = (
  section: GraphSectionConfig | undefined,
): GraphPresentation => section?.presentation ?? DEFAULT_GRAPH_PRESENTATION;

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
  pets: readonly PetReport[],
  metric: PetMetric,
): string[] =>
  section?.entities?.length
    ? section.entities
    : pets.flatMap((pet) => pet[metric] ?? []);

/** A sensor a graph plots, and the pet it is drawn as. */
export interface PlottedSensor {
  entity: string;

  /**
   * The pet the card lists that reports it; for a sensor of its own, one
   * named after the sensor's device
   */
  pet: PetReport;

  /**
   * Its place among the card's pets, which picks its avatar's colour: a
   * listed pet's own, else after the listed pets, one per device
   */
  place: number;
}

/**
 * Works out whose each plotted sensor is, so a graph draws it with the
 * avatar, in the colour, its pet has in the card's other lists. A sensor no
 * listed pet reports (a scale, say) is named after its device and takes a
 * colour of its own, after the pets'.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string[]} entities - The sensors, from `graphEntities`
 * @param {PetReport[]} pets - The pets the card lists
 * @returns {PlottedSensor[]} Each sensor with its pet, in the given order
 */
export const plottedSensors = (
  hass: HomeAssistant,
  entities: string[],
  pets: PetReport[],
): PlottedSensor[] => {
  const others = new Map<string, number>();
  return entities.map((entity) => {
    const device = hass.entities?.[entity]?.device_id;
    const listed = pets.findIndex((pet) => pet.id === device);
    if (listed >= 0) return { entity, pet: pets[listed]!, place: listed };
    const id = device ?? entity;
    if (!others.has(id)) others.set(id, pets.length + others.size);
    const name =
      deviceName(hass, device) ||
      hass.states?.[entity]?.attributes.friendly_name ||
      entity;
    return { entity, pet: { id, name }, place: others.get(id)! };
  });
};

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
) => {
  // both graph cards take the same y-axis bounds; fit_y_data lets the axis
  // grow past the minimum on busier days
  const axis = options?.whole_numbers
    ? { min_y_axis: 0, max_y_axis: WHOLE_NUMBER_AXIS_MIN_MAX, fit_y_data: true }
    : {};

  if (type === 'statistics') {
    return {
      type: 'statistics-graph' as const,
      entities,
      days_to_show: options?.days_to_show ?? defaults.days_to_show,
      stat_types: options?.stat_types?.length
        ? options.stat_types
        : defaults.stat_types,
      chart_type: options?.chart_type ?? defaults.chart_type,
      hide_legend: !!options?.hide_names,
      period: options?.period ?? defaults.period,
      ...axis,
    } satisfies LovelaceCardConfig;
  }

  return {
    type: 'history-graph' as const,
    entities,
    hours_to_show: options?.hours_to_show ?? defaults.hours_to_show,
    show_names: !options?.hide_names,
    ...axis,
  } satisfies LovelaceCardConfig;
};
