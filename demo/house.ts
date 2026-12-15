/**
 * A stand-in household: one Litter-Robot and two cats, as plain data. The
 * demo page makes a live Home Assistant of it (`home.ts`); the browser tests
 * hand it to the built card as it is, so it has to survive being sent as JSON.
 */

import { familyOf, MODELS as ROBOTS } from '../src/common/robot-model';
import type { HassEntities } from '../src/hass/ws/types';
import type { ModelKey } from '../src/types/config';

export const ROBOT = 'robot-device';

/** What the house calls its robot: the card's title unless one is given. */
export const ROBOT_NAME = 'Laundry Robot';

/** The robots the card has artwork for, as the integration reports them. */
export const MODELS = {
  lr3: { model: 'Litter-Robot 3', serial: 'LR3C000001' },
  lr4: { model: 'Litter-Robot 4', serial: 'LR4C000001' },
  lr5: { model: 'Litter-Robot 5', serial: 'LR5C000001' },
  'lr5-pro': { model: 'Litter-Robot 5 Pro', serial: 'LR5P000001' },
  lre: { model: 'Litter-Robot Evo', serial: 'LREC000001' },
} as const satisfies Record<ModelKey, { model: string; serial: string }>;

export type Model = keyof typeof MODELS;

/** Only the demo needs to guess capabilities. Real cards use the registry. */
export const canFitHopper = (model: Model): boolean =>
  !!ROBOTS[model].accessories;

// Home Assistant Core 2026.12.2, homeassistant/components/litterrobot.
// Each platform registers its own entities. Only the demo guesses from a model.
const reports = (model: Model, key: string): boolean => {
  const family = familyOf(model);
  switch (key) {
    case 'night_light_mode':
      return family === 'lr3';
    case 'power_status':
      return family === 'lr3' || family === 'lr4';
    case 'next_filter_replacement':
    case 'change_filter':
    case 'night_light':
    case 'online':
    case 'scoops_saved_count':
    case 'bonnet_removed':
    case 'drawer_removed':
      return family === 'lr5';
    case 'reset_waste_drawer':
      return family !== 'lr4';
    case 'pet_weight':
    case 'reset':
    case 'litter_level':
    case 'laser_dirty':
    case 'globe_light':
    case 'globe_brightness':
    case 'brightness_level':
      return family !== 'lr3';
    default:
      return true;
  }
};

export interface House {
  devices: Record<string, object>;
  entities: Record<string, object>;
  states: HassEntities;
  dark: boolean;
}

/** What differs from the usual house: entity states, by translation key. */
export interface HouseOptions {
  states?: Record<string, string>;
  dark?: boolean;
  model?: Model;

  /** True for a fitted hopper, false to omit its entities. By default
   * a capable robot reports an unknown status, as in Home Assistant's LR4 fixture. */
  hopper?: boolean;

  /** Include the optional sensors the demo uses for alerts and stats. */
  diagnostics?: boolean;

  /** When the states were last reported; now when omitted */
  at?: string;
}

/** The robot's entities: translation key, domain, state, attributes. */
const ROBOT_ENTITIES: [string, string, string, object?][] = [
  ['status_code', 'sensor', 'rdy'],
  ['litter_level', 'sensor', '72', { unit_of_measurement: '%' }],
  ['waste_drawer', 'sensor', '38', { unit_of_measurement: '%' }],
  ['litter_box', 'vacuum', 'docked'],
  ['reset', 'button', 'unknown'],
  ['reset_waste_drawer', 'button', 'unknown'],
  ['online', 'binary_sensor', 'on'],
  ['sleeping', 'binary_sensor', 'off'],
  ['sleep_mode_start_time', 'sensor', 'unknown', { device_class: 'timestamp' }],
  ['sleep_mode_end_time', 'sensor', 'unknown', { device_class: 'timestamp' }],
  [
    'next_filter_replacement',
    'sensor',
    'unknown',
    { device_class: 'timestamp' },
  ],
  ['change_filter', 'button', 'unknown'],
  [
    'pet_weight',
    'sensor',
    '11.32',
    { device_class: 'weight', unit_of_measurement: 'lb' },
  ],
  ['drawer_removed', 'binary_sensor', 'off'],
  ['bonnet_removed', 'binary_sensor', 'off'],
  ['laser_dirty', 'binary_sensor', 'off'],
  ['power_status', 'binary_sensor', 'on'],
  ['total_cycles', 'sensor', '1284'],
  ['scoops_saved_count', 'sensor', '1284'],
  ['last_seen', 'sensor', '', { device_class: 'timestamp' }],
  [
    'cycle_delay',
    'select',
    '7',
    { options: ['3', '7', '15', '25', '30'], unit_of_measurement: 'min' },
  ],
  ['panel_lockout', 'switch', 'off'],
  ['night_light_mode', 'switch', 'on'],
  [
    'night_light',
    'light',
    'on',
    { brightness: 178, rgb_color: [255, 255, 255] },
  ],
  ['globe_light', 'select', 'auto', { options: ['off', 'on', 'auto'] }],
  [
    'globe_brightness',
    'select',
    'medium',
    { options: ['low', 'medium', 'high'] },
  ],
  [
    'brightness_level',
    'select',
    'medium',
    { options: ['low', 'medium', 'high'] },
  ],
];

// Disabled entities are absent from Home Assistant's display registry.
const OPTIONAL = new Set([
  'online',
  'sleeping',
  'power_status',
  'total_cycles',
  'hopper_connected',
]);

const HOPPER_ENTITIES: typeof ROBOT_ENTITIES = [
  ['hopper_status', 'sensor', 'enabled'],
  ['hopper_connected', 'binary_sensor', 'on', { device_class: 'connectivity' }],
];

export const PETS = ['Ada', 'Bo'];

/** The entity the robot reports a reading through, by its translation key. */
export const entityOf = (key: string): string => {
  const entry = [...ROBOT_ENTITIES, ...HOPPER_ENTITIES].find(
    ([name]) => name === key,
  );
  return `${entry?.[1] ?? 'sensor'}.laundry_${key}`;
};

/** A pet's sensors. */
export const petSensors = (name: string) => {
  const id = name.toLowerCase();
  return {
    device: `pet-${id}`,
    weight: `sensor.${id}_weight`,
    visits: `sensor.${id}_visits_today`,
  };
};

export const house = ({
  states = {},
  dark = false,
  model = 'lr5',
  hopper,
  diagnostics = false,
  at = new Date().toISOString(),
}: HouseOptions = {}): House => {
  const built: House = {
    devices: {
      [ROBOT]: {
        id: ROBOT,
        name: ROBOT_NAME,
        model: MODELS[model].model,
        serial_number: MODELS[model].serial,
        identifiers: [['litterrobot', MODELS[model].serial]],
      },
    },
    entities: {},
    states: {},
    dark,
  };
  const add = (
    id: string,
    device: string,
    key: string | undefined,
    state: string,
    attributes: object = {},
  ) => {
    built.entities[id] = {
      entity_id: id,
      device_id: device,
      platform: 'litterrobot',
      translation_key: key,
    };
    built.states[id] = {
      entity_id: id,
      state,
      attributes: { ...attributes },
      last_changed: at,
      last_updated: at,
    };
  };
  const reported =
    hopper !== false && canFitHopper(model)
      ? [...ROBOT_ENTITIES, ...HOPPER_ENTITIES]
      : ROBOT_ENTITIES;
  const defaults: Record<string, string> = {
    last_seen: at,
    next_filter_replacement: new Date(
      Date.parse(at) + 14 * 86_400_000,
    ).toISOString(),
    ...(!hopper && { hopper_status: 'unknown', hopper_connected: 'off' }),
    ...(model === 'lr3' && { total_cycles: '11' }),
  };
  for (const [key, , state, attributes] of reported) {
    if (!reports(model, key)) continue;
    if (!diagnostics && OPTIONAL.has(key) && states[key] === undefined)
      continue;
    const value = states[key] ?? defaults[key] ?? state;
    const attrs =
      key === 'cycle_delay' && model === 'lr3'
        ? { ...attributes, options: ['3', '7', '15'] }
        : attributes;
    add(entityOf(key), ROBOT, key, value, attrs);
  }
  // The LR3 also has a writable time with the timestamp sensor's key.
  if (model === 'lr3') {
    add(
      'time.laundry_sleep_mode_start_time',
      ROBOT,
      'sleep_mode_start_time',
      '22:00:00',
    );
  }
  PETS.forEach((name, index) => {
    const pet = petSensors(name);
    built.devices[pet.device] = {
      id: pet.device,
      name,
      identifiers: [['litterrobot', pet.device]],
    };
    add(pet.weight, pet.device, undefined, `${9.4 + index}`, {
      device_class: 'weight',
      unit_of_measurement: 'lb',
    });
    add(pet.visits, pet.device, 'visits_today', `${3 + index}`);
  });
  return built;
};
