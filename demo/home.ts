import { say } from './elements';
import {
  entityOf,
  house,
  PETS,
  petSensors,
  type EntityState,
  type House,
  type HouseOptions,
} from './house';

/**
 * A Home Assistant that exists only on this page. It hands the card a new
 * `hass` on every change, as a dashboard does, tells the card's entity
 * subscriptions about each change, answers its history requests from a day
 * it keeps in memory, and carries out the services the card calls, so
 * "Start cycle" starts one.
 */

const DAY = 86_400_000;

/** How long each step of a simulated cycle lasts, in ms. */
const STEP = { request: 500, cat: 3500, wait: 3000, clean: 7000 };

type Listener = (event: { a: Record<string, object> }) => void;

interface Subscription {
  ids: string[];
  listener: Listener;
}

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

const compressed = ({ state, attributes, last_changed }: EntityState) => ({
  s: state,
  a: attributes,
  lc: Date.parse(last_changed) / 1000,
  lu: Date.now() / 1000,
});

export class Home {
  private data: House;
  private readonly subscriptions = new Set<Subscription>();
  private timers: ReturnType<typeof setTimeout>[] = [];

  /** Today's visits by pet, and the cycles that finished, in ms since the epoch. */
  private readonly visits: Record<string, number[]> = {};
  private readonly cycles: number[] = [];

  /** Called with each new `hass`. */
  changed: (hass: object) => void = () => {};

  /** Called when the house does something on its own, with the status it reached. */
  stepped: (status: string) => void = () => {};

  private readonly connection = {
    subscribeMessage: (
      listener: Listener,
      message: { entity_ids?: string[] },
    ) => {
      const subscription = { ids: message.entity_ids ?? [], listener };
      this.subscriptions.add(subscription);
      queueMicrotask(() => {
        if (this.subscriptions.has(subscription))
          this.tell(subscription, subscription.ids);
      });
      return Promise.resolve(() => this.subscriptions.delete(subscription));
    },
  };

  constructor(options: HouseOptions) {
    this.data = house(options);
    // a day that already has something in it: each cat's visits spread over
    // the hours so far, and a cycle seven minutes after each
    const start = midnight();
    const elapsed = Date.now() - start;
    PETS.forEach((name, pet) => {
      const count = Number(this.data.states[petSensors(name).visits]!.state);
      this.visits[name] = Array.from({ length: count }, (_, visit) =>
        Math.round(
          start + elapsed * ((visit + 0.3 + pet * 0.35) / (count + 0.5)),
        ),
      );
    });
    for (const time of Object.values(this.visits).flat()) {
      if (time + 7 * 60_000 < Date.now()) this.cycles.push(time + 7 * 60_000);
    }
    this.cycles.sort((a, b) => a - b);
  }

  /** The language the house is read in: the card's words follow it. */
  language = 'en';

  /** The robot's reading for a translation key. */
  read(key: string): string {
    return this.data.states[entityOf(key)]?.state ?? '';
  }

  /** The `hass` object for the house as it stands. */
  hass(): object {
    return {
      ...this.data,
      language: this.language,
      locale: { language: this.language, time_format: 'language' },
      config: {
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        unit_system: {},
      },
      themes: { darkMode: this.data.dark },
      connection: this.connection,
      localize: () => '',
      formatEntityState: say,
      callService: (domain: string, service: string, data: ServiceData) =>
        this.serve(domain, service, data),
      callWS: (message: Request) => this.answer(message),
    };
  }

  /**
   * Rebuilds the house around a different robot or theme, keeping every
   * reading as it is.
   * @param {HouseOptions} options - The model, hopper and theme
   */
  rebuild(options: HouseOptions): void {
    const before = this.data.states;
    this.data = house(options);
    for (const [id, state] of Object.entries(before)) {
      if (this.data.states[id]) this.data.states[id] = state;
    }
    this.changed(this.hass());
  }

  /**
   * Changes readings, by entity id, and tells everyone.
   * @param {Record<string, string | Partial<EntityState>>} changes - New states, or states with attributes
   */
  write(changes: Record<string, string | Partial<EntityState>>): void {
    const now = new Date().toISOString();
    const states = { ...this.data.states };
    const changed: string[] = [];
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
      changed.push(id);
    }
    if (!changed.length) return;
    this.data = { ...this.data, states };
    for (const subscription of this.subscriptions)
      this.tell(subscription, changed);
    this.changed(this.hass());
  }

  /**
   * Changes the robot's readings, by translation key.
   * @param {Record<string, string>} readings - New states
   */
  set(readings: Record<string, string>): void {
    this.write(
      Object.fromEntries(
        Object.entries(readings).map(([key, state]) => [entityOf(key), state]),
      ),
    );
  }

  /** Stops whatever the house was in the middle of. */
  settle(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  /** A cat steps in: detected, a wait, a clean cycle, ready. */
  visit(): void {
    this.settle();
    const name = PETS[Math.floor(Math.random() * PETS.length)]!;
    this.step('cd');
    this.after(STEP.cat, () => {
      const counter = petSensors(name).visits;
      this.visits[name]!.push(Date.now());
      this.write({
        [counter]: String(Number(this.data.states[counter]!.state) + 1),
      });
      this.step('cst');
      this.after(STEP.wait, () => this.clean());
    });
  }

  private clean(): void {
    this.step('ccp');
    this.after(STEP.clean, () => {
      const waste = Math.min(100, Number(this.read('waste_drawer')) + 6);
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
      this.step(waste >= 100 ? 'dfs' : 'rdy');
    });
  }

  private step(status: string): void {
    this.set({ status_code: status, last_seen: new Date().toISOString() });
    this.stepped(status);
  }

  private after(wait: number, run: () => void): void {
    this.timers.push(setTimeout(run, wait));
  }

  private tell({ ids, listener }: Subscription, changed: string[]): void {
    const added: Record<string, object> = {};
    for (const id of changed) {
      const state = this.data.states[id];
      if (state && ids.includes(id)) added[id] = compressed(state);
    }
    if (Object.keys(added).length) listener({ a: added });
  }

  /** Carries out a service the way the robot would. */
  private serve(
    domain: string,
    service: string,
    { entity_id: id, ...data }: ServiceData,
  ): Promise<void> {
    const key = (
      this.data.entities[id] as { translation_key?: string } | undefined
    )?.translation_key;
    const old = this.data.states[id];
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
        if (!old) return;
        if (domain === 'vacuum') {
          this.settle();
          this.clean();
        } else if (key === 'reset_waste_drawer') {
          this.settle();
          this.set({ waste_drawer: '0' });
          this.step('rdy');
        } else if (key === 'reset') {
          this.settle();
          this.step('rdy');
        } else if (domain === 'select') {
          this.write({ [id]: String(data.option) });
        } else if (domain === 'time') {
          this.write({ [id]: String(data.time) });
        } else if (domain === 'switch' || service === 'turn_off') {
          this.write({ [id]: service === 'turn_on' ? 'on' : 'off' });
        } else if (domain === 'light') {
          const brightness =
            typeof data.brightness_pct === 'number'
              ? { brightness: Math.round(data.brightness_pct * 2.55) }
              : {};
          const color = data.rgb_color ? { rgb_color: data.rgb_color } : {};
          this.write({
            [id]: { state: 'on', attributes: { ...brightness, ...color } },
          });
        }
      }, STEP.request);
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
              ...this.cycles.flatMap((time) => [
                { s: 'ccp', lu: time / 1000 - 150 },
                { s: 'rdy', lu: time / 1000 },
              ]),
            ];
      }
    } else if (message.type === 'recorder/statistics_during_period') {
      (message.statistic_ids ?? []).forEach((id, index) => {
        const weight = Number(this.data.states[id]?.state) || 9;
        answer[id] = Array.from({ length: 8 }, (_, back) => {
          const start = midnight(8 - back);
          const seed = start / DAY + index * 7;
          return message.types?.includes('mean')
            ? { start, mean: weight - 0.25 + steady(seed) * 0.5 }
            : { start, change: 2 + Math.floor(steady(seed) * 4) };
        });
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
  entity_ids?: string[];
  statistic_ids?: string[];
  types?: string[];
}
