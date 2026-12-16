import type { HassEntity } from '../src/hass/ws/types';
import { say } from './elements';
import {
  entityOf,
  type House,
  type HouseOptions,
  type HousePart,
  housePets,
  houseRobot,
  houseRobots,
  type Model,
  PETS,
  petSensors,
  ROBOT,
  type RobotOptions,
  sample,
} from './house';

/**
 * A Home Assistant that exists only on this page. `Home` is the household:
 * it hands the card a new `hass` on every change, as a dashboard does, and
 * answers its history requests from a day it keeps in memory. Each robot in
 * it is a `RobotSimulator` that carries out the services the card calls, so
 * "Start cycle" starts one.
 */

const DAY = 86_400_000;

/** How long each step of a simulated cycle lasts, in ms. */
const STEP = { request: 500, cat: 3500, wait: 3000, clean: 7000 };

// The slider uses example readings for the LR3's two warnings. On a real
// robot only the status code tells us how many cycles are left.
export const drawerStatus = (waste: number, model: HouseOptions['model']) => {
  if (waste >= 100) return 'dfs';
  if (model !== 'lr3' || waste < 80) return 'rdy';
  return waste >= 90 ? 'df2' : 'df1';
};

/** A number in 0..1 that is the same for the same seed on every visit. */
const steady = (seed: number): number => {
  const wave = Math.sin(seed * 12.9898) * 43_758.5453;
  return wave - Math.floor(wave);
};

const midnight = (daysAgo = 0): number => {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysAgo,
  ).getTime();
};

/**
 * The cycles a robot has behind it when the day's preview starts. The cats
 * use the first sample robot, which cleaned seven minutes after each visit.
 * Every other robot cleaned once in the afternoon, the second sample earlier
 * than the rest.
 */
const earlierCycles = (number: number, visits: number[]): number[] => {
  if (number === 1) {
    return visits
      .map((time) => time + 7 * 60_000)
      .filter((time) => time < Date.now())
      .sort((a, b) => a - b);
  }
  const start = midnight();
  return [start + (Date.now() - start) * (number === 2 ? 0.78 : 0.89)];
};

/** The household's robots, in order, and its theme. */
export type PreviewHouse = HouseOptions;

type Described = RobotOptions & { number: number };

/**
 * One robot of the household: the timers and steps of its cycle, the cycles
 * it finished and its readings. The states themselves are the household's.
 */
export class RobotSimulator {
  readonly robot: string;
  model: Model;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private sequence = 0;

  /** The cycles that finished today, in ms since the epoch. */
  readonly cycles: number[];

  constructor(
    private readonly home: Home,
    { number, model = sample(number).model }: Described,
    cycles: number[],
  ) {
    this.robot = sample(number).robot;
    this.model = model;
    this.cycles = cycles;
  }

  /** The robot's reading for a translation key. */
  read(key: string): string {
    return this.home.state(entityOf(key, this.robot))?.state ?? '';
  }

  /**
   * Changes the robot's readings, by translation key.
   * @param {Record<string, string>} readings - New states
   */
  set(readings: Record<string, string>): void {
    this.home.write(
      Object.fromEntries(
        Object.entries(readings).map(([key, state]) => [
          entityOf(key, this.robot),
          state,
        ]),
      ),
    );
  }

  /** Stops whatever the robot was in the middle of. */
  settle(): void {
    this.sequence++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  /** A cat steps in: detected, a wait, a clean cycle, ready. */
  visit(counted: () => void): void {
    this.settle();
    this.step('cd');
    this.after(STEP.cat, () => {
      counted();
      this.step('cst');
      this.after(STEP.wait, () => this.clean());
    });
  }

  private clean(): void {
    this.step('ccp');
    this.after(STEP.clean, () => {
      const before = Number(this.read('waste_drawer'));
      const step = drawerStatus(before, this.model);
      const waste =
        step === 'df2' ? 100 : step === 'df1' ? 95 : Math.min(100, before + 6);
      const cycles = String(Number(this.read('total_cycles')) + 1);
      this.cycles.push(Date.now());
      this.set({
        waste_drawer: String(waste),
        litter_level: String(
          Math.max(0, Number(this.read('litter_level')) - 1),
        ),
        total_cycles: cycles,
        scoops_saved_count: cycles,
      });
      this.step(drawerStatus(waste, this.model));
    });
  }

  private step(status: string): void {
    this.set({
      online: 'on',
      sleeping: 'off',
      status_code: status,
      last_seen: new Date().toISOString(),
    });
    this.home.stepped(this, status);
  }

  private after(wait: number, run: () => void): void {
    this.timers.push(setTimeout(run, wait));
  }

  /** Carries out a service the way the robot would. */
  serve(
    domain: string,
    service: string,
    { entity_id: id, ...data }: ServiceData,
    key: string | undefined,
  ): Promise<void> {
    const { home } = this;
    const sequence = this.sequence;
    const model = this.model;
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
        // The robot may have left the house or changed model meanwhile.
        if (home.device(this.robot) !== this) return;
        if (model !== this.model || !home.state(id)) return;
        // A new demo status or visit supersedes an action still in flight.
        if (
          sequence !== this.sequence &&
          (domain === 'vacuum' ||
            key === 'reset_waste_drawer' ||
            key === 'reset')
        )
          return;
        if (domain === 'vacuum') {
          this.settle();
          this.clean();
        } else if (key === 'reset_waste_drawer') {
          this.settle();
          this.set({
            waste_drawer: '0',
            ...(this.model === 'lr3' && { total_cycles: '0' }),
          });
          this.step('rdy');
        } else if (key === 'change_filter') {
          this.set({
            next_filter_replacement: new Date(
              Date.now() + 30 * DAY,
            ).toISOString(),
          });
          home.filterChanged(this);
        } else if (key === 'reset') {
          this.settle();
          this.step(
            drawerStatus(Number(this.read('waste_drawer')), this.model),
          );
        } else if (domain === 'select') {
          home.write({ [id]: String(data.option) });
        } else if (domain === 'time') {
          home.write({ [id]: String(data.time) });
        } else if (domain === 'switch' || service === 'turn_off') {
          home.write({ [id]: service === 'turn_on' ? 'on' : 'off' });
        } else if (domain === 'light') {
          const brightness =
            typeof data.brightness_pct === 'number'
              ? { brightness: Math.round(data.brightness_pct * 2.55) }
              : {};
          const color = data.rgb_color ? { rgb_color: data.rgb_color } : {};
          home.write({
            [id]: { state: 'on', attributes: { ...brightness, ...color } },
          });
        }
      }, STEP.request);
    });
  }
}

export class Home {
  private data: House;

  /** The robots in the house, by device. */
  private readonly robots = new Map<string, RobotSimulator>();

  /** Today's visits by pet, in ms since the epoch. */
  private readonly visits: Record<string, number[]> = {};

  /** Called with each new `hass`. */
  changed: (hass: object) => void = () => {};

  /** Called when a robot does something on its own, with the status it reached. */
  stepped: (robot: RobotSimulator, status: string) => void = () => {};
  filterChanged: (robot: RobotSimulator) => void = () => {};

  /**
   * The parts of `hass` that stay the same object from one change to the
   * next, as on a dashboard, until the language or the theme changes: the
   * card redraws everything when they are new, and only what a change
   * touches otherwise.
   */
  private frame?: { key: string; parts: object };

  /** The card keys the recorder reads it shares by the connection. */
  private readonly connection = {};

  constructor(options: PreviewHouse = {}) {
    const at = new Date().toISOString();
    const pets = housePets(at);
    // a day that already has something in it: each cat's visits spread over
    // the hours so far
    const start = midnight();
    const elapsed = Date.now() - start;
    PETS.forEach((name, pet) => {
      const count = Number(pets.states[petSensors(name).visits]!.state);
      this.visits[name] = Array.from({ length: count }, (_, visit) =>
        Math.round(
          start + elapsed * ((visit + 0.3 + pet * 0.35) / (count + 0.5)),
        ),
      );
    });
    this.data = this.build(options, pets, at);
  }

  /**
   * The house for a list of robots: the pets, then each robot's devices,
   * entities and states. A robot already in the house keeps its simulator,
   * and so its cycle in flight and its history, wherever it sits in the
   * list. A robot that left the list stops and leaves the house.
   */
  private build(options: PreviewHouse, pets: HousePart, at: string): House {
    const data: House = {
      devices: { ...pets.devices },
      entities: { ...pets.entities },
      states: { ...pets.states },
      dark: options.dark ?? false,
    };
    const listed = new Set<string>();
    for (const described of houseRobots(options)) {
      const { robot, model: usual } = sample(described.number);
      const model = described.model ?? usual;
      const part = houseRobot(described, at);
      let simulator = this.robots.get(robot);
      if (!simulator) {
        simulator = new RobotSimulator(
          this,
          described,
          earlierCycles(described.number, Object.values(this.visits).flat()),
        );
        this.robots.set(robot, simulator);
      } else {
        const changedModel = simulator.model !== model;
        if (changedModel) simulator.settle();
        simulator.model = model;
        this.keepReadings(part, robot, changedModel);
      }
      listed.add(robot);
      Object.assign(data.devices, part.devices);
      Object.assign(data.entities, part.entities);
      Object.assign(data.states, part.states);
    }
    for (const [id, removed] of this.robots) {
      if (listed.has(id)) continue;
      removed.settle();
      this.robots.delete(id);
    }
    return data;
  }

  /** Puts the readings a robot had into the part rebuilt for it. */
  private keepReadings(
    part: HousePart,
    robot: string,
    changedModel: boolean,
  ): void {
    for (const [id, next] of Object.entries(part.states)) {
      const state = this.data.states[id];
      if (!state) continue;
      // Keep a selection only if the new robot offers it. An LR3 has
      // fewer cycle delays and must always get its own list of choices.
      const choices = next.attributes['options'];
      if (changedModel && id === entityOf('total_cycles', robot)) continue;
      if (changedModel && Array.isArray(choices)) {
        if (choices.includes(state.state)) {
          part.states[id] = { ...state, attributes: next.attributes };
        }
      } else {
        part.states[id] = state;
      }
    }
  }

  /** The robot behind a device, if the house has it. */
  device(id: string): RobotSimulator | undefined {
    return this.robots.get(id);
  }

  /** The robot that reports an entity. */
  private owner(entity: string): RobotSimulator | undefined {
    const id = this.data.entities[entity]?.device_id;
    return id ? this.robots.get(id) : undefined;
  }

  /** An entity's state as the house stands. */
  state(id: string): HassEntity | undefined {
    return this.data.states[id];
  }

  /** The language the house is read in: the card's words follow it. */
  language = 'en';

  /** The `hass` object for the house as it stands. */
  hass(): object {
    return { ...this.data, ...this.parts() };
  }

  private parts(): object {
    const { language } = this;
    const key = `${language} ${this.data.dark}`;
    if (this.frame?.key !== key) {
      this.frame = {
        key,
        parts: {
          language,
          locale: { language, time_format: 'language' },
          config: {
            time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
          themes: { darkMode: this.data.dark },
          connection: this.connection,
          localize: () => '',
          formatEntityState: (entity: HassEntity, state?: string) =>
            say(entity, state, language),
          callService: (domain: string, service: string, data: ServiceData) =>
            this.owner(data.entity_id)?.serve(
              domain,
              service,
              data,
              this.data.entities[data.entity_id]?.translation_key,
            ) ?? Promise.resolve(),
          callWS: (message: Request) => this.answer(message),
        },
      };
    }
    return this.frame.parts;
  }

  /**
   * Rebuilds the house around a different list of robots or theme. The pets
   * and each robot that stays keep every reading as it is.
   * @param {PreviewHouse} options - Each robot's model and hopper, and the theme
   */
  rebuild(options: PreviewHouse): void {
    const pets = housePets();
    for (const id of Object.keys(pets.states))
      pets.states[id] = this.data.states[id]!;
    this.data = this.build(options, pets, new Date().toISOString());
    this.changed(this.hass());
  }

  /**
   * Changes readings, by entity id, and hands the card the new `hass`.
   * @param {Record<string, string | Partial<HassEntity>>} changes - New states, or states with attributes
   */
  write(changes: Record<string, string | Partial<HassEntity>>): void {
    const now = new Date().toISOString();
    const states = { ...this.data.states };
    let moved = false;
    for (const [id, change] of Object.entries(changes)) {
      const old = states[id];
      if (!old) continue;
      const next = typeof change === 'string' ? { state: change } : change;
      if (
        (next.state ?? old.state) === old.state &&
        next.attributes === undefined
      )
        continue;
      states[id] = {
        ...old,
        ...next,
        attributes: { ...old.attributes, ...next.attributes },
        last_changed: next.state === old.state ? old.last_changed : now,
        last_updated: now,
      };
      moved = true;
    }
    if (!moved) return;
    this.data = { ...this.data, states };
    this.changed(this.hass());
  }

  /** Stops whatever each robot was in the middle of. */
  settle(): void {
    for (const robot of this.robots.values()) robot.settle();
  }

  /** A cat steps into a robot, and the household counts the visit. */
  visit(id = ROBOT): void {
    const name = PETS[Math.floor(Math.random() * PETS.length)]!;
    this.device(id)?.visit(() => {
      const counter = petSensors(name).visits;
      this.visits[name]!.push(Date.now());
      this.write({
        [counter]: String(Number(this.data.states[counter]!.state) + 1),
      });
    });
  }

  /** Answers the recorder requests the card makes. */
  private answer(message: Request): Promise<unknown> {
    const answer: Record<string, object[]> = {};
    if (message.type === 'history/history_during_period') {
      const start = midnight() / 1000;
      for (const id of message.entity_ids ?? []) {
        const name = PETS.find((pet) => petSensors(pet).visits === id);
        answer[id] = name
          ? [
              { s: '0', lu: start },
              ...this.visits[name]!.map((time, count) => ({
                s: String(count + 1),
                lu: time / 1000,
              })),
            ]
          : [
              { s: 'rdy', lu: start },
              ...(this.owner(id)?.cycles ?? []).flatMap((time) => [
                { s: 'ccp', lu: time / 1000 - 150 },
                { s: 'rdy', lu: time / 1000 },
              ]),
            ];
      }
    } else if (message.type === 'recorder/statistics_during_period') {
      (message.statistic_ids ?? []).forEach((id, index) => {
        const weight = Number(this.data.states[id]?.state) || 9;
        const since = message.start_time
          ? Date.parse(message.start_time)
          : midnight(8);
        const until = message.end_time
          ? Date.parse(message.end_time)
          : midnight();
        const rows = [];
        for (let back = 80; back > 0; back--) {
          const start = midnight(back);
          if (start < since || start >= until) continue;
          const seed = Math.round(start / DAY) + index * 7;
          rows.push(
            message.types?.includes('mean')
              ? {
                  start,
                  mean:
                    weight +
                    Math.sin(seed / 3) * 0.1 +
                    (steady(seed) - 0.5) * 0.16,
                }
              : { start, change: 1 + Math.floor(steady(seed + 11) * 6) },
          );
        }
        answer[id] = rows;
      });
    }
    return new Promise((resolve) => setTimeout(() => resolve(answer), 150));
  }
}

interface ServiceData {
  entity_id: string;
  option?: string;
  time?: string;
  brightness_pct?: number;
  rgb_color?: number[];
}

interface Request {
  type: string;
  start_time?: string;
  end_time?: string;
  entity_ids?: string[];
  statistic_ids?: string[];
  types?: string[];
}
