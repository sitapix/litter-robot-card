import type { LitterRobotLastVisit } from '@cards/components/visit-log/last-visit';
import '@cards/components/visit-log/last-visit';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';

describe('last-visit.ts (LitterRobotLastVisit)', () => {
  it('says who went last, and follows the counters', async () => {
    const midnight = new Date().setHours(0, 0, 0, 0) / 1000;
    const callWS = vi.fn().mockResolvedValue({
      'sensor.bo': [
        { s: '0', lu: midnight },
        { s: '1', lu: midnight + 60 },
      ],
    });
    const hass = (count: string) =>
      ({
        callWS,
        connection: {},
        locale: { language: 'en', time_format: '24' },
        states: {
          'sensor.bo': { entity_id: 'sensor.bo', state: count, attributes: {} },
        },
      }) as unknown as HomeAssistant;
    const pets = [{ id: 'b', name: 'Bo', visits: 'sensor.bo' }];
    const el = await fixture<LitterRobotLastVisit>(
      html`<litter-robot-last-visit
        .hass=${hass('0')}
        .pets=${pets}
      ></litter-robot-last-visit>`,
    );
    const words = () => el.shadowRoot!.textContent?.trim();
    expect(words()).to.equal('No visits yet today');
    // nothing to look up while no cat has been
    expect(callWS).not.toHaveBeenCalled();

    el.hass = hass('1');
    await vi.waitFor(() =>
      expect(words()).to.match(/^Last visit: Bo, 0?0:01$/),
    );
  });
});
