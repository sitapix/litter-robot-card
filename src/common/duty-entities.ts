import type { DutyReport } from '@/types/types';
import type { HassEntities, HassEntity } from '@hass/ws/types';

/**
 * An entity as Home Assistant has it now.
 * @param {HassEntities | undefined} states - Home Assistant's states
 * @param {string | null | undefined} id - The entity; a robot may have none
 * @returns {HassEntity | undefined} The entity, when there is one
 */
export const entityIn = (
  states: HassEntities | undefined,
  id: string | null | undefined,
): HassEntity | undefined => (id ? states?.[id] : undefined);

/**
 * An entity's state string.
 * @param {HassEntities | undefined} states - Home Assistant's states
 * @param {string | null | undefined} id - The entity; a robot may have none
 * @returns {string | undefined} Its state, when there is one
 */
export const stateIn = (
  states: HassEntities | undefined,
  id: string | null | undefined,
): string | undefined => entityIn(states, id)?.state;

/** A registered gauge can be missing its state entirely at startup. Keep
 * watching its id in the snapshot, but reserve room only for drawn gauges.
 * An explicit unavailable reading is still a state the gauge can show. */
export const visibleLevels = (duty: DutyReport, states: HassEntities) => {
  const visible = (id?: string | null) => (id && states?.[id] ? id : null);
  const litter_level = visible(duty.litter_level);
  const waste_drawer = visible(duty.waste_drawer);
  return {
    count: Number(!!litter_level) + Number(!!waste_drawer),
    sensors:
      litter_level === duty.litter_level && waste_drawer === duty.waste_drawer
        ? duty
        : {
            litter_level,
            waste_drawer,
            litter_state: duty.litter_state ?? null,
          },
  };
};

/** The duty report's fields about the device itself: name, model and serial. */
const DEVICE_FIELDS: ReadonlySet<string> = new Set<keyof DutyReport>([
  'name',
  'model',
  'serial_number',
]);

const ids = (value: unknown): string[] => {
  if (typeof value === 'string') return value ? [value] : [];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(ids);
};

/**
 * Every entity a duty report names: the robot's own, its sleep schedule's,
 * and the pet sensors its graphs plot. Whatever draws from a report watches
 * these, so a field added to the report is watched without being listed again.
 * @param {Partial<DutyReport>} duty - The robot's resolved entities
 * @returns {string[]} Their entity ids
 */
export const dutyEntityIds = (duty: Partial<DutyReport>): string[] =>
  Object.entries(duty).flatMap(([field, value]) =>
    DEVICE_FIELDS.has(field) ? [] : ids(value),
  );
