import type { PetReport } from '@/types/types';
import type { HistoryLength } from '@common/day';
import { calendarDay, startOfDay } from '@common/day';
import { stateIn } from '@common/duty-entities';
import { recorderTimeZone } from '@common/frontend-hass';
import {
  isLitterRobotCleaning,
  isLitterRobotSettled,
} from '@common/litterrobot-status';
import { type PetTrend, readPetTrend } from '@delegates/utils/pet-trend';
import {
  type Activity,
  readActivity,
  visitSensors,
} from '@delegates/utils/visit-log';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';

/**
 * What one view reads from Home Assistant's recorder, and when that read goes
 * stale. A read is named by its question: cards asking the same question on
 * one connection share a read, and a different question is a new read.
 */
export interface RecorderView<Asked, Question, Value> {
  /** Keeps this view's reads apart from every other view's */
  name: string;

  /**
   * Everything the read depends on. The read is named by this alone, so
   * whatever it leaves out can never make a new read.
   * @param {HomeAssistant} hass - The Home Assistant instance
   * @param {Asked} asked - What the element showing the view asks for
   * @returns {Question | undefined} The question, or undefined when there is nothing to read
   */
  question(hass: HomeAssistant, asked: Asked): Question | undefined;

  /** How long a finished read is handed to anyone asking the same, in ms */
  keepMs: number;

  /**
   * Makes the read, from the question alone.
   * @param {HomeAssistant} hass - The Home Assistant instance to read through
   * @param {Question} question - What to read
   * @returns {Promise<Value>} What the view shows
   */
  read(hass: HomeAssistant, question: Question): Promise<Value>;

  /**
   * The sensors whose states the question reads, or that bring news.
   * @param {Asked} asked - What the element showing the view asks for
   * @returns {readonly (string | null | undefined)[]} Their entity ids
   */
  sensors(asked: Asked): readonly (string | null | undefined)[];

  /**
   * How the view hears from its sensors that the recorder holds more for the
   * same question. A view that does hears nothing while it is off the page,
   * so it reads afresh when it comes back.
   */
  news?: RecorderNews<Asked>;
}

/** How a view hears from its sensors that the recorder holds new rows. */
interface RecorderNews<Asked> {
  /**
   * Whether the sensors changed in a way that means new rows.
   * @param {HomeAssistant} before - The `hass` the view last looked at
   * @param {HomeAssistant} after - The `hass` now
   * @param {Asked} asked - What the element showing the view asks for
   * @returns {boolean} True when there is news
   */
  heard(before: HomeAssistant, after: HomeAssistant, asked: Asked): boolean;

  /** How long the sensors must stay still before the read, in ms */
  settleMs: number;

  /**
   * How long after that to read once more, in ms. The recorder writes a
   * change a few seconds after it happens, so the first read can miss the
   * very row that prompted it.
   */
  confirmMs: number;
}

/** What the visit log asks for. */
export interface ActivityAsked {
  /** The pets it lists, in order */
  pets: readonly PetReport[];

  /** Each robot's status code sensor; finished cycles are read from it */
  statuses?: readonly string[];
}

/** What today's activity depends on. */
interface ActivityQuestion {
  /** The server's midnight: the counters reset at it, wherever the viewer is */
  since: number;

  /** Each listed pet's visit counter: a visit names its pet by its place */
  pets: Pick<PetReport, 'visits'>[];

  /** Each robot's status code sensor */
  statuses: readonly string[];
}

/**
 * Today at the litter box: each pet's visits since the server's midnight,
 * and the clean cycles the robot finished. A visit or a finished cycle is
 * news, read once the sensors are still and again once the recorder has
 * written it.
 */
export const ACTIVITY_TODAY: RecorderView<
  ActivityAsked,
  ActivityQuestion,
  Activity[]
> = {
  name: 'activity',
  question: (hass, { pets, statuses = [] }) =>
    statuses.length || visitSensors(pets).length
      ? {
          since: startOfDay(Date.now(), recorderTimeZone(hass)),
          pets: pets.map(({ visits }) =>
            visits === undefined ? {} : { visits },
          ),
          statuses,
        }
      : undefined,
  // shared only while on its way: the next visit wants a read of its own
  keepMs: 0,
  read: (hass, { since, pets, statuses }) =>
    readActivity(hass, pets, statuses, since),
  sensors: ({ pets, statuses = [] }) => [...visitSensors(pets), ...statuses],
  news: {
    heard: (before, after, { pets, statuses = [] }) =>
      // a counter moving is a visit, or the midnight reset
      visitSensors(pets).some(
        (id) => stateIn(before.states, id) !== stateIn(after.states, id),
      ) ||
      // a robot that cleaned and has settled finished a cycle; settling from
      // anything else (a pause, coming back online) adds no row
      statuses.some(
        (status) =>
          isLitterRobotCleaning(stateIn(before.states, status)) &&
          isLitterRobotSettled(stateIn(after.states, status)),
      ),
    settleMs: 150,
    // longer than the recorder takes to write a change (5 s by default)
    confirmMs: 8000,
  },
};

/** Follow the same counters as the log, but ask for history only once
 * a pet has a visit to show. An identical log question shares the read. */
export const LAST_VISITS: RecorderView<
  Pick<ActivityAsked, 'pets'>,
  ActivityQuestion,
  Activity[]
> = {
  ...ACTIVITY_TODAY,
  question: (hass, { pets }) =>
    pets.some(({ visits }) => Number(stateIn(hass.states, visits)) > 0)
      ? ACTIVITY_TODAY.question(hass, { pets })
      : undefined,
};

/** What a trend asks for. */
export interface WeekAsked {
  /** The sensors it plots */
  entities: string[];

  /** What they measure */
  metric: PetMetric;

  /** Omitted by the standalone seven-day trends. */
  length?: HistoryLength;
  before?: number;
}

/** What the week depends on. */
interface WeekQuestion {
  entities: string[];
  metric: PetMetric;

  /** Exclusive end and size of this page, both part of the shared cache key. */
  before: number;
  length: HistoryLength;

  /** The server's time zone, which sorts the recorder's days onto the week's */
  zone: string | undefined;

  /**
   * Each sensor's unit. Statistics come in the unit a sensor has now, so a
   * new unit is a new week.
   */
  units: (string | undefined)[];
}

/**
 * The pets' completed days. A page is kept a while
 * for every card that shows it: it only changes if the recorder had yet to
 * compile yesterday when it was read.
 */
export const PET_WEEK: RecorderView<WeekAsked, WeekQuestion, PetTrend> = {
  name: 'week',
  question: (hass, { entities, metric, length = 7, before }) => {
    if (!entities.length) return undefined;
    const zone = recorderTimeZone(hass);
    return {
      entities,
      metric,
      before: before ?? calendarDay(Date.now(), zone),
      length,
      zone,
      units: entities.map(
        (id) => hass.states?.[id]?.attributes.unit_of_measurement,
      ),
    };
  },
  keepMs: 300_000,
  read: (hass, { entities, metric, before, zone, length }) =>
    readPetTrend(hass, entities, metric, before, zone, length),
  sensors: ({ entities }) => entities,
};
