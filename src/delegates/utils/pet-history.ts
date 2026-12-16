import type { PetTrend } from './pet-trend';

export interface PetSeries {
  days: number[];
  values: (number | null)[];
}

export function seriesFor(
  week: PetTrend | undefined,
  entity?: string,
): PetSeries | undefined {
  const values = entity ? week?.readings[entity] : undefined;
  return week && values?.length === week.days.length && week.days.length
    ? { days: week.days, values }
    : undefined;
}

const known = (values?: (number | null)[]) =>
  values?.filter((n): n is number => n !== null) ?? [];

/** The sum covers only recorded days. No recorded days means no count. */
export function weeklyVisits(values: (number | null)[] = []) {
  const counted = known(values);
  const sum = counted.length
    ? counted.reduce((total, n) => total + n, 0)
    : undefined;
  const partial =
    counted.length && counted.length < values.length
      ? { known: counted.length, days: values.length }
      : undefined;
  return { counted, sum, partial };
}

/**
 * Charts consume daily series regardless of their source. Average the known
 * days of each metric independently. A recorder mean is not a weigh-in and
 * a missing visit bucket is not evidence of zero visits.
 */
export function petWeek(weight?: PetSeries, visits?: PetSeries) {
  const days = weight?.days ?? visits?.days ?? [];
  // At midnight one recorder read can finish before the other.
  const aligned = (series?: PetSeries) =>
    series &&
    days.map((day, i) => {
      const index = series.days[i] === day ? i : series.days.indexOf(day);
      return series.values[index] ?? null;
    });
  const weights = aligned(weight);
  const counts = aligned(visits);
  const measured = known(weights);
  const { counted, sum, partial } = weeklyVisits(counts);
  const averageWeight = measured.length
    ? measured.reduce((total, n) => total + n, 0) / measured.length
    : undefined;
  const visitsPerDay = sum === undefined ? undefined : sum / counted.length;
  // An unchanged value on file is not evidence of new weigh-ins.
  const quiet =
    !partial &&
    sum === 0 &&
    (!weights ||
      !measured.length ||
      (measured.length === days.length &&
        measured.every((n) => n === measured[0])));
  return {
    days,
    weights,
    counts,
    measured,
    counted,
    sum,
    partial,
    quiet,
    averageWeight,
    visitsPerDay,
  };
}
