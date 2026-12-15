import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { say } from '../../demo/elements';
import { entityOf, house } from '../../demo/house';

describe('the demo’s relative times', () => {
  const lastSeen = house().states[entityOf('last_seen')]!;
  const now = new Date(2026, 11, 16, 12).getTime();
  const read = (seconds: number, language = 'en') =>
    say(lastSeen, new Date(now - seconds * 1000).toISOString(), language);

  beforeEach(() => {
    vi.useFakeTimers({ now, toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('switches units before rounding could show 60 and uses the right plural', () => {
    const readings = [
      [0, 'now'],
      [1, '1 second ago'],
      [58, '58 seconds ago'],
      [59, '1 minute ago'],
      [60, '1 minute ago'],
      [91, '2 minutes ago'],
      [3539, '59 minutes ago'],
      [3540, '1 hour ago'],
      [3599, '1 hour ago'],
      [3600, '1 hour ago'],
      [5400, '1 hour ago'],
      [5401, '2 hours ago'],
      [7200, '2 hours ago'],
      [22 * 3600, 'yesterday'],
      [2 * 86400, '2 days ago'],
      [7 * 86400, 'last week'],
      [14 * 86400, '2 weeks ago'],
      [30 * 86400, 'last month'],
      [365 * 86400, 'last year'],
    ] as const;
    for (const [seconds, words] of readings)
      expect(read(seconds), String(seconds)).to.equal(words);
  });

  it('uses the language selected in the demo', () => {
    expect(read(3600, 'de')).to.equal('vor 1 Stunde');
    expect(read(3600, 'fr')).to.equal('il y a 1 heure');
    expect(read(3600, 'es')).to.equal('hace 1 hora');
    expect(read(3600, 'nl')).to.equal('1 uur geleden');
  });
});
