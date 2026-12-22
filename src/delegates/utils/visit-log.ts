import type { PetReport } from '@/types/types';
import { stateIn } from '@common/duty-entities';
import {
  isLitterRobotCleaning,
  isLitterRobotReachable,
  isLitterRobotResuming,
  isLitterRobotSettled,
} from '@common/litterrobot-status';
import { isUnavailableState } from '@hass/data/entity/entity';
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
 * time of the change. Non-numeric states (unavailable, unknown) are not visits.
 *
 * The first change after midnight can be a drop: the reset, which counts only
 * for what the counter holds after it. The integration counts the day afresh
 * from Whisker on every read, so a later drop is a correction. A visit moved
 * to another pet or deleted takes the latest one off the list. A drop to
 * nothing can be an empty answer, so the visits get their own times back if
 * the count returns.
 *
 * @param {HistoryResult} history - Recorded states per sensor, oldest first
 * @param {readonly Pick<PetReport, 'visits'>[]} pets - The listed pets' visit counters, in list order
 * @param {number} since - Ignore changes before this time (ms since epoch)
 * @returns {Visit[]} Visits, most recent first
 */
export const visitsFromHistory = (
  history: HistoryResult,
  pets: readonly Pick<PetReport, 'visits'>[],
  since: number,
): Visit[] => {
  const visits: Visit[] = [];

  pets.forEach((pet, petIndex) => {
    const states = pet.visits ? history[pet.visits] : undefined;
    if (!states) return;

    // the last count seen; the first row is the state at the window's start
    let previous: number | undefined;
    // the counter has moved since midnight, so it holds today's count
    let today = false;
    let times: number[] = [];
    let held: number[] = [];
    for (const state of states) {
      const count = Number(state.s);
      if (state.s === '' || Number.isNaN(count)) continue;

      const time = changedAt(state);
      if (previous !== undefined && time >= since && count !== previous) {
        if (count < previous && today) {
          if (count === 0) held = times;
          times = times.slice(0, Math.max(0, times.length + count - previous));
        } else {
          // A counter that jumps (two visits between reports) is that many
          // visits. After the reset, anything it already holds was counted
          // since: the reset and the first visit can share a report.
          const from = count < previous ? 0 : previous;
          const back = held.slice(0, count - from);
          times.push(...back);
          for (let n = from + back.length; n < count; n++) times.push(time);
          held = [];
        }
        today = true;
      }
      previous = count;
    }
    visits.push(...times.map((time) => ({ time, petIndex })));
  });

  return visits.sort((a, b) => b.time - a.time);
};

/**
 * The visit counter of every pet that has one.
 * @param {readonly Pick<PetReport, 'visits'>[]} pets - The household's pets
 * @returns {string[]} The counters' entity ids
 */
export const visitSensors = (
  pets: readonly Pick<PetReport, 'visits'>[],
): string[] => pets.flatMap((pet) => (pet.visits ? [pet.visits] : []));

/** One thing that happened at the litter box today. */
export type Activity =
  | (Visit & { kind: 'visit' })
  | {
      kind: 'cycle';
      status: string;

      /** When the cycle finished, in milliseconds since the epoch */
      time: number;
    };

/**
 * How long a robot may drop out of a cycle and still be taken to have finished
 * it, in ms. The integration reads the robot every five minutes, so this spans
 * one missed read.
 */
const CYCLE_GAP_MS = 10 * 60_000;

/** Whether a recorded status says nothing of what the robot is doing. */
const isGap = (status: string | undefined): boolean =>
  isUnavailableState(status) || !isLitterRobotReachable(status);

/**
 * Whether a robot last seen in this status may have a cycle to finish. When it
 * settles from here, the log has something new to read.
 * @param {string | undefined} status - The status code before the change
 * @returns {boolean} True for a cycle under way or interrupted, or a gap that may hide one
 */
export const mayFinishCycle = (status: string | undefined): boolean =>
  isLitterRobotCleaning(status) ||
  isLitterRobotResuming(status) ||
  isGap(status);

/**
 * Finds the clean cycles that finished, from the history of the robot's
 * status code. A cycle is finished when the status goes from cycling to a
 * settled one; that moment is when the Whisker app logs "Cycle completed".
 * A cat coming back only interrupts the cycle. The robot carries on by itself,
 * and can finish before its next reading, so the interruption may be the last
 * status before it settles. A cycle stopped by a pause or a fault is not
 * counted until it is seen turning again. A short gap in the readings
 * (offline, unavailable, unknown) does not end the cycle. After a long one
 * nothing says that it finished.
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
  let gapFrom: number | undefined;
  for (const state of states ?? []) {
    const time = changedAt(state);
    if (isGap(state.s)) {
      gapFrom ??= time;
      continue;
    }
    const known = gapFrom === undefined || time - gapFrom <= CYCLE_GAP_MS;
    if (
      wasCleaning &&
      known &&
      isLitterRobotSettled(state.s) &&
      time >= since
    ) {
      finished.push(time);
    }
    wasCleaning =
      isLitterRobotCleaning(state.s) ||
      (wasCleaning && known && isLitterRobotResuming(state.s));
    gapFrom = undefined;
  }
  return finished;
};

/**
 * Reads the activity from a midnight until now from the recorder: each pet's
 * visits and the clean cycles each selected robot finished.
 * All counters and statuses come back from one request.
 *
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {readonly Pick<PetReport, 'visits'>[]} pets - The listed pets' visit counters, in list order
 * @param {readonly string[]} statuses - Each selected robot's status code sensor
 * @param {number} since - The midnight to read from (ms since epoch)
 * @returns {Promise<Activity[]>} The activity, most recent first
 */
export const readActivity = async (
  hass: HomeAssistant,
  pets: readonly Pick<PetReport, 'visits'>[],
  statuses: readonly string[],
  since: number,
): Promise<Activity[]> => {
  const history = await hass.callWS<HistoryResult>({
    type: 'history/history_during_period',
    start_time: new Date(since).toISOString(),
    end_time: new Date().toISOString(),
    entity_ids: [...visitSensors(pets), ...statuses],
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });

  const visits = visitsFromHistory(history, pets, since).map(
    (visit): Activity => ({ ...visit, kind: 'visit' }),
  );
  const cycles = statuses.flatMap((status) =>
    cyclesFromHistory(history[status], since).map(
      (time): Activity => ({ kind: 'cycle', time, status }),
    ),
  );
  return [...visits, ...cycles].sort((a, b) => b.time - a.time);
};

/** What the activity row says of the household's visits today. */
export type LastVisit =
  | { kind: 'visit'; pet: PetReport; time: number }
  /** Counted, but the recorder has no time for it */
  | { kind: 'count'; count: number }
  | { kind: 'none' };

/**
 * The household's latest visit today. The counters say whether there was one,
 * and the recorder says whose it was and when.
 * @param {readonly PetReport[]} pets - The household's pets
 * @param {HomeAssistant['states']} states - The current states
 * @param {readonly Activity[] | undefined} activity - Today's visits, most recent first, once read
 * @param {boolean} failed - Whether that read failed
 * @returns {LastVisit | undefined} The visit; nothing while it is being read or a counter is missing
 */
export const lastVisit = (
  pets: readonly PetReport[],
  states: HomeAssistant['states'],
  activity: readonly Activity[] | undefined,
  failed: boolean,
): LastVisit | undefined => {
  const counts = visitSensors(pets).map((id) =>
    Number.parseInt(stateIn(states, id) ?? '', 10),
  );
  const known = counts.filter(Number.isFinite);
  const count = known.reduce((total, n) => total + n, 0);
  if (!count)
    return known.length && known.length === counts.length
      ? { kind: 'none' }
      : undefined;
  const latest = activity?.find((entry) => entry.kind === 'visit');
  const pet = latest && pets[latest.petIndex];
  if (pet) return { kind: 'visit', pet, time: latest.time };
  return activity || failed ? { kind: 'count', count } : undefined;
};
