/**
 * A stand-in household: one Litter-Robot and two cats, as plain data. The
 * demo page makes a live Home Assistant of it (`home.ts`); the browser tests
 * hand it to the built card as it is, so it has to survive being sent as JSON.
 */

import type { ModelKey } from '../src/types/config';

export const ROBOT = 'robot-device';

/** The robots the card has artwork for, as the integration reports them. */
export const MODELS = {
  lr3: { model: 'Litter-Robot 3', serial: 'LR3C000001' },
  lr4: { model: 'Litter-Robot 4', serial: 'LR4C000001' },
  lr5: { model: 'Litter-Robot 5', serial: 'LR5C000001' },
  'lr5-pro': { model: 'Litter-Robot 5 Pro', serial: 'LR5P000001' },
  lre: { model: 'Litter-Robot Evo', serial: 'LREC000001' },
} as const satisfies Record<ModelKey, { model: string; serial: string }>;

export type Model = keyof typeof MODELS;

export interface EntityState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed: string;
  last_updated: string;
}

export interface House {
  devices: Record<string, object>;
  entities: Record<string, object>;
  states: Record<string, EntityState>;
  dark: boolean;
}

/** What differs from the usual house: entity states, by translation key. */
export interface HouseOptions {
  states?: Record<string, string>;
  dark?: boolean;
  model?: Model;

  /** Whether a LitterHopper is attached */
  hopper?: boolean;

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
  [
    'night_light',
    'light',
    'on',
    { brightness: 178, rgb_color: [255, 255, 255] },
  ],
  ['globe_light', 'select', 'auto', { options: ['auto', 'on', 'off'] }],
];

const HOPPER_ENTITIES: typeof ROBOT_ENTITIES = [
  ['hopper_status', 'sensor', 'enabled'],
  ['hopper_connected', 'binary_sensor', 'on'],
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
  hopper = false,
  at = new Date().toISOString(),
}: HouseOptions = {}): House => {
  const built: House = {
    devices: {
      [ROBOT]: {
        id: ROBOT,
        name: 'Laundry Robot',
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
  const reported = hopper
    ? [...ROBOT_ENTITIES, ...HOPPER_ENTITIES]
    : ROBOT_ENTITIES;
  for (const [key, , state, attributes] of reported) {
    const fallback = key === 'last_seen' ? at : state;
    add(entityOf(key), ROBOT, key, states[key] ?? fallback, attributes);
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
