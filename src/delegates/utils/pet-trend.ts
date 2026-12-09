import { calendarDay } from '@common/day';
import { sharedRequest } from '@common/shared-request';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';

export interface PetTrend {
  days: number[];
  readings: Record<string, (number | null)[]>;
}

const DAY = 86_400_000;
const DAYS = 7;
/**
 * How long a week that was read is good for, in ms. Its days are over, so it
 * only changes if the recorder had yet to compile yesterday when it was read.
 */
const KEEP_MS = 300_000;

interface DailyStatistic {
  start: number;
  mean?: number | null;
  change?: number | null;
}

/**
 * The seven completed recorder days, read once for every card that shows
 * them. A missing statistic stays missing.
 */
export function fetchPetTrend(
  hass: HomeAssistant,
  entities: string[],
  metric: PetMetric,
  today: number,
  timeZone?: string,
): Promise<PetTrend> {
  // statistics come in the unit the sensor has now, so a new unit is a new week
  const units = entities.map(
    (id) => hass.states?.[id]?.attributes.unit_of_measurement,
  );
  return sharedRequest(
    hass.connection,
    ['pet-trend', metric, today, timeZone, entities, units].join('|'),
    KEEP_MS,
    () => readPetTrend(hass, entities, metric, today, timeZone),
  );
}

async function readPetTrend(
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
