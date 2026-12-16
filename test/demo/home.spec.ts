import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Home } from '../../demo/home';
import {
  entityOf,
  HALL,
  type House,
  house,
  OFFICE,
  petSensors,
  ROBOT,
  sample,
} from '../../demo/house';

type Rows = Record<string, { s?: string; lu?: number; mean?: number }[]>;
type Hass = House & {
  callService(domain: string, service: string, data: object): Promise<void>;
  callWS(message: object): Promise<Rows>;
};

const hassOf = (home: Home) => home.hass() as Hass;
const reading = (home: Home, key: string, robot = ROBOT) =>
  hassOf(home).states[entityOf(key, robot)]?.state;
const startCycle = (home: Home, robot: string) =>
  hassOf(home).callService('vacuum', 'start', {
    entity_id: entityOf('litter_box', robot),
  });
const history = async (home: Home, ids: string[]) => {
  const asked = hassOf(home).callWS({
    type: 'history/history_during_period',
    entity_ids: ids,
  });
  await vi.advanceTimersByTimeAsync(200);
  return asked;
};
const two = { count: 2, diagnostics: true };

describe('Home', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 15, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('holds every robot’s devices, entities and states in one hass', () => {
    const home = new Home({ count: 3 });
    const hass = hassOf(home);
    const plain = house({ count: 3 });
    expect(Object.keys(hass.devices)).toEqual(Object.keys(plain.devices));
    expect(Object.keys(hass.entities)).toEqual(Object.keys(plain.entities));
    expect(Object.keys(hass.states)).toEqual(Object.keys(plain.states));
    for (const robot of [ROBOT, HALL, OFFICE])
      expect(reading(home, 'status_code', robot)).toBe('rdy');
    expect(hass.states[petSensors('Ada').visits]!.state).toBe('3');
    expect(home.device(ROBOT)!.robot).toBe(ROBOT);
    expect(home.device(OFFICE)!.read('litter_level')).toBe('92');
    expect(home.device('pet-ada')).toBeUndefined();
  });

  it('holds only the pets when no robot is listed', () => {
    const home = new Home({ robots: [] });
    expect(Object.keys(hassOf(home).devices)).toEqual(['pet-ada', 'pet-bo']);
    expect(home.device(ROBOT)).toBeUndefined();
    home.visit();
    vi.advanceTimersByTime(20_000);
    expect(hassOf(home).states[petSensors('Ada').visits]!.state).toBe('3');
  });

  it('runs two robots’ cycles independently', async () => {
    const home = new Home(two);
    const stepped = vi.fn();
    home.stepped = (robot, status) => stepped(robot.robot, status);
    void startCycle(home, HALL);
    await vi.advanceTimersByTimeAsync(500);
    expect(reading(home, 'status_code', HALL)).toBe('ccp');
    expect(reading(home, 'status_code')).toBe('rdy');

    home.visit();
    expect(reading(home, 'status_code')).toBe('cd');
    expect(reading(home, 'status_code', HALL)).toBe('ccp');
    await vi.advanceTimersByTimeAsync(3500);
    expect(reading(home, 'status_code')).toBe('cst');
    const visits = ['Ada', 'Bo'].map((name) =>
      Number(hassOf(home).states[petSensors(name).visits]!.state),
    );
    expect(visits[0]! + visits[1]!).toBe(8);

    // the Hall robot finishes while the Laundry robot is still waiting
    await vi.advanceTimersByTimeAsync(3500);
    expect(reading(home, 'status_code', HALL)).toBe('rdy');
    expect(reading(home, 'waste_drawer', HALL)).toBe('87');
    expect(reading(home, 'litter_level', HALL)).toBe('60');
    expect(reading(home, 'total_cycles', HALL)).toBe('1285');
    expect(reading(home, 'status_code')).toBe('ccp');
    expect(reading(home, 'waste_drawer')).toBe('38');
    expect(reading(home, 'total_cycles')).toBe('1284');

    await vi.advanceTimersByTimeAsync(7000);
    expect(reading(home, 'status_code')).toBe('rdy');
    expect(reading(home, 'waste_drawer')).toBe('44');
    expect(reading(home, 'total_cycles')).toBe('1285');
    expect(reading(home, 'total_cycles', HALL)).toBe('1285');
    expect(stepped.mock.calls).toEqual([
      [HALL, 'ccp'],
      [ROBOT, 'cd'],
      [ROBOT, 'cst'],
      [ROBOT, 'ccp'],
      [HALL, 'rdy'],
      [ROBOT, 'rdy'],
    ]);
  });

  it('changes one robot’s status without touching the other', () => {
    const home = new Home(two);
    const changed = vi.fn();
    home.changed = changed;
    const before = hassOf(home);
    home.device(HALL)!.set({ status_code: 'dfs', waste_drawer: '100' });
    const after = hassOf(home);
    expect(changed).toHaveBeenCalledOnce();
    expect(reading(home, 'status_code', HALL)).toBe('dfs');
    expect(home.device(HALL)!.read('waste_drawer')).toBe('100');
    for (const [id, entry] of Object.entries(after.entities)) {
      if (entry.device_id !== HALL)
        expect(after.states[id]).toBe(before.states[id]);
    }
    expect(after.devices).toBe(before.devices);
    expect(after.entities).toBe(before.entities);
    // settling one robot leaves the other's cycle running
    void startCycle(home, ROBOT);
    vi.advanceTimersByTime(500);
    home.device(HALL)!.settle();
    vi.advanceTimersByTime(7000);
    expect(reading(home, 'status_code')).toBe('rdy');
    expect(reading(home, 'waste_drawer')).toBe('44');
  });

  it('keeps a cycle in flight, its controls and its history when the robots are reordered', async () => {
    const robots = [
      { number: 1, diagnostics: true },
      { number: 2, diagnostics: true },
    ];
    const home = new Home({ robots });
    const hall = home.device(HALL)!;
    void hassOf(home).callService('select', 'select_option', {
      entity_id: entityOf('cycle_delay', HALL),
      option: '15',
    });
    void startCycle(home, HALL);
    await vi.advanceTimersByTimeAsync(600);
    expect(reading(home, 'status_code', HALL)).toBe('ccp');

    home.rebuild({ robots: [...robots].reverse(), dark: true });
    expect(Object.keys(hassOf(home).devices).slice(2)).toEqual([HALL, ROBOT]);
    expect(hassOf(home).dark).toBe(true);
    expect(home.device(HALL)).toBe(hall);
    expect(reading(home, 'status_code', HALL)).toBe('ccp');
    expect(reading(home, 'cycle_delay', HALL)).toBe('15');

    await vi.advanceTimersByTimeAsync(7000);
    expect(reading(home, 'status_code', HALL)).toBe('rdy');
    expect(reading(home, 'total_cycles', HALL)).toBe('1285');
    const status = entityOf('status_code', HALL);
    expect((await history(home, [status]))[status]).toHaveLength(5);
  });

  it('rebuilds only the robot whose model or hopper changed', async () => {
    const home = new Home({
      robots: [
        { number: 1, diagnostics: true },
        { number: 2, diagnostics: true, hopper: false },
      ],
    });
    home.device(HALL)!.set({ cycle_delay: '25', waste_drawer: '50' });
    void startCycle(home, HALL);
    void startCycle(home, ROBOT);
    await vi.advanceTimersByTimeAsync(500);
    const before = hassOf(home);
    expect(before.states[entityOf('hopper_status', HALL)]).toBeUndefined();

    home.rebuild({
      robots: [
        { number: 1, diagnostics: true },
        { number: 2, diagnostics: true, hopper: true },
      ],
    });
    expect(reading(home, 'hopper_status', HALL)).toBe('enabled');
    expect(reading(home, 'cycle_delay', HALL)).toBe('25');

    home.rebuild({
      robots: [
        { number: 1, diagnostics: true },
        { number: 2, diagnostics: true, model: 'lr3' },
      ],
    });
    const after = hassOf(home);
    expect(after.devices[HALL]).toMatchObject({ model: 'Litter-Robot 3' });
    // the LR3 offers no 25-minute delay and counts its own cycles
    expect(reading(home, 'cycle_delay', HALL)).toBe('7');
    expect(reading(home, 'total_cycles', HALL)).toBe('11');
    expect(reading(home, 'waste_drawer', HALL)).toBe('50');
    expect(reading(home, 'litter_level', HALL)).toBeUndefined();
    for (const [id, entry] of Object.entries(before.entities)) {
      if (entry.device_id !== HALL)
        expect(after.states[id]).toBe(before.states[id]);
    }
    // the rebuilt robot stopped its cycle; the other one finishes
    await vi.advanceTimersByTimeAsync(7000);
    expect(reading(home, 'status_code', HALL)).toBe('ccp');
    expect(reading(home, 'total_cycles', HALL)).toBe('11');
    expect(reading(home, 'status_code')).toBe('rdy');
    expect(reading(home, 'total_cycles')).toBe('1285');
  });

  it('settles and drops a robot that leaves, with its devices', async () => {
    const home = new Home({ count: 3, diagnostics: true });
    const stepped = vi.fn();
    home.stepped = stepped;
    home.visit(HALL);
    await vi.advanceTimersByTimeAsync(3500);
    const pressed = startCycle(home, OFFICE);
    stepped.mockClear();

    home.rebuild({ robots: [{ number: 1, diagnostics: true }] });
    const hass = hassOf(home);
    expect(Object.keys(hass.devices)).toEqual(['pet-ada', 'pet-bo', ROBOT]);
    expect(
      Object.keys(hass.states).filter((id) => /hall|office/.test(id)),
    ).toEqual([]);
    expect(Object.keys(hass.entities)).toEqual(Object.keys(hass.states));
    expect(home.device(HALL)).toBeUndefined();
    expect(home.device(OFFICE)).toBeUndefined();
    // the visit already counted stays with the pets
    const visits = ['Ada', 'Bo'].map((name) =>
      Number(hass.states[petSensors(name).visits]!.state),
    );
    expect(visits[0]! + visits[1]!).toBe(8);

    await vi.advanceTimersByTimeAsync(20_000);
    await pressed;
    expect(stepped).not.toHaveBeenCalled();

    // a robot that comes back starts afresh
    home.rebuild({ count: 2, diagnostics: true });
    expect(reading(home, 'status_code', HALL)).toBe('rdy');
    const status = entityOf('status_code', HALL);
    expect((await history(home, [status]))[status]).toHaveLength(3);
  });

  it('answers the recorder for the pets and for each robot’s status', async () => {
    const home = new Home({
      robots: [{ number: 3 }, { number: 1 }, { number: 2 }, { number: 6 }],
    });
    const robot6 = sample(6).robot;
    const status = (robot: string) => entityOf('status_code', robot);
    const ada = petSensors('Ada').visits;
    const bo = petSensors('Bo').visits;
    const answer = await history(home, [
      ada,
      bo,
      ...[ROBOT, HALL, OFFICE, robot6].map(status),
    ]);
    const midnight = new Date(2026, 5, 1).getTime();
    const elapsed = 15 * 3_600_000;
    expect(answer[ada]!.map((row) => row.s)).toEqual(['0', '1', '2', '3']);
    expect(answer[bo]!.map((row) => row.s)).toEqual(['0', '1', '2', '3', '4']);
    // the Laundry robot cleaned after each of the seven visits
    expect(answer[status(ROBOT)]).toHaveLength(15);
    expect(answer[status(ROBOT)]![2]!.lu).toBe(answer[ada]![1]!.lu! + 7 * 60);
    // every other robot cleaned once, the Hall robot earlier than the rest
    const once = (share: number) => [
      { s: 'rdy', lu: midnight / 1000 },
      { s: 'ccp', lu: (midnight + elapsed * share) / 1000 - 150 },
      { s: 'rdy', lu: (midnight + elapsed * share) / 1000 },
    ];
    expect(answer[status(HALL)]).toEqual(once(0.78));
    expect(answer[status(OFFICE)]).toEqual(once(0.89));
    expect(answer[status(robot6)]).toEqual(once(0.89));

    // a visit to the Hall robot counts for the pets and adds a Hall cycle
    home.visit(HALL);
    await vi.advanceTimersByTimeAsync(14_000);
    const later = await history(home, [ada, bo, status(HALL), status(ROBOT)]);
    expect(later[ada]!.length + later[bo]!.length).toBe(10);
    expect(later[status(HALL)]).toHaveLength(5);
    expect(later[status(ROBOT)]).toHaveLength(15);

    const weight = petSensors('Ada').weight;
    const asked = hassOf(home).callWS({
      type: 'recorder/statistics_during_period',
      statistic_ids: [weight],
      types: ['mean'],
    });
    await vi.advanceTimersByTimeAsync(200);
    const week = (await asked)[weight]!;
    expect(week).toHaveLength(8);
    expect(week[0]!.mean).toBeCloseTo(9.4, 0);
  });
});
