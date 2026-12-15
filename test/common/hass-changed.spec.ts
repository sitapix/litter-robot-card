import { entitiesChanged, soleHassChange } from '@common/hass-changed';
import type { HomeAssistant } from '@hass/types';
import { describe, expect, it } from 'vitest';

describe('hass-changed.ts', () => {
  const light = { state: 'on' };
  const fan = { state: 'off' };
  const hass = (overrides: object = {}) =>
    ({
      language: 'en',
      states: { 'light.a': light, 'fan.b': fan },
      ...overrides,
    }) as unknown as HomeAssistant;

  it('is unchanged while the watched entities keep their state objects', () => {
    const next = hass({
      states: { 'light.a': light, 'fan.b': { state: 'on' } },
    });
    expect(entitiesChanged(hass(), next, ['light.a', null, undefined])).to.be
      .false;
  });

  it('is changed when a watched entity has a new state object', () => {
    const next = hass({
      states: { 'light.a': { state: 'off' }, 'fan.b': fan },
    });
    expect(entitiesChanged(hass(), next, ['light.a'])).to.be.true;
  });

  it('is changed when the language or the state wording is', () => {
    expect(entitiesChanged(hass(), hass({ language: 'de' }), [])).to.be.true;
    expect(entitiesChanged(hass(), hass({ formatEntityState: () => '' }), []))
      .to.be.true;
  });

  it('is changed when the server’s time zone or the connection is', () => {
    const zoned = (time_zone: string) => hass({ config: { time_zone } });
    expect(entitiesChanged(zoned('UTC'), zoned('UTC'), [])).to.be.false;
    expect(entitiesChanged(zoned('UTC'), zoned('Europe/Berlin'), [])).to.be
      .true;
    expect(entitiesChanged(hass(), hass({ connection: {} }), [])).to.be.true;
  });

  it('hands back the earlier hass only when nothing else changed', () => {
    const previous = hass();
    expect(soleHassChange(new Map([['hass', previous]]))).to.equal(previous);
    expect(
      soleHassChange(
        new Map<string, unknown>([
          ['hass', previous],
          ['entity', 'light.a'],
        ]),
      ),
    ).to.be.undefined;
    expect(soleHassChange(new Map([['entity', 'light.a']]))).to.be.undefined;
    // the first update: a hass arrived, but there was none before it
    expect(soleHassChange(new Map([['hass', undefined]]))).to.be.undefined;
  });
});
