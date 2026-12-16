import { DAY, pageEnd } from '@common/day';
import { readPetTrend } from '@delegates/utils/pet-trend';
import type { HomeAssistant } from '@hass/types';
import { describe, expect, it, vi } from 'vitest';

describe('completed days of pet history', () => {
  const zone = 'America/Chicago';
  const today = Date.UTC(2026, 10, 4);
  const stamp = (iso: string) => Date.parse(iso);

  it.each([7, 30] as const)(
    'keeps rolling %i-day pages adjacent at their boundaries',
    (length) => {
      expect(pageEnd(today, length, today - DAY)).toBe(today);
      expect(pageEnd(today, length, today - length * DAY)).toBe(today);
      expect(pageEnd(today, length, today - (length + 1) * DAY)).toBe(
        today - length * DAY,
      );
      expect(pageEnd(today, length, today - 2 * length * DAY)).toBe(
        today - length * DAY,
      );
    },
  );

  it('keeps all thirty slots and drops records outside a historical page', async () => {
    const callWS = vi.fn().mockResolvedValue({
      visits: [
        { start: stamp('2026-10-04T05:00Z'), change: 20 },
        { start: stamp('2026-11-02T06:00Z'), change: 0 },
        { start: stamp('2026-11-03T06:00Z'), change: 4 },
        { start: stamp('2026-11-04T06:00Z'), change: 9 },
      ],
    });
    const page = await readPetTrend(
      { callWS } as unknown as HomeAssistant,
      ['visits'],
      'visits',
      today,
      zone,
      30,
    );
    expect(page.days).toHaveLength(30);
    expect(page.days[0]).toBe(Date.UTC(2026, 9, 5));
    expect(page.readings['visits']).toEqual([...Array(28).fill(null), 0, 4]);
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('puts recorder midnights on the right calendar day across the fall clock change', async () => {
    const callWS = vi.fn().mockResolvedValue({
      'sensor.weight': [
        { start: stamp('2026-10-27T05:00Z'), mean: 20 },
        { start: stamp('2026-11-01T05:00Z'), mean: 10.5 },
        { start: stamp('2026-11-02T06:00Z'), mean: null },
        { start: stamp('2026-11-03T06:00Z'), mean: 10.25 },
        { start: stamp('2026-11-04T06:00Z'), mean: 12 },
      ],
    });
    const result = await readPetTrend(
      { callWS } as unknown as HomeAssistant,
      ['sensor.weight'],
      'weight',
      today,
      zone,
    );
    expect(result.days).to.have.length(7);
    expect(result.readings['sensor.weight']).to.deep.equal([
      null,
      null,
      null,
      null,
      10.5,
      null,
      10.25,
    ]);
    expect(callWS.mock.calls[0]![0]).to.include({
      type: 'recorder/statistics_during_period',
      period: 'day',
    });
    expect(callWS.mock.calls[0]![0].types).to.deep.equal(['mean']);
  });

  it('keeps reported zero visits distinct from missing counts and requests every selected pet together', async () => {
    const callWS = vi.fn().mockResolvedValue({
      'sensor.visits': [
        { start: stamp('2026-11-01T05:00Z'), change: 0 },
        { start: stamp('2026-11-02T06:00Z'), change: null },
        { start: stamp('2026-11-03T06:00Z'), change: 3 },
      ],
    });
    const ids = ['sensor.visits', 'sensor.other'];
    const result = await readPetTrend(
      { callWS } as unknown as HomeAssistant,
      ids,
      'visits',
      today,
      zone,
    );
    expect(callWS.mock.calls[0]![0].types).to.deep.equal(['change']);
    expect(callWS.mock.calls[0]![0].statistic_ids).to.deep.equal(ids);
    expect(result.readings['sensor.visits']).to.deep.equal([
      null,
      null,
      null,
      null,
      0,
      null,
      3,
    ]);
    expect(result.readings['sensor.other']).to.deep.equal(Array(7).fill(null));
  });
});
