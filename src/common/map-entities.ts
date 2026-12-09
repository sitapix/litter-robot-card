import {
  WEEKDAYS,
  type DutyReport,
  type SleepScheduleDay,
  type Weekday,
} from '@/types/types';
import { computeDomain } from '@hass/common/entity/compute_domain';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';

const entityIdKeyToProperty = {
  waste_drawer: 'waste_drawer',
  litter_level: 'litter_level',
  litter_level_state: 'litter_state',
  reset: 'reset',
  reset_waste_drawer: 'reset_waste_drawer',
  litter_box: 'litter_box',
  pet_weight: 'pet_weight',
  night_light: 'night_light',
  night_light_mode: 'night_light_switch',
  sleep_mode_start_time: 'sleep_start',
  scoops_saved_count: 'scoops_saved',
  next_filter_replacement: 'next_filter_replacement',
  change_filter: 'change_filter',
  drawer_removed: 'drawer_removed',
  bonnet_removed: 'bonnet_removed',
  laser_dirty: 'laser_dirty',
  online: 'online',
  sleeping: 'sleeping',
  power_status: 'power_status',
  globe_light: 'globe_light',
  globe_brightness: 'globe_brightness',
  brightness_level: 'brightness_level',
  cycle_delay: 'cycle_delay',
  panel_lockout: 'panel_lockout',
  total_cycles: 'total_cycles',
  last_seen: 'last_seen',
  status_code: 'status',
  hopper_status: 'hopper_status',
  hopper_connected: 'hopper_connected',
} as const;

type EntityIdTranslationKey = keyof typeof entityIdKeyToProperty;

/** Keys shared with a read-only sensor, and the domain of the one to keep. */
const SETTABLE_DOMAIN: Record<string, string | undefined> = {
  night_light_mode: 'switch',
  sleep_mode_start_time: 'time',
};

const scheduleKeys = new Map<string, [Weekday, keyof SleepScheduleDay]>();
for (const day of WEEKDAYS) {
  scheduleKeys.set(`sleep_mode_${day}`, [day, 'enabled']);
  scheduleKeys.set(`sleep_mode_start_time_${day}`, [day, 'start']);
  scheduleKeys.set(`sleep_mode_end_time_${day}`, [day, 'end']);
}

/**
 * Fills {@link DutyReport} fields from entity translation keys.
 * @returns true when this entity was handled (matched a known key).
 */
export const mapEntitiesByTranslationKey = (
  entity: EntityRegistryDisplayEntry,
  report: Partial<DutyReport>,
): boolean => {
  const key = entity.translation_key;
  if (!key) {
    return false;
  }

  // Home Assistant gives a read-only sensor and the settable entity the same
  // translation key here; only the settable one is a control.
  const domain = SETTABLE_DOMAIN[key];
  if (domain && computeDomain(entity.entity_id) !== domain) {
    return false;
  }

  if (Object.hasOwn(entityIdKeyToProperty, key)) {
    const prop = entityIdKeyToProperty[key as EntityIdTranslationKey];
    report[prop] = entity.entity_id;
    return true;
  }

  const scheduleEntry = scheduleKeys.get(key);
  if (!scheduleEntry) return false;
  const [day, field] = scheduleEntry;
  const schedule = (report.sleep_schedule ??= {});
  (schedule[day] ??= {})[field] = entity.entity_id;
  return true;
};
