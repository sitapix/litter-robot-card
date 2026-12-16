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

/** Keep gaps distinct from zeros. A counter at zero today says nothing about last week. */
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
  // An unchanged value on file is not evidence of seven new weigh-ins.
  const quiet =
    !partial &&
    sum === 0 &&
    (!weights ||
      !measured.length ||
      (measured.length === days.length &&
        measured.every((n) => n === measured[0])));
  return { days, weights, counts, measured, counted, sum, partial, quiet };
}
