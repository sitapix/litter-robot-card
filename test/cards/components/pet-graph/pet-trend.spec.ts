import { LitterRobotPetTrend } from '@cards/components/pet-graph/pet-trend';
import type { HomeAssistant } from '@hass/types';
import { fixture, waitUntil } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html } from 'lit';
import { stub } from 'sinon';

describe('compact pet history', () => {
  it('loads on expansion and shows exact daily counts including zero and missing days', async () => {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const id = 'sensor.sample_visits';
    const callWS = stub().resolves({
      [id]: [
        { start: day.valueOf() - 3 * 86400000, change: 0 },
        { start: day.valueOf() - 86400000, change: 3 },
      ],
    });
    const hass = {
      callWS,
      config: { time_zone: 'UTC' },
      entities: { [id]: { device_id: 'sample' } },
      devices: { sample: { name: 'Mabel' } },
      states: {},
      language: 'en',
    } as unknown as HomeAssistant;
    const trend = await fixture<LitterRobotPetTrend>(
      html`<litter-robot-pet-trend
        .hass=${hass}
        .entities=${[id]}
        metric="visits"
        collapsed
      ></litter-robot-pet-trend>`,
    );
    expect(callWS.called).to.be.false;
    expect(trend).to.be.instanceOf(LitterRobotPetTrend);
    const root = trend.shadowRoot!;
    root.querySelector('button')!.click();
    await waitUntil(() => !!root.querySelector('summary'));
    expect(callWS.calledOnce).to.be.true;
    expect(root.querySelector('.name > span:last-child')?.textContent).to.equal(
      'Mabel',
    );
    expect(
      root.querySelector('.name .pet-avatar')?.textContent?.trim(),
    ).to.equal('M');
    expect(root.querySelector('.reading')?.textContent.trim()).to.equal(
      '3 visits',
    );
    expect(
      root.querySelector('summary')?.getAttribute('aria-description'),
    ).to.equal('Visits recorded on 2 of 7 days.');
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
    trend.hass = { ...hass };
    trend.entities = [id];
    await trend.updateComplete;
    expect(callWS.calledOnce).to.be.true;
  });
});
