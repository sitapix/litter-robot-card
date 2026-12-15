import { LITTERROBOT_PLATFORM } from '@common/pet-entities';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';
import type { HomeAssistant } from '@hass/types';
import type { DutyReport, PetReport } from '@type/types';

/**
 * The integration's translation key for each duty report field: the key
 * `scoopDroppings` files an entity under.
 */
const KEY_OF = {
  waste_drawer: 'waste_drawer',
  litter_level: 'litter_level',
  litter_state: 'litter_level_state',
  reset: 'reset',
  reset_waste_drawer: 'reset_waste_drawer',
  litter_box: 'litter_box',
  night_light: 'night_light',
  night_light_switch: 'night_light_mode',
  sleep_start: 'sleep_mode_start_time',
  sleep_end: 'sleep_mode_end_time',
  pet_weight: 'pet_weight',
  scoops_saved: 'scoops_saved_count',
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
  status: 'status_code',
  hopper_status: 'hopper_status',
  hopper_connected: 'hopper_connected',
} as const satisfies Partial<Record<keyof DutyReport, string>>;

/** Home Assistant's registries, and the pets' weight readings. */
export type Household = Pick<HomeAssistant, 'devices' | 'entities' | 'states'>;

/**
 * Home Assistant's registries as the Litter-Robot integration fills them: a
 * device for each robot, its entities filed under their translation keys,
 * and a device for each pet with its weight, visits and photo. A pet's
 * weight sensor is told apart by its reading, so each one gets a state.
 * Every call makes new registries, so a card handed them works its robot
 * and pets out again.
 * @param {Record<string, Partial<DutyReport>>} robots - What each robot reports, by device id; its name, model and serial number go on the device
 * @param {PetReport[]} [pets] - The household's pets
 * @returns {Household} The devices, the entities, and the pets' weight states
 */
export const household = (
  robots: Record<string, Partial<DutyReport>>,
  pets: PetReport[] = [],
): Household => {
  const devices: Record<string, unknown> = {};
  const entities: Record<string, EntityRegistryDisplayEntry> = {};
  const states: Record<string, unknown> = {};
  const register = (entity_id: string, device_id: string, key?: string) => {
    entities[entity_id] = {
      entity_id,
      device_id,
      platform: LITTERROBOT_PLATFORM,
      ...(key && { translation_key: key }),
    };
  };

  for (const [id, duty] of Object.entries(robots)) {
    devices[id] = {
      id,
      name: duty.name,
      model: duty.model ?? null,
      serial_number: duty.serial_number ?? null,
      identifiers: [],
    };
    for (const [field, key] of Object.entries(KEY_OF)) {
      const entity = duty[field as keyof typeof KEY_OF];
      if (entity) register(entity, id, key);
    }
  }

  for (const { id, name, weight, visits, image } of pets) {
    devices[id] = { id, name, identifiers: [] };
    if (weight) {
      register(weight, id);
      states[weight] = {
        entity_id: weight,
        state: '4.2',
        attributes: { device_class: 'weight' },
      };
    }
    if (visits) register(visits, id, 'visits_today');
    if (image) register(image, id);
  }

  return { devices, entities, states } as Household;
};
