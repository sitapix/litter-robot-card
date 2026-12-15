import { capitalizeFirstLetter } from '@hass/common/string/capitalize-first-letter';
import { describe, expect, it } from 'vitest';

describe('capitalize-first-letter.ts', () => {
  it('capitalizes the first character', () => {
    expect(capitalizeFirstLetter('hello')).to.equal('Hello');
    expect(capitalizeFirstLetter('already Capitalized')).to.equal(
      'Already Capitalized',
    );
  });
});
