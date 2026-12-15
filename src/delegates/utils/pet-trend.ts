import { calendarDay } from '@common/day';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';

export interface PetTrend {
  days: number[];
  readings: Record<string, (number | null)[]>;
}

const DAY = 86_400_000;
const DAYS = 7;

interface DailyStatistic {
  start: number;
  mean?: number | null;
  change?: number | null;
}

/**
 * Reads the seven completed recorder days before today. A missing statistic
 * stays missing.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string[]} entities - The sensors to read
 * @param {PetMetric} metric - Weight (each day's mean) or visits (each day's count)
 * @param {number} today - Today's calendar day, from `calendarDay`
 * @param {string} [timeZone] - The server's time zone, which sorts the recorder's days
 * @returns {Promise<PetTrend>} The days and each sensor's reading on them
 */
export async function readPetTrend(
  hass: HomeAssistant,
  entities: string[],
  metric: PetMetric,
  today: number,
  timeZone?: string,
): Promise<PetTrend> {
  const days = Array.from({ length: DAYS }, (_, i) => today - (DAYS - i) * DAY);
  const stat = metric === 'weight' ? 'mean' : 'change';
  // Include both boundary midnights for every server time zone, then match
  // the recorder's local-day buckets to the seven calendar labels.
  const data = await hass.callWS<Record<string, DailyStatistic[]>>({
    type: 'recorder/statistics_during_period',
    start_time: new Date(days[0]! - DAY).toISOString(),
    end_time: new Date(Math.min(Date.now(), today + DAY)).toISOString(),
    statistic_ids: entities,
    period: 'day',
    types: [stat],
  });
  const readings: PetTrend['readings'] = {};
  for (const id of entities) {
    const week = days.map((): number | null => null);
    for (const row of data[id] ?? []) {
      const value = row[stat];
      if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        !Number.isFinite(row.start)
      )
        continue;
      if (metric === 'visits' && (value < 0 || !Number.isInteger(value)))
        continue;
      const index = days.indexOf(calendarDay(row.start, timeZone));
      if (index >= 0) week[index] = value;
    }
    readings[id] = week;
  }
  return { days, readings };
}
