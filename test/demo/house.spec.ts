import { describe, expect, it } from 'vitest';
import {
  entityOf,
  HALL,
  house,
  housePets,
  houseRobot,
  houseRobots,
  OFFICE,
  petSensors,
  ROBOT,
  sample,
} from '../../demo/house';

const at = '2026-06-01T12:00:00.000Z';
const PETS = ['pet-ada', 'pet-bo'];
const entitiesOf = (home: ReturnType<typeof house>, device: string) =>
  Object.values(home.entities).filter((entry) => entry.device_id === device);

describe('house()', () => {
  it.each([
    [0, false, [], 4],
    [1, false, [ROBOT], 27],
    [1, true, [ROBOT], 31],
    [2, false, [ROBOT, HALL], 47],
    [2, true, [ROBOT, HALL], 51],
    [3, false, [ROBOT, HALL, OFFICE], 74],
    [3, true, [ROBOT, HALL, OFFICE], 78],
  ] as const)(
    'holds the pets and %i sample robots (diagnostics %s)',
    (count, diagnostics, robots, entities) => {
      const home = house({ count, diagnostics, at });
      expect(Object.keys(home.devices)).toEqual([...PETS, ...robots]);
      expect(Object.keys(home.entities)).toHaveLength(entities);
      expect(Object.keys(home.states)).toEqual(Object.keys(home.entities));
      expect(home.dark).toBe(false);
    },
  );

  it('names each robot’s device and entities after its sample', () => {
    const home = house({ count: 3, at });
    expect(home.devices[ROBOT]).toEqual({
      id: 'robot-device',
      name: 'Laundry Robot',
      model: 'Litter-Robot 5',
      serial_number: 'LR5C000001',
      identifiers: [['litterrobot', 'LR5C000001']],
    });
    expect(home.devices[HALL]).toEqual({
      id: 'hall-device',
      name: 'Hall Robot',
      model: 'Litter-Robot 4',
      serial_number: 'LR4C000002',
      identifiers: [['litterrobot', 'LR4C000002']],
    });
    expect(home.devices[OFFICE]).toMatchObject({
      name: 'Office Robot',
      model: 'Litter-Robot 5 Pro',
      serial_number: 'LR5P000003',
    });
    expect(entitiesOf(home, ROBOT)).toHaveLength(23);
    expect(entitiesOf(home, HALL)).toHaveLength(20);
    expect(entitiesOf(home, OFFICE)).toHaveLength(27);
    const state = (id: string) => home.states[id]?.state;
    expect(state('sensor.laundry_status_code')).toBe('rdy');
    expect(state('sensor.laundry_litter_level')).toBe('72');
    expect(state('sensor.laundry_waste_drawer')).toBe('38');
    expect(state('sensor.hall_status_code')).toBe('rdy');
    expect(state('sensor.hall_litter_level')).toBe('61');
    expect(state('sensor.hall_waste_drawer')).toBe('81');
    expect(state('sensor.hall_hopper_status')).toBe('unknown');
    expect(state('sensor.office_litter_level')).toBe('92');
    expect(state('sensor.office_waste_drawer')).toBe('19');
    // only the robots after the first report their diagnostics by default
    expect(state('binary_sensor.laundry_online')).toBeUndefined();
    expect(state('binary_sensor.hall_power_status')).toBe('on');
    expect(state('binary_sensor.office_online')).toBe('on');
    expect(home.states['sensor.hall_last_seen']!.last_updated).toBe(at);
  });

  it('holds each pet once, however many robots there are', () => {
    for (const count of [0, 1, 3, 7]) {
      const home = house({ count, at });
      const pets = Object.keys(home.devices).filter((id) =>
        id.startsWith('pet-'),
      );
      expect(pets).toEqual(PETS);
      expect(
        Object.keys(home.states).filter((id) => id.endsWith('_visits_today')),
      ).toEqual(['sensor.ada_visits_today', 'sensor.bo_visits_today']);
    }
    const home = house({ at });
    expect(home.states[petSensors('Ada').visits]!.state).toBe('3');
    expect(home.states[petSensors('Bo').weight]!.state).toBe('10.4');
    expect(home.entities['sensor.ada_visits_today']).toEqual({
      entity_id: 'sensor.ada_visits_today',
      device_id: 'pet-ada',
      platform: 'litterrobot',
      translation_key: 'visits_today',
    });
  });

  it('gives the first robot the options beside count', () => {
    const home = house({
      count: 2,
      model: 'lr4',
      hopper: true,
      states: { status_code: 'ccp', sleeping: 'on' },
      dark: true,
      at,
    });
    expect(home.dark).toBe(true);
    expect(home.devices[ROBOT]).toMatchObject({ model: 'Litter-Robot 4' });
    expect(home.states[entityOf('status_code')]!.state).toBe('ccp');
    // an optional sensor appears once a state names it
    expect(home.states[entityOf('sleeping')]!.state).toBe('on');
    expect(home.states[entityOf('power_status')]).toBeUndefined();
    expect(home.states[entityOf('hopper_status')]!.state).toBe('enabled');
    expect(home.states[entityOf('status_code', HALL)]!.state).toBe('rdy');
    expect(home.devices[HALL]).toMatchObject({ model: 'Litter-Robot 4' });
  });

  it('describes a list of robots, each with its own options', () => {
    const home = house({
      robots: [
        {},
        { model: 'lr3', states: { status_code: 'ccp' } },
        { number: 6, hopper: true, model: 'lr4', diagnostics: true },
      ],
      at,
    });
    const robot6 = sample(6).robot;
    expect(Object.keys(home.devices)).toEqual([...PETS, ROBOT, HALL, robot6]);
    expect(home.states[entityOf('status_code')]!.state).toBe('rdy');
    expect(home.states[entityOf('status_code', HALL)]!.state).toBe('ccp');
    expect(home.devices[HALL]).toMatchObject({ model: 'Litter-Robot 3' });
    expect(home.states[entityOf('litter_level', HALL)]).toBeUndefined();
    expect(home.states[entityOf('total_cycles', HALL)]).toBeUndefined();
    expect(home.states[entityOf('hopper_status', robot6)]!.state).toBe(
      'enabled',
    );
    expect(home.states[entityOf('power_status', robot6)]!.state).toBe('on');
    expect(home.states[entityOf('hopper_status', ROBOT)]!.state).toBe(
      'unknown',
    );
  });

  it('builds the same house from a count as from the list it stands for', () => {
    expect(houseRobots()).toEqual([{ number: 1 }]);
    expect(houseRobots({ count: 0 })).toEqual([]);
    expect(houseRobots({ count: 3, model: 'lre' })).toEqual([
      { number: 1, model: 'lre' },
      { number: 2, diagnostics: true },
      { number: 3, diagnostics: true },
    ]);
    expect(house({ count: 3, at })).toEqual(
      house({ robots: [{}, { diagnostics: true }, { diagnostics: true }], at }),
    );
    expect(house({ count: 0, at })).toEqual(house({ robots: [], at }));
    expect(house({ at })).toEqual(house({ robots: [{}], at }));
  });

  it('is its pets and its robots put together', () => {
    const pets = housePets(at);
    const hall = houseRobot({ number: 2 }, at);
    expect(Object.keys(pets.devices)).toEqual(PETS);
    expect(Object.keys(hall.devices)).toEqual([HALL]);
    expect(
      Object.values(hall.entities).every((entry) => entry.device_id === HALL),
    ).toBe(true);
    const home = house({ robots: [{ number: 2 }], at });
    expect(home.entities).toEqual({ ...pets.entities, ...hall.entities });
    expect(home.states).toEqual({ ...pets.states, ...hall.states });
  });
});
