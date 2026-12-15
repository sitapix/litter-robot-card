import {
  type DutyReport,
  type RobotEntities,
  type SleepScheduleDay,
  WEEKDAYS,
  type Weekday,
} from '@/types/types';
import { localize } from '@common/localize';
import { deviceName, litterRobotEntities } from '@common/pet-entities';
import { computeDomain } from '@hass/common/entity/compute_domain';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';
import { getDevice } from '@hass/delegates/retrievers/device';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';

/** The duty report's field for each of the integration's translation keys. */
const FIELD_BY_KEY = {
  waste_drawer: 'waste_drawer',
  litter_level: 'litter_level',
  litter_level_state: 'litter_state',
  reset: 'reset',
  reset_waste_drawer: 'reset_waste_drawer',
  litter_box: 'litter_box',
  night_light: 'night_light',
  night_light_mode: 'night_light_switch',
  sleep_mode_start_time: 'sleep_start',
  sleep_mode_end_time: 'sleep_end',
  pet_weight: 'pet_weight',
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
} as const satisfies Record<string, keyof RobotEntities>;

type RobotKey = keyof typeof FIELD_BY_KEY;
const isRobotKey = (key: string): key is RobotKey =>
  Object.hasOwn(FIELD_BY_KEY, key);

/** Keys shared with a read-only sensor, and the domain of the one to keep. */
const SETTABLE_DOMAIN: Partial<Record<RobotKey, string>> = {
  night_light_mode: 'switch',
  sleep_mode_start_time: 'time',
  sleep_mode_end_time: 'sensor',
};

/** The sleep schedule's keys: each day's switch and its two times. */
const SCHEDULE_KEYS = new Map<string, [Weekday, keyof SleepScheduleDay]>(
  WEEKDAYS.flatMap((day) => [
    [`sleep_mode_${day}`, [day, 'enabled']],
    [`sleep_mode_start_time_${day}`, [day, 'start']],
    [`sleep_mode_end_time_${day}`, [day, 'end']],
  ]),
);

/**
 * Files one of the robot's entities in its report, by its translation key.
 * An entity whose key the card does not use is left out.
 * @param {EntityRegistryDisplayEntry} entity - One of the robot's entities
 * @param {Partial<DutyReport>} report - The report so far
 */
const file = (
  entity: EntityRegistryDisplayEntry,
  report: Partial<DutyReport>,
): void => {
  const key = entity.translation_key;
  if (!key) return;

  if (isRobotKey(key)) {
    // A read-only sensor and the control can share a translation key.
    const domain = SETTABLE_DOMAIN[key];
    if (domain && computeDomain(entity.entity_id) !== domain) return;

    report[FIELD_BY_KEY[key]] = entity.entity_id;
    return;
  }

  const scheduled = SCHEDULE_KEYS.get(key);
  if (!scheduled) return;
  const [day, field] = scheduled;
  report.sleep_schedule ??= {};
  report.sleep_schedule[day] ??= {};
  report.sleep_schedule[day][field] = entity.entity_id;
};

/**
 * The configured robot's entities, by what each one is, read from their
 * translation keys. The household's pets are their own devices, found by
 * `herdKitties`.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {Config} config - The card config
 * @returns {DutyReport | undefined} The robot, or `undefined` without its device
 */
export const scoopDroppings = (
  hass: HomeAssistant,
  config: Config,
): DutyReport | undefined => {
  const device = getDevice(hass, config.device_id);
  if (!device) return undefined;

  const report: DutyReport = {
    name: deviceName(hass, config.device_id) ?? localize('name.robot'),
    model: device.model ?? null,
    serial_number: device.serial_number ?? null,
  };

  for (const entity of litterRobotEntities(hass)) {
    if (entity.device_id === config.device_id) file(entity, report);
  }

  return report;
};
