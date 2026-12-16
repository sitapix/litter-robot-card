import type { HassEntity } from '../src/hass/ws/types';
import { say } from './elements';
import {
  entityOf,
  type House,
  type HouseOptions,
  house,
  PETS,
  petSensors,
} from './house';

/**
 * A Home Assistant that exists only on this page. It hands the card a new
 * `hass` on every change, as a dashboard does, answers its history requests
 * from a day it keeps in memory, and carries out the services the card
 * calls, so "Start cycle" starts one.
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

export class Home {
  private data: House;
  private model: HouseOptions['model'];
  private timers: ReturnType<typeof setTimeout>[] = [];
  private sequence = 0;

  /** Today's visits by pet, and the cycles that finished, in ms since the epoch. */
  private readonly visits: Record<string, number[]> = {};
  private readonly cycles: number[] = [];

  /** Called with each new `hass`. */
  changed: (hass: object) => void = () => {};

  /** Called when the house does something on its own, with the status it reached. */
  stepped: (status: string) => void = () => {};
  filterChanged: () => void = () => {};

  /**
   * The parts of `hass` that stay the same object from one change to the
   * next, as on a dashboard, until the language or the theme changes: the
   * card redraws everything when they are new, and only what a change
   * touches otherwise.
   */
  private frame?: { key: string; parts: object };

  /** The card keys the recorder reads it shares by the connection. */
  private readonly connection = {};

  constructor(options: HouseOptions) {
    this.model = options.model;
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
            this.serve(domain, service, data),
          callWS: (message: Request) => this.answer(message),
        },
      };
    }
    return this.frame.parts;
  }

  /**
   * Rebuilds the house around a different robot or theme, keeping every
   * reading as it is.
   * @param {HouseOptions} options - The model, hopper and theme
   */
  rebuild(options: HouseOptions): void {
    const before = this.data.states;
    const changedModel = this.model !== options.model;
    this.model = options.model;
    this.data = house(options);
    for (const [id, state] of Object.entries(before)) {
      const next = this.data.states[id];
      if (!next) continue;
      // Keep a selection only if the new robot offers it. An LR3 has
      // fewer cycle delays and must always get its own list of choices.
      const choices = next.attributes['options'];
      if (changedModel && id === entityOf('total_cycles')) continue;
      if (changedModel && Array.isArray(choices)) {
        if (choices.includes(state.state)) {
          this.data.states[id] = { ...state, attributes: next.attributes };
        }
      } else {
        this.data.states[id] = state;
      }
    }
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
    this.sequence++;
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
    this.stepped(status);
  }

  private after(wait: number, run: () => void): void {
    this.timers.push(setTimeout(run, wait));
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
    const sequence = this.sequence;
    const model = this.model;
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
        if (model !== this.model || !this.data.states[id]) return;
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
          this.filterChanged();
        } else if (key === 'reset') {
          this.settle();
          this.step(
            drawerStatus(Number(this.read('waste_drawer')), this.model),
          );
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
