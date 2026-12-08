import type { DutyReport } from '@/types/types';

/** What a duty report says about the device itself, not one of its entities. */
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
