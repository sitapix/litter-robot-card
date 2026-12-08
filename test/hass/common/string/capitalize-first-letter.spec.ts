import { capitalizeFirstLetter } from '@hass/common/string/capitalize-first-letter';
import { expect } from 'chai';

describe('capitalize-first-letter.ts', () => {
  it('capitalizes the first character', () => {
    expect(capitalizeFirstLetter('hello')).to.equal('Hello');
    expect(capitalizeFirstLetter('already Capitalized')).to.equal(
      'Already Capitalized',
    );
  });
});
