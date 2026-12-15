import { LitterRobotGauge } from '@cards/components/toilet-levels/gauge';
import type { HassEntity } from '@hass/ws/types';
import { fixture } from '@open-wc/testing-helpers';
import { nothing, type TemplateResult } from 'lit';
import { describe, expect, it, vi } from 'vitest';

/** Points the gauge at a sensor, in a house where it reads this state. */
function setGaugeState(
  row: LitterRobotGauge,
  entityId: string,
  state: HassEntity,
): void {
  row.entity = entityId;
  row.hass = { states: { [entityId]: state } } as never;
}

describe('gauge.ts', () => {
  it('should render nothing when entity is not set', () => {
    const row = new LitterRobotGauge();
    row.kind = 'litter';
    expect(row.render()).to.equal(nothing);
  });

  it('should render litter gauge with fill from entity state', async () => {
    const row = new LitterRobotGauge();
    row.kind = 'litter';
    const state: HassEntity = {
      entity_id: 'sensor.litter',
      state: '42',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    };
    setGaugeState(row, 'sensor.litter', state);

    const tpl = row.render();
    const el = await fixture(tpl as TemplateResult);
    const bar = el.querySelector('.bar.litter');

    expect((bar as HTMLElement)?.style.getPropertyValue('--fill')).to.equal(
      '42%',
    );
    // the reading is always there, with no flag to ask for it
    const stateDisplayEl = el.querySelector('.pct state-display');
    expect(stateDisplayEl).to.exist;
    expect(
      (stateDisplayEl as unknown as { stateObj: unknown }).stateObj,
    ).to.equal(state);
  });

  it('signs a level that needs it, in words a screen reader reads out', async () => {
    const row = new LitterRobotGauge();
    row.kind = 'waste';
    setGaugeState(row, 'sensor.waste', {
      entity_id: 'sensor.waste',
      state: '60',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    });

    const tpl = row.render();
    if (tpl === nothing) {
      throw new Error('expected TemplateResult');
    }
    const el = await fixture(tpl);
    expect(el.getAttribute('data-severity')).to.equal('warning');
    expect(el.querySelector('.bar.waste')).to.exist;
    expect(el.querySelector('.cue [data-symbol="warning"]')).to.exist;
    expect(el.querySelector('.cue')?.getAttribute('aria-label')).to.equal(
      'Filling up',
    );
  });

  it('shows unavailable data without a misleading empty rail or percentage qualifier', async () => {
    const row = new LitterRobotGauge();
    setGaugeState(row, 'sensor.litter', {
      entity_id: 'sensor.litter',
      state: 'unavailable',
      attributes: { unit_of_measurement: '%' },
      last_changed: '',
      last_updated: '',
    });
    const el = await fixture(row.render() as TemplateResult);
    expect(el.tagName).to.equal('BUTTON');
    expect(el.hasAttribute('data-unreported')).to.be.true;
    expect(el.querySelector('.bar')).to.exist;
    expect(el.querySelector('.pct state-display')).to.exist;
    expect(el.querySelector('.pct small')).to.not.exist;
  });

  it('should fire hass-more-info with entity id when hit area is clicked', async () => {
    const row = new LitterRobotGauge();
    row.kind = 'litter';
    row.entity = 'sensor.litter';
    row.hass = {
      states: {
        [row.entity]: {
          entity_id: row.entity,
          state: '10',
          attributes: {},
          last_changed: '1970-01-01T00:00:00.000Z',
          last_updated: '1970-01-01T00:00:00.000Z',
        },
      },
    } as never;

    document.body.appendChild(row);
    await row.updateComplete;

    const hit = row.shadowRoot?.querySelector('.meter');
    if (!hit) {
      throw new Error('expected .meter');
    }

    const dispatchStub = vi.spyOn(row, 'dispatchEvent').mockReturnValue(true);
    (hit as HTMLElement).click();

    expect(dispatchStub).toHaveBeenCalledOnce();
    const ev = dispatchStub.mock.calls[0]![0];
    expect(ev.type).to.equal('hass-more-info');
    expect((ev as unknown as { detail: unknown }).detail).to.deep.equal({
      entityId: 'sensor.litter',
    });

    row.remove();
  });

  it('shows the nearest real level for an impossible percentage', async () => {
    const shown = async (state: string, unit?: string) => {
      const row = new LitterRobotGauge();
      row.kind = 'litter';
      setGaugeState(row, 'sensor.litter', {
        entity_id: 'sensor.litter',
        state,
        attributes: unit ? { unit_of_measurement: unit } : {},
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      });
      const el = await fixture(row.render() as TemplateResult);
      const display = el.querySelector('state-display') as HTMLElement & {
        stateObj: HassEntity;
      };
      return display.stateObj.state;
    };

    // a cat standing on a Litter-Robot 4 has reported 730%
    expect(await shown('730', '%')).to.equal('100');
    expect(await shown('-5', '%')).to.equal('0');
    expect(await shown('100', '%')).to.equal('100');
    expect(await shown('42.5', '%')).to.equal('42.5');
    // a reading in another unit, or none, is passed on as it is
    expect(await shown('730')).to.equal('730');
    expect(await shown('unavailable', '%')).to.equal('unavailable');
  });

  it('draws tanks only when the card asks for them', async () => {
    const make = async (tanks?: boolean) => {
      const row = new LitterRobotGauge();
      row.kind = 'litter';
      if (tanks !== undefined) row.tanks = tanks;
      setGaugeState(row, 'sensor.litter', {
        entity_id: 'sensor.litter',
        state: '80',
        attributes: {},
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      });
      const el = await fixture(row.render() as TemplateResult);
      return el.classList.contains('tanks');
    };

    expect(await make(true)).to.be.true;
    expect(await make(false)).to.be.false;
    // bars unless asked
    expect(await make()).to.be.false;
  });

  it('keeps the warning sign and its accessible name on the compact tank label without a caption row', async () => {
    const row = new LitterRobotGauge();
    row.kind = 'waste';
    row.inline = true;
    row.tanks = true;
    for (const state of ['38', '91']) {
      setGaugeState(row, 'sensor.waste', {
        entity_id: 'sensor.waste',
        state,
        attributes: { unit_of_measurement: '%' },
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      });
      const el = await fixture(row.render() as TemplateResult);
      expect(el.querySelector('small')).to.be.null;
      expect(
        el.querySelector('.label .cue')?.getAttribute('aria-label'),
      ).to.equal(state === '91' ? 'Almost full' : undefined);
    }
  });

  it('writes the drawer warning out under a tank, and nothing while it is fine', async () => {
    const caption = async (state: string, tanks = false) => {
      const row = new LitterRobotGauge();
      row.kind = 'waste';
      row.tanks = tanks;
      setGaugeState(row, 'sensor.waste', {
        entity_id: 'sensor.waste',
        state,
        attributes: { unit_of_measurement: '%' },
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      });
      const el = await fixture(row.render() as TemplateResult);
      const small = el.querySelector('small');
      return [
        small?.textContent?.trim() ?? null,
        small?.querySelector('.cue')?.getAttribute('aria-hidden') ?? null,
      ];
    };
    const tanks = true;
    expect(await caption('46', tanks)).to.deep.equal(['', null]);
    expect(await caption('60', tanks)).to.deep.equal(['Filling up', 'true']);
    // the words are there to read, so the sign beside them is not read again
    expect(await caption('91', tanks)).to.deep.equal(['Almost full', 'true']);
    expect(await caption('100', tanks)).to.deep.equal(['Full', 'true']);
    // the bars keep the number and its word as one phrase
    expect(await caption('91')).to.deep.equal(['full', null]);
  });
});
