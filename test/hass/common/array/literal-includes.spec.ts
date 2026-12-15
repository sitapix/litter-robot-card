import { arrayLiteralIncludes } from '@hass/common/array/literal-includes';
import { describe, expect, it } from 'vitest';

describe('arrayLiteralIncludes', () => {
  it('narrows unknown readings to the listed states', () => {
    const isMissing = arrayLiteralIncludes(['unknown', 'unavailable'] as const);
    const readings: unknown[] = ['on', 'unknown', 'off', 'unavailable'];
    const missing: ('unknown' | 'unavailable')[] = readings.filter((state) =>
      isMissing(state),
    );

    expect(missing).to.deep.equal(['unknown', 'unavailable']);
  });
});
