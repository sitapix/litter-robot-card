/**
 * A stand-in household: two cats and a list of Litter-Robots, as plain data.
 * `housePets()` and `houseRobot()` are its parts and `house()` puts them
 * together. The demo page makes a live Home Assistant of it (`home.ts`); the
 * browser tests hand it to the built card as it is, so it has to survive
 * being sent as JSON.
 */

import { familyOf, MODELS as ROBOTS } from '../src/common/robot-model';
import type { HassEntities } from '../src/hass/ws/types';
import type { ModelKey } from '../src/types/config';

/** Bound work from numeric URL presets. Longer lists share explicit row IDs. */
export const MAX_PRESET_COUNT = 100;
export const ROBOT = 'robot-device';
const samples = [
  { room: 'Laundry', model: 'lr5', litter: '72', waste: '38' },
  { room: 'Hall', model: 'lr4', litter: '61', waste: '81' },
  { room: 'Office', model: 'lr5-pro', litter: '92', waste: '19' },
  { room: 'Basement', model: 'lr3', litter: '67', waste: '43' },
  { room: 'Guest', model: 'lre', litter: '86', waste: '27' },
] as const;

/** Numbers identify sample devices even after a move or a model change. */
export const sample = (number: number) => {
  const preset = samples[number - 1];
  const room = preset?.room;
  return {
    robot:
      number === 1
        ? ROBOT
        : room
          ? `${room.toLowerCase()}-device`
          : `robot_${number}-device`,
    name: room ? `${room} Robot` : `Robot ${number}`,
    model: preset?.model ?? 'lr5',
    litter: preset?.litter ?? String(60 + ((number * 13) % 40)),
    waste: preset?.waste ?? String(15 + ((number * 7) % 65)),
  };
};

export const ROBOT_NAME = sample(1).name;
export const HALL = sample(2).robot;
export const OFFICE = sample(3).robot;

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

/** Devices, their entities and those entities' states. */
export interface HousePart {
  devices: Record<string, object>;
  entities: Record<
    string,
    {
      device_id: string;
      entity_id: string;
      platform: string;
      translation_key: string | undefined;
    }
  >;
  states: HassEntities;
}

export interface House extends HousePart {
  dark: boolean;
}

/** What differs from a sample robot. */
export interface RobotOptions {
  /** The sample the robot is: its device, name and usual model and levels. */
  number?: number;
  model?: Model;

  /** True for a fitted hopper, false to omit its entities. By default
   * a capable robot reports an unknown status, as in Home Assistant's LR4 fixture. */
  hopper?: boolean;

  /** Include the optional sensors the demo uses for alerts and stats. */
  diagnostics?: boolean;

  /** Entity states, by translation key. */
  states?: Record<string, string>;
}

/**
 * What differs from the usual house: the pets and the Laundry robot. The
 * robot options at this level describe the first robot. `robots` describes
 * each robot of the house instead.
 */
export interface HouseOptions extends RobotOptions {
  /** Sample robots to include, starting with Laundry. Zero keeps only the
   * pets. The robots after the first report their diagnostics. */
  count?: number;

  /** Every robot of the house, in order. A robot without a number takes its
   * place in the list. Replaces `count` and the robot options beside it. */
  robots?: RobotOptions[];
  dark?: boolean;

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

/** The room in a robot's entity ids: the sample's, or the device's own name. */
const roomOf = (robot: string): string => {
  const index = samples.findIndex((_, at) => sample(at + 1).robot === robot);
  return (samples[index]?.room ?? robot.replace(/-device$/, '')).toLowerCase();
};

/** The entity the robot reports a reading through, by its translation key. */
export const entityOf = (key: string, robot = ROBOT): string => {
  const entry = [...ROBOT_ENTITIES, ...HOPPER_ENTITIES].find(
    ([name]) => name === key,
  );
  return `${entry?.[1] ?? 'sensor'}.${roomOf(robot)}_${key}`;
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

const now = () => new Date().toISOString();

/** An empty part, and the way to put an entity and its state in it. */
const part = (at: string) => {
  const built: HousePart = { devices: {}, entities: {}, states: {} };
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
  return { built, add };
};

/** The household's pets: a device, a weight and a visit count each. */
export const housePets = (at = now()): HousePart => {
  const { built, add } = part(at);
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

/** One robot: its device and the entities its model reports. */
export const houseRobot = (
  {
    number = 1,
    model = sample(number).model,
    hopper,
    diagnostics = false,
    states = {},
  }: RobotOptions = {},
  at = now(),
): HousePart => {
  const { robot, name, litter, waste } = sample(number);
  const { built, add } = part(at);
  const serial =
    MODELS[model].serial.slice(0, 4) + String(number).padStart(6, '0');
  built.devices[robot] = {
    id: robot,
    name,
    model: MODELS[model].model,
    serial_number: serial,
    identifiers: [['litterrobot', serial]],
  };
  const reported =
    hopper !== false && canFitHopper(model)
      ? [...ROBOT_ENTITIES, ...HOPPER_ENTITIES]
      : ROBOT_ENTITIES;
  const defaults: Record<string, string> = {
    litter_level: litter,
    waste_drawer: waste,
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
    add(entityOf(key, robot), robot, key, value, attrs);
  }
  // The LR3 also has a writable time with the timestamp sensor's key.
  if (model === 'lr3') {
    add(
      entityOf('sleep_mode_start_time', robot).replace(/^sensor/, 'time'),
      robot,
      'sleep_mode_start_time',
      '22:00:00',
    );
  }
  return built;
};

/** The robots a house's options describe, each with its number. */
export const houseRobots = ({
  robots,
  count = 1,
  number = 1,
  model,
  hopper,
  diagnostics,
  states,
}: HouseOptions = {}): (RobotOptions & { number: number })[] => {
  if (robots)
    return robots.map((robot, index) => ({ number: index + 1, ...robot }));
  if (!count) return [];
  const first = {
    number,
    ...(model && { model }),
    ...(hopper !== undefined && { hopper }),
    ...(diagnostics !== undefined && { diagnostics }),
    ...(states && { states }),
  };
  const rest = Array.from({ length: Math.max(0, count - 1) }, (_, index) => ({
    number: index + 2,
    diagnostics: true,
  }));
  return [first, ...rest.filter((robot) => robot.number !== number)];
};

/** The household: its pets, then each robot. */
export const house = (options: HouseOptions = {}): House => {
  const at = options.at ?? now();
  const built: House = {
    devices: {},
    entities: {},
    states: {},
    dark: options.dark ?? false,
  };
  for (const piece of [
    housePets(at),
    ...houseRobots(options).map((robot) => houseRobot(robot, at)),
  ]) {
    Object.assign(built.devices, piece.devices);
    Object.assign(built.entities, piece.entities);
    Object.assign(built.states, piece.states);
  }
  return built;
};
