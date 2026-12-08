import type { PetReport } from '@/types/types';
import { startOfDay } from '@common/day';
import { recorderTimeZone } from '@common/frontend-hass';
import {
  isLitterRobotCleaning,
  isLitterRobotSettled,
} from '@common/litterrobot-status';
import { sharedRequest } from '@common/shared-request';
import type { HomeAssistant } from '@hass/types';

/** One recorded state of a sensor, in Home Assistant's compact history form. */
export interface HistoryState {
  /** State value */
  s: string;

  /** Last updated, in seconds since the epoch */
  lu: number;

  /** Last changed, in seconds since the epoch; omitted when equal to `lu` */
  lc?: number;
}

/** When a recorded state began, in milliseconds since the epoch. */
const changedAt = (state: HistoryState): number =>
  (state.lc ?? state.lu) * 1000;

/** History per entity id, as `history/history_during_period` returns it. */
export type HistoryResult = Record<string, HistoryState[]>;

/** One litter box visit. */
export interface Visit {
  /** When the visit was counted, in milliseconds since the epoch */
  time: number;

  /** The pet's position in the pet list */
  petIndex: number;
}

/**
 * Turns the history of each pet's `visits_today` counter into a list of
 * visits. The integration records no visit events, but the counter goes up
 * by one each time that pet is detected, so every increase is a visit at the
 * time of the change. A drop is the midnight reset, and counts only for what
 * the counter holds after it. Non-numeric states (unavailable, unknown) are
 * not visits.
 *
 * @param {HistoryResult} history - Recorded states per sensor, oldest first
 * @param {PetReport[]} pets - The household's pets
 * @param {number} since - Ignore changes before this time (ms since epoch)
 * @returns {Visit[]} Visits, most recent first
 */
export const visitsFromHistory = (
  history: HistoryResult,
  pets: PetReport[],
  since: number,
): Visit[] => {
  const visits: Visit[] = [];

  pets.forEach((pet, petIndex) => {
    const states = pet.visits ? history[pet.visits] : undefined;
    if (!states) return;

    // the last count seen; the first row is the state at the window's start
    let previous: number | undefined;
    for (const state of states) {
      const count = Number(state.s);
      if (state.s === '' || Number.isNaN(count)) continue;

      const time = changedAt(state);
      if (previous !== undefined && time >= since) {
        // A counter that jumps (two visits between reports) is that many
        // visits. One that falls was reset at midnight, and anything it
        // already holds was counted since: the reset and the first visit can
        // arrive in the same report.
        const from = count < previous ? 0 : previous;
        for (let n = from; n < count; n++) visits.push({ time, petIndex });
      }
      previous = count;
    }
  });

  return visits.sort((a, b) => b.time - a.time);
};

/**
 * The visit counter of every pet that has one.
 * @param {PetReport[]} pets - The household's pets
 * @returns {string[]} The counters' entity ids
 */
export const visitSensors = (pets: PetReport[]): string[] =>
  pets.flatMap((pet) => (pet.visits ? [pet.visits] : []));

/** One thing that happened at the litter box today. */
export type Activity =
  | (Visit & { kind: 'visit' })
  | {
      kind: 'cycle';

      /** When the cycle finished, in milliseconds since the epoch */
      time: number;
    };

/**
 * Finds the clean cycles that finished, from the history of the robot's
 * status code. A cycle is finished when the status goes straight from
 * cycling to a settled one; that moment is when the Whisker app logs
 * "Cycle completed". A cycle that is interrupted leaves cycling for a paused
 * status instead, so it is not counted until it resumes and finishes.
 * Interruptions themselves are not reported: they can come and go between
 * two reads of the robot, so a count of them would not match the app's.
 *
 * @param {HistoryState[]} states - Recorded status codes, oldest first
 * @param {number} since - Ignore changes before this time (ms since epoch)
 * @returns {number[]} When each cycle finished, in ms since the epoch
 */
export const cyclesFromHistory = (
  states: HistoryState[] | undefined,
  since: number,
): number[] => {
  const finished: number[] = [];
  let wasCleaning = false;
  for (const state of states ?? []) {
    const time = changedAt(state);
    if (wasCleaning && isLitterRobotSettled(state.s) && time >= since) {
      finished.push(time);
    }
    wasCleaning = isLitterRobotCleaning(state.s);
  }
  return finished;
};

/**
 * Reads today's activity (the server's midnight until now) from the recorder: each
 * pet's visits and, when the robot's status sensor is given, the clean
 * cycles that finished.
 *
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {PetReport[]} pets - The household's pets
 * @param {string | null} [status] - The robot's status code sensor
 * @returns {Promise<Activity[]>} Today's activity, most recent first
 */
export const fetchActivityToday = async (
  hass: HomeAssistant,
  pets: PetReport[],
  status?: string | null,
): Promise<Activity[]> => {
  const now = new Date();
  // the counters reset at the server's midnight, wherever the viewer is
  const since = startOfDay(now.getTime(), recorderTimeZone(hass));

  // Two cards ask at the same moment, and one read serves both. The pets are
  // the household's and the status is one robot's, so they are read apart:
  // two robots' cards then share the pets' read.
  const read = (ids: string[]): Promise<HistoryResult> =>
    ids.length
      ? sharedRequest(
          hass.connection,
          ['activity', since, ids].join('|'),
          0,
          () =>
            hass.callWS<HistoryResult>({
              type: 'history/history_during_period',
              start_time: new Date(since).toISOString(),
              end_time: now.toISOString(),
              entity_ids: ids,
              minimal_response: true,
              no_attributes: true,
              significant_changes_only: false,
            }),
        )
      : Promise.resolve({});
  const [counters, statuses] = await Promise.all([
    read(visitSensors(pets)),
    read(status ? [status] : []),
  ]);

  const visits = visitsFromHistory(counters, pets, since).map(
    (visit): Activity => ({ ...visit, kind: 'visit' }),
  );
  const cycles = cyclesFromHistory(
    status ? statuses[status] : undefined,
    since,
  ).map((time): Activity => ({ kind: 'cycle', time }));
  return [...visits, ...cycles].sort((a, b) => b.time - a.time);
};
