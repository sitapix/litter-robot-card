/**
 * Days in a time zone: which calendar day a moment falls on, when that day
 * began, and when it turns. Recorder groups its statistics, and the robot
 * resets its counters, by the server's day, wherever the viewer is.
 */

import { memo } from '@common/memo';

const wallClocks = new Map<string | undefined, Intl.DateTimeFormat>();

const wallClock = (timeZone?: string): Intl.DateTimeFormat =>
  memo(wallClocks, timeZone, () => {
    const parts = {
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    } as const;
    try {
      return new Intl.DateTimeFormat('en-US', { ...parts, timeZone });
    } catch {
      // a zone this browser does not know: fall back to its own
      return new Intl.DateTimeFormat('en-US', parts);
    }
  });

/**
 * What a clock on the wall in a time zone shows, written as if it were UTC.
 * @param {number} time - Milliseconds since the epoch
 * @param {string} [timeZone] - An IANA zone; the browser's when omitted
 * @returns {{ day: number; clock: number }} That calendar day, and the wall time itself, as UTC ms
 */
const onTheWall = (
  time: number,
  timeZone?: string,
): { day: number; clock: number } => {
  const read: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const { type, value } of wallClock(timeZone).formatToParts(time)) {
    read[type] = Number(value);
  }
  const day = Date.UTC(read.year!, read.month! - 1, read.day);
  return {
    day,
    clock: day + (read.hour! * 3600 + read.minute! * 60 + read.second!) * 1000,
  };
};

/**
 * The calendar day a moment falls on in a time zone, as that day's UTC
 * midnight: a sortable label that does not move when the clocks change.
 * @param {number} time - Milliseconds since the epoch
 * @param {string} [timeZone] - An IANA zone; the browser's when omitted
 * @returns {number} The day's label, in milliseconds since the epoch
 */
export const calendarDay = (time: number, timeZone?: string): number =>
  onTheWall(time, timeZone).day;

/**
 * When the day a moment falls on began in a time zone.
 * @param {number} time - Milliseconds since the epoch
 * @param {string} [timeZone] - An IANA zone; the browser's when omitted
 * @returns {number} That day's midnight, in milliseconds since the epoch
 */
export const startOfDay = (time: number, timeZone?: string): number => {
  const whole = Math.floor(time / 1000) * 1000;
  const { day, clock } = onTheWall(whole, timeZone);
  // midnight by the offset in force now, then by the offset in force then:
  // on a day the clocks change the two differ
  const guess = day - (clock - whole);
  return day - (onTheWall(guess, timeZone).clock - guess);
};

/** How often an open view checks whether the day has turned, in ms. */
const DAY_CHECK = 600_000;

/**
 * Watches for the day turning. A dashboard left open overnight changes no
 * sensor, so nothing else would make a view of "today" look at the date again.
 * @param {() => number | undefined} today - The current day, as any number that changes with it
 * @param {() => void} turned - Called when a check finds a different day
 * @returns {ReturnType<typeof setInterval>} The timer, to clear on disconnect
 */
export const watchDay = (
  today: () => number | undefined,
  turned: () => void,
): ReturnType<typeof setInterval> => {
  // read at once: a view opened minutes before midnight must still see it turn
  let day = today();
  return setInterval(() => {
    const now = today();
    if (day !== undefined && now !== undefined && now !== day) turned();
    if (now !== undefined) day = now;
  }, DAY_CHECK);
};

/** One calendar day. Day labels are UTC midnights, even across 23- and 25-hour local days. */
export const DAY = 86_400_000;

/** How many completed days one page of a pet's history holds. */
export type HistoryLength = 7 | 30;

/**
 * Exclusive end of the rolling page containing a particular completed day.
 * @param {number} today - The start of today
 * @param {HistoryLength} length - How many days a page holds
 * @param {number} day - The completed day to find
 * @returns {number} Where that day's page ends
 */
export function pageEnd(today: number, length: HistoryLength, day: number) {
  const pages = Math.max(0, Math.floor((today - DAY - day) / (length * DAY)));
  return today - pages * length * DAY;
}
