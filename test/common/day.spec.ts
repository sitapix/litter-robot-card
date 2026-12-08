import { calendarDay, startOfDay, watchDay } from '@common/day';
import { expect } from 'chai';
import { useFakeTimers, type SinonFakeTimers } from 'sinon';

describe('day.ts (calendarDay, startOfDay)', () => {
  const zone = 'America/Chicago';
  const stamp = (iso: string) => Date.parse(iso);

  it('labels a moment with the calendar day it falls on in the zone', () => {
    expect(calendarDay(stamp('2026-11-04T03:00:00Z'), zone)).to.equal(
      Date.UTC(2026, 10, 3),
    );
    expect(calendarDay(stamp('2026-11-04T07:00:00Z'), zone)).to.equal(
      Date.UTC(2026, 10, 4),
    );
  });

  it('finds the midnight a day began at', () => {
    // central standard time is six hours behind UTC
    expect(startOfDay(stamp('2026-12-08T20:15:30.250Z'), zone)).to.equal(
      stamp('2026-12-08T06:00:00Z'),
    );
    expect(startOfDay(stamp('2026-12-08T03:00:00Z'), 'UTC')).to.equal(
      stamp('2026-12-08T00:00:00Z'),
    );
  });

  it('finds midnight on the days the clocks change', () => {
    // clocks go back at 2am on 1 November: midnight was still daylight time
    expect(startOfDay(stamp('2026-11-01T18:00:00Z'), zone)).to.equal(
      stamp('2026-11-01T05:00:00Z'),
    );
    // and forward at 2am on 8 March: midnight was still standard time
    expect(startOfDay(stamp('2026-03-08T18:00:00Z'), zone)).to.equal(
      stamp('2026-03-08T06:00:00Z'),
    );
  });

  it('falls back to the browser\u2019s zone for one it does not know', () => {
    expect(startOfDay(stamp('2026-12-08T12:00:00Z'), 'Nowhere/Land')).to.equal(
      startOfDay(stamp('2026-12-08T12:00:00Z')),
    );
  });
});

describe('day.ts (watchDay)', () => {
  let clock: SinonFakeTimers;

  beforeEach(() => {
    clock = useFakeTimers();
  });

  afterEach(() => {
    clock.restore();
  });

  it('says so only when a check finds a different day', () => {
    let day = 1;
    let turns = 0;
    const timer = watchDay(
      () => day,
      () => turns++,
    );

    clock.tick(600_000);
    clock.tick(600_000);
    expect(turns).to.equal(0);

    day = 2;
    clock.tick(600_000);
    expect(turns).to.equal(1);

    clock.tick(600_000);
    expect(turns).to.equal(1);
    clearInterval(timer);
  });

  it('sees a midnight that comes before its first check', () => {
    let day = 1;
    let turns = 0;
    const timer = watchDay(
      () => day,
      () => turns++,
    );
    // opened at 23:55: the day turns before the first ten-minute check
    day = 2;
    clock.tick(600_000);
    expect(turns).to.equal(1);
    clearInterval(timer);
  });

  it('does not count a day it could not read as a turn', () => {
    const read: { day?: number } = {};
    let turns = 0;
    const timer = watchDay(
      () => read.day,
      () => turns++,
    );

    clock.tick(600_000);
    read.day = 1;
    clock.tick(600_000);
    expect(turns).to.equal(0);
    clearInterval(timer);
  });
});
