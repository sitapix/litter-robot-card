import { LitterRobotPetTrend } from '@cards/components/pet-graph/pet-trend';
import { PET_COLORS } from '@cards/components/pet-states/avatar';
import type { HomeAssistant } from '@hass/types';
import { fixture, waitUntil } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it, type Mock, vi } from 'vitest';

describe('compact pet history', () => {
  const id = 'sensor.sample_visits';

  const house = (callWS: Mock) =>
    ({
      callWS,
      config: { time_zone: 'UTC' },
      states: {},
      language: 'en',
    }) as unknown as HomeAssistant;

  const mount = (callWS: Mock, collapsed = false) =>
    fixture<LitterRobotPetTrend>(
      html`<litter-robot-pet-trend
        .hass=${house(callWS)}
        .sensors=${[{ entity: id, pet: { id: 'sample', name: 'Mabel' }, place: 1 }]}
        metric="visits"
        ?collapsed=${collapsed}
      ></litter-robot-pet-trend>`,
    );

  it('loads on expansion and shows exact daily counts including zero and missing days', async () => {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const callWS = vi.fn().mockResolvedValue({
      [id]: [
        { start: day.valueOf() - 3 * 86400000, change: 0 },
        { start: day.valueOf() - 86400000, change: 3 },
      ],
    });
    const trend = await mount(callWS, true);
    expect(callWS).not.toHaveBeenCalled();
    expect(trend).to.be.instanceOf(LitterRobotPetTrend);
    const root = trend.shadowRoot!;
    root.querySelector('button')!.click();
    await waitUntil(() => !!root.querySelector('summary'));
    expect(callWS).toHaveBeenCalledOnce();
    expect(root.querySelector('.name > span:last-child')?.textContent).to.equal(
      'Mabel',
    );
    // the avatar, in the colour, the pet has in the card's other lists
    const avatar = root.querySelector<HTMLElement>('.name .pet-avatar')!;
    expect(avatar.textContent?.trim()).to.equal('M');
    expect(avatar.style.getPropertyValue('--pet-color')).to.equal(
      PET_COLORS[1]!.background,
    );
    const reading = root.querySelector('.reading')!;
    expect(reading.textContent.trim()).toContain('3 visits');
    expect(reading.querySelector('small')?.textContent).toBe('2/7 days');
    expect(
      root.querySelector('summary')?.getAttribute('aria-description'),
    ).to.equal('Home Assistant has visit counts for 2 of 7 days.');
    // a slot for each of the seven days, and a bar only where there were visits
    const plot = root.querySelector('.plot svg');
    expect(plot?.querySelectorAll('rect.slot')).to.have.length(7);
    expect(plot?.querySelectorAll('rect:not(.slot)')).to.have.length(1);
    root.querySelector('summary')!.click();
    expect(root.querySelector('details')?.open).to.be.true;
    expect(
      [...root.querySelectorAll('dd')].map((el) =>
        el.textContent.trim().replace(/\s+/g, ' '),
      ),
    ).to.deep.equal(['—', '—', '—', '—', '0 visits', '—', '3 visits']);
  });

  it('says the week is loading while its read is on its way', async () => {
    const trend = await mount(vi.fn().mockReturnValue(new Promise(() => {})));
    expect(
      trend.shadowRoot!.querySelector('[role="status"]')?.textContent?.trim(),
    ).to.equal('Loading history…');
  });

  it('says when the week cannot be read, and offers another go', async () => {
    const callWS = vi.fn().mockRejectedValue(new Error('recorder off'));
    const trend = await mount(callWS);
    const root = trend.shadowRoot!;
    await waitUntil(() => !!root.querySelector('.retry'));
    expect(root.querySelector('[role="status"]')?.textContent).to.include(
      'Couldn’t load history.',
    );

    callWS.mockResolvedValue({});
    root.querySelector<HTMLButtonElement>('.retry')!.click();
    await waitUntil(() => !!root.querySelector('.empty'));
    expect(root.querySelector('.retry')).to.be.null;
  });
});
