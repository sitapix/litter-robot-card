import { petWeek, seriesFor } from '@delegates/utils/pet-history';
import { describe, expect, it } from 'vitest';

describe('a pet’s week', () => {
  const days = [1, 2, 3, 4, 5, 6, 7];
  const weight = { days, values: days.map(() => 4.2) };

  it('averages each series over its own recorded days, including visit zeros', () => {
    const page = petWeek(
      { days, values: [4, null, 4, null, null, null, 4.6] },
      { days, values: [null, 0, null, null, 3, null, null] },
    );
    expect(page.averageWeight).toBeCloseTo(4.2);
    expect(page.visitsPerDay).toBe(1.5);
    expect(petWeek().averageWeight).toBeUndefined();
    expect(petWeek().visitsPerDay).toBeUndefined();
  });

  it('distinguishes complete zeros, partial zeros and missing visits', () => {
    const zeros = days.map(() => 0);
    const complete = petWeek(weight, { days, values: zeros });
    expect(complete).toMatchObject({ sum: 0, partial: undefined, quiet: true });
    const partial = petWeek(weight, {
      days,
      values: [null, ...zeros.slice(1)],
    });
    expect(partial).toMatchObject({
      sum: 0,
      partial: { known: 6, days: 7 },
      quiet: false,
    });
    const missing = petWeek(weight, { days, values: days.map(() => null) });
    expect(missing).toMatchObject({
      sum: undefined,
      partial: undefined,
      quiet: false,
    });
    expect(
      petWeek(
        { days, values: [4, 4, 4, 4, 4, 4, 4.2] },
        { days, values: zeros },
      ).quiet,
    ).toBe(false);
  });

  it('aligns visits by date when only one read has crossed midnight', () => {
    const before = {
      days: [0, 1, 2, 3, 4, 5, 6],
      values: [99, 0, 1, 2, 0, 0, 0],
    };
    expect(petWeek(weight, before)).toMatchObject({
      counts: [0, 1, 2, 0, 0, 0, null],
      sum: 3,
      partial: { known: 6, days: 7 },
      quiet: false,
    });
  });

  it('ignores a series that has no reading slot for one of the days', () => {
    expect(
      seriesFor({ days, readings: { scale: [1, 2] } }, 'scale'),
    ).toBeUndefined();
  });
});
