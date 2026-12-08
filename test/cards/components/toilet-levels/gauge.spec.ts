import { LitterRobotGauge } from '@cards/components/toilet-levels/gauge';
import type { HassEntity } from '@hass/ws/types';
import { fixture } from '@open-wc/testing-helpers';
import type { Config } from '@type/config';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

type GaugeWithStates = LitterRobotGauge & {
  states: Record<string, HassEntity | undefined> | undefined;
};

function setGaugeState(
  row: GaugeWithStates,
  entityId: string,
  state: HassEntity,
): void {
  row.entity = entityId;
  row.states = { [entityId]: state };
}

describe('gauge.ts', () => {
  it('should render nothing when entity is not set', () => {
    const row = new LitterRobotGauge();
    row.kind = 'litter';
    expect(row.render()).to.equal(nothing);
  });

  it('should render litter gauge with fill from entity state', async () => {
    const row = new LitterRobotGauge() as GaugeWithStates;
    row.kind = 'litter';
    row.config = { device_id: 'dev' };
    row.hass = {} as never;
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
    // the reading is always beside the label, with no flag to ask for it
    const withPct = el;
    expect(withPct.querySelector('.label-row')).to.exist;
    const stateDisplayEl = withPct.querySelector('.pct state-display');
    expect(stateDisplayEl).to.exist;
    expect(
      (stateDisplayEl as unknown as { stateObj: unknown }).stateObj,
    ).to.equal(state);
  });

  it('should render waste gauge with variant classes from entity state', async () => {
    const row = new LitterRobotGauge() as GaugeWithStates;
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
    const bar = el.querySelector('.bar.waste');

    expect(bar?.getAttribute('data-severity')).to.equal('warning');
    // the level is never signalled by color alone
    expect(
      el.querySelector('.cue[data-severity="warning"] [data-symbol="warning"]'),
    ).to.not.be.null;
    expect(el.querySelector('.cue')?.getAttribute('aria-label')).to.equal(
      'Filling up',
    );

    setGaugeState(row, 'sensor.waste', {
      entity_id: 'sensor.waste',
      state: '85',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    });
    const errorEl = await fixture(row.render() as TemplateResult);
    expect(
      errorEl.querySelector('.bar.waste')?.getAttribute('data-severity'),
    ).to.equal('error');
    expect(
      errorEl.querySelector(
        '.cue[data-severity="error"] [data-symbol="warning"]',
      ),
    ).to.not.be.null;
    expect(errorEl.querySelector('.cue')?.getAttribute('aria-label')).to.equal(
      'Almost full',
    );

    setGaugeState(row, 'sensor.waste', {
      entity_id: 'sensor.waste',
      state: '20',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    });
    const okEl = await fixture(row.render() as TemplateResult);
    expect(okEl.querySelector('.cue')).to.be.null;
  });

  it('shows unavailable data without a misleading empty rail or percentage qualifier', async () => {
    const row = new LitterRobotGauge() as GaugeWithStates;
    setGaugeState(row, 'sensor.litter', {
      entity_id: 'sensor.litter',
      state: 'unavailable',
      attributes: { unit_of_measurement: '%' },
      last_changed: '',
      last_updated: '',
    });
    for (const layout of ['bar', 'meter'] as const) {
      row.layout = layout;
      const el = await fixture(row.render() as TemplateResult);
      expect(el.tagName).to.equal('BUTTON');
      expect(el.querySelector('.bar.unreported')).to.exist;
      expect(el.querySelector('.pct state-display')).to.exist;
      expect(el.querySelector('.pct small')).to.not.exist;
    }
  });

  it('should cap level at 100% for bar fill', async () => {
    const row = new LitterRobotGauge() as GaugeWithStates;
    row.kind = 'litter';
    setGaugeState(row, 'sensor.litter', {
      entity_id: 'sensor.litter',
      state: '150',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    });

    const tpl = row.render();
    if (tpl === nothing) {
      throw new Error('expected TemplateResult');
    }
    const el = await fixture(tpl);
    const bar = el.querySelector('.bar.litter');

    expect((bar as HTMLElement)?.style.getPropertyValue('--fill')).to.equal(
      '100%',
    );
  });

  it('should fire hass-more-info with entity id when hit area is clicked', async () => {
    const row = new LitterRobotGauge() as GaugeWithStates;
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
      connection: { subscribeMessage: () => Promise.resolve(() => {}) },
    } as never;

    document.body.appendChild(row);
    await row.updateComplete;

    const hit = row.shadowRoot?.querySelector('.hit');
    if (!hit) {
      throw new Error('expected .hit');
    }

    const dispatchStub = stub(row, 'dispatchEvent').returns(true);
    (hit as HTMLElement).click();

    expect(dispatchStub.calledOnce).to.be.true;
    const ev = dispatchStub.firstCall.args[0];
    expect(ev.type).to.equal('hass-more-info');
    expect((ev as unknown as { detail: unknown }).detail).to.deep.equal({
      entityId: 'sensor.litter',
    });

    dispatchStub.restore();
    row.remove();
  });

  it('shows the nearest real level for an impossible percentage', async () => {
    const shown = async (state: string, unit?: string) => {
      const row = new LitterRobotGauge() as GaugeWithStates;
      row.kind = 'litter';
      row.layout = 'meter';
      row.config = { device_id: 'dev' };
      row.hass = {} as never;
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
    const make = async (config: Config | undefined) => {
      const row = new LitterRobotGauge() as GaugeWithStates;
      row.kind = 'litter';
      row.layout = 'meter';
      row.config = config;
      row.hass = {} as never;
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

    expect(await make({ device_id: 'dev', features: ['tank_gauges'] })).to.be
      .true;
    expect(await make({ device_id: 'dev' })).to.be.false;
    // no config must not read as every feature on
    expect(await make(undefined)).to.be.false;
  });

  it('writes the drawer warning out under a tank, and nothing while it is fine', async () => {
    const caption = async (state: string, features: string[] = []) => {
      const row = new LitterRobotGauge() as GaugeWithStates;
      row.kind = 'waste';
      row.layout = 'meter';
      row.config = { device_id: 'dev', features } as Config;
      row.hass = {} as never;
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
    const tanks = ['tank_gauges'];
    expect(await caption('46', tanks)).to.deep.equal(['', null]);
    expect(await caption('60', tanks)).to.deep.equal(['Filling up', 'true']);
    // the words are there to read, so the sign beside them is not read again
    expect(await caption('91', tanks)).to.deep.equal(['Almost full', 'true']);
    expect(await caption('100', tanks)).to.deep.equal(['Full', 'true']);
    // the bars keep the number and its word as one phrase
    expect(await caption('91')).to.deep.equal(['full', null]);
  });
});
