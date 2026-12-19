import { FITTED_IMAGES, ROBOT_IMAGES } from '@cards/robot/assets';
import { LitterRobotCard } from '@cards/robot/card';
import type { RobotRow } from '@cards/robot/face';
import { styles } from '@cards/robot/styles';
import { resetCardHelpersForTests } from '@hass/helpers/card-helpers';
import type { HomeAssistant } from '@hass/types';
import { fixture, waitUntil } from '@open-wc/testing-helpers';
import { createState } from '@test/hass/test-helpers';
import { household } from '@test/helpers/registries';
import type { Config, SingleConfig } from '@type/config';
import type { DutyReport, PetReport } from '@type/types';
import type { TemplateResult } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HALL, house, ROBOT } from '../../../demo/house';

describe('card.ts', () => {
  let card: LitterRobotCard;
  let baseHass: HomeAssistant;
  let mockHass: HomeAssistant;
  let mockConfig: SingleConfig;
  let mockDuty: DutyReport;

  /**
   * Home Assistant with the robot `lr-1` registered, reporting the mock duty
   * with `duty` laid over it, and the household's pets: new registries, so
   * the card works its robot and pets out again.
   * @param {Partial<DutyReport> | null} duty - Changes to the mock duty; null for no robot
   * @param {PetReport[]} pets - The household's pets
   * @param {Record<string, Partial<DutyReport>>} others - Other robots, by device id
   * @returns {HomeAssistant} The new `hass`
   */
  const registered = (
    duty: Partial<DutyReport> | null = {},
    pets: PetReport[] = [],
    others: Record<string, Partial<DutyReport>> = {},
  ): HomeAssistant => {
    const made = household(
      duty ? { 'lr-1': { ...mockDuty, ...duty }, ...others } : others,
      pets,
    );
    return {
      ...baseHass,
      devices: { ...baseHass.devices, ...made.devices },
      entities: made.entities,
      states: { ...baseHass.states, ...made.states },
    };
  };

  beforeEach(() => {
    resetCardHelpersForTests();

    // most tests look inside the details, so start with them open
    mockConfig = {
      device_id: 'lr-1',
      details: 'expanded',
      stats: ['status_changed'],
    };
    mockDuty = {
      name: 'Living Room LR',
      waste_drawer: 'sensor.waste',
      litter_level: 'sensor.litter',
      reset: 'button.lr_reset',
      litter_box: 'vacuum.lr_box',
      status: 'sensor.lr_status',
    };

    baseHass = {
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
      // the chips' tooltips are Home Assistant's own words
      localize: (key: string, values?: Record<string, unknown>) =>
        key.endsWith('.more_info') ? `Show more info: ${values?.['name']}` : '',
      entities: {},
      devices: {
        lr_found: {
          id: 'lr_found',
          name: 'Litter Robot',
          model: 'Litter-Robot 4',
          identifiers: [['litterrobot', 'serial']] as [string, string][],
        },
      },
      states: {
        'sensor.waste': {
          entity_id: 'sensor.waste',
          state: '38',
          attributes: {},
        },
        'sensor.litter': {
          entity_id: 'sensor.litter',
          state: '72',
          attributes: {},
        },
        'sensor.lr_status': {
          entity_id: 'sensor.lr_status',
          state: 'ccp',
          attributes: {},
          last_changed: '2024-06-01T10:00:00+00:00',
        },
      },
    } as unknown as HomeAssistant;
    mockHass = registered();

    if (!customElements.get('litter-robot-card')) {
      customElements.define('litter-robot-card', LitterRobotCard);
    }

    card = new LitterRobotCard();
    card.setConfig(mockConfig);
    card.hass = mockHass;
  });

  it('lists the pets once and names each robot in activity and stats', async () => {
    const noon = new Date().setHours(12, 0, 0, 0) / 1000;
    const callWS = vi.fn().mockResolvedValue({
      'sensor.laundry_status_code': [
        { s: 'ccp', lu: noon - 1 },
        { s: 'rdy', lu: noon + 2 },
      ],
      'sensor.ada_visits_today': [
        { s: '0', lu: noon - 1 },
        { s: '1', lu: noon + 1 },
      ],
      'sensor.hall_status_code': [
        { s: 'ccp', lu: noon - 1 },
        { s: 'rdy', lu: noon },
      ],
    });
    card.hass = {
      ...baseHass,
      ...house({ count: 2 }),
      callWS,
    } as unknown as HomeAssistant;
    card.setConfig({
      robots: [
        { device_id: ROBOT, title: 'Upstairs' },
        { device_id: HALL, title: 'Downstairs', color: 'black' },
      ],
      details: 'expanded',
      stats: ['waste_drawer'],
    });
    const host = await fixture('<div></div>');
    host.append(card);
    await card.updateComplete;
    const root = card.shadowRoot!;
    const rows = root.querySelectorAll('litter-robot-row');
    expect(
      [...rows].map(
        (row) => row.shadowRoot!.querySelector('.card-title')!.textContent,
      ),
    ).toEqual(['Upstairs', 'Downstairs']);
    expect(rows[1]!.shadowRoot!.querySelector('img')!.getAttribute('src')).toBe(
      ROBOT_IMAGES['lr4-black'],
    );
    expect(root.querySelectorAll('litter-robot-pet-states')).toHaveLength(1);
    expect(root.querySelectorAll('litter-robot-stats')).toHaveLength(2);
    expect(root.textContent).toContain('Upstairs · Stats');
    expect(root.textContent).toContain('Downstairs · Stats');
    const log = root.querySelector('litter-robot-visit-log')!;
    await waitUntil(
      () => log.shadowRoot!.querySelectorAll('.visit').length === 3,
    );
    expect(
      [...log.shadowRoot!.querySelectorAll('.visit-name')].map((el) =>
        el.textContent?.trim(),
      ),
    ).toEqual([
      'Upstairs · Cycle completed',
      'Ada',
      'Downstairs · Cycle completed',
    ]);
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(callWS.mock.calls[0]![0].entity_ids).toEqual([
      'sensor.ada_visits_today',
      'sensor.bo_visits_today',
      'sensor.laundry_status_code',
      'sensor.hall_status_code',
    ]);

    card.setConfig({ device_id: ROBOT });
    await card.updateComplete;
    expect(root.querySelector('litter-robot-row')).toBeNull();
    expect(root.querySelector('.hero')).not.toBeNull();
    expect(root.querySelector('litter-robot-status-panel')).not.toBeNull();
  });

  it('uses a single robot’s normal face and name for a one-entry YAML list', async () => {
    card.hass = {
      ...baseHass,
      ...house({ count: 3 }),
    } as unknown as HomeAssistant;
    card.setConfig({ robots: [{ device_id: HALL, title: 'Hallway' }] });
    const host = await fixture('<div></div>');
    host.append(card);
    await card.updateComplete;
    const root = card.shadowRoot!;
    expect(root.querySelector('.hero .card-title')!.textContent).toBe(
      'Hallway',
    );
    expect(root.querySelector('litter-robot-row')).toBeNull();
    expect(root.querySelector('litter-robot-status-panel')).not.toBeNull();
  });

  it('redraws only the row whose robot changed', async () => {
    const home = house({ count: 2 });
    const hass = { ...baseHass, ...home } as unknown as HomeAssistant;
    card.hass = hass;
    card.setConfig({ robots: [{ device_id: ROBOT }, { device_id: HALL }] });
    const host = await fixture('<div></div>');
    host.append(card);
    await card.updateComplete;
    const rows = [
      ...card.shadowRoot!.querySelectorAll<RobotRow>('litter-robot-row'),
    ];
    const drawn = rows.map((row) => vi.spyOn(row, 'render'));
    const status = 'sensor.hall_status_code';
    card.hass = {
      ...hass,
      states: {
        ...hass.states,
        [status]: { ...hass.states[status]!, state: 'ccp' },
      },
    };
    await card.updateComplete;
    await Promise.all(rows.map((row) => row.updateComplete));
    expect(drawn.map((spy) => spy.mock.calls.length)).toEqual([0, 1]);
  });

  it('keeps the second robot usable when the first disappears', async () => {
    card.hass = {
      ...baseHass,
      ...house({ count: 2 }),
    } as unknown as HomeAssistant;
    const config = {
      robots: [
        { device_id: 'missing', title: 'Upstairs' },
        { device_id: HALL },
      ],
      show_actions: true,
    };
    card.setConfig({ ...config, details: 'expanded' });
    const host = await fixture('<div></div>');
    host.append(card);
    await card.updateComplete;
    const root = card.shadowRoot!;
    const rows = root.querySelectorAll('litter-robot-row');
    expect(
      rows[0]!.shadowRoot!.querySelector('.missing')!.textContent,
    ).toContain('Upstairs');
    expect(
      rows[1]!.shadowRoot!.querySelector('litter-robot-status-panel'),
    ).not.toBeNull();
    expect(root.querySelector('litter-robot-pet-states')).not.toBeNull();
    card.setConfig({ ...config, layout: 'compact' });
    await card.updateComplete;
    expect(root.querySelector('.details')).toBeNull();
    expect(root.querySelectorAll('litter-robot-row')).toHaveLength(2);
  });

  it('tracks a cycle while its button is gone and releases it on the robot’s report', async () => {
    let finish!: () => void;
    const sending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const callService = vi.fn(() => sending);
    const status = 'sensor.lr_status';
    const report = async (state: string) => {
      card.hass = {
        ...mockHass,
        states: { ...mockHass.states, [status]: createState(status, state) },
        callService,
      } as unknown as HomeAssistant;
      await card.updateComplete;
    };
    const show = async (show_actions: boolean) => {
      card.setConfig({ device_id: 'lr-1', show_actions });
      await card.updateComplete;
      const panel = card.shadowRoot!.querySelector('litter-robot-status-panel');
      if (!panel) return;
      await panel.updateComplete;
      const item = panel.shadowRoot!.querySelector(
        'litter-robot-status-panel-item',
      )!;
      await item.updateComplete;
      return item.shadowRoot!.querySelector('button')!;
    };
    const host = await fixture('<div></div>');
    host.append(card);
    await report('rdy');
    (await show(true))!.click();
    expect(await show(false)).toBeUndefined();
    const waiting = (await show(true))!;
    expect(waiting.dataset['phase']).toBe('sending');
    waiting.click();
    expect(callService).toHaveBeenCalledOnce();
    await show(false);
    finish();
    await sending;
    expect((await show(true))!.dataset['phase']).toBe('sent');
    await show(false);
    await report('ccp');
    await report('rdy');
    expect((await show(true))!.getAttribute('aria-disabled')).toBe('false');
  });

  describe('setConfig', () => {
    it('should set the configuration', () => {
      const config: Config = { device_id: 'lr-2' };
      card.setConfig(config);
      expect(card['_config']).to.equal(config);
    });

    it('should not replace config when deeply equal', () => {
      const original = card['_config'];
      card.setConfig({ ...mockConfig });
      expect(card['_config']).to.equal(original);
    });
  });

  describe('hass property setter', () => {
    it('works the robot out from its registered entities', () => {
      expect(card['_snapshot'].robots[0]?.duty).to.include({
        name: 'Living Room LR',
        reset: 'button.lr_reset',
        status: 'sensor.lr_status',
      });
    });

    it('keeps the same duty report when new registries hold the same robot', () => {
      const first = card['_snapshot'].robots[0]?.duty;
      expect(first).to.exist;
      card.hass = registered();
      expect(card['_snapshot'].robots[0]?.duty).to.equal(first);
    });
  });

  describe('rendering', () => {
    it('says when the device is missing', async () => {
      card.hass = registered(null);
      const el = await fixture(card.render() as TemplateResult);
      expect(el.textContent).to.include('Litter-Robot not found');
    });

    it('should render ha-card with gauges and title from duty', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.tagName.toLowerCase()).to.equal('ha-card');
      expect(el.querySelector('.card-title')?.textContent).to.equal(
        'Living Room LR',
      );
      expect(el.querySelectorAll('litter-robot-levels')).to.have.length(1);
      expect(el.querySelector('litter-robot-status-panel')).to.not.be.null;
      expect(el.querySelector('[data-chip=hopper]')).to.be.null;
      expect(el.querySelector('litter-robot-stats')).to.not.be.null;
    });

    it('should drop only the robot photo when the picture is none', async () => {
      card.setConfig({ ...mockConfig, picture: 'none' });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);

      expect(el.querySelector('.robot-image-stack img')).to.be.null;
      // the rest of the full layout stays
      expect(el.querySelector('litter-robot-status-panel')).to.not.be.null;
      expect(el.querySelector('litter-robot-controls-entity')).to.not.be.null;
      expect(el.querySelectorAll('litter-robot-levels')).to.have.length(1);
      expect(el.querySelector('litter-robot-stats')).to.not.be.null;
    });

    it('should render only the title row and gauges on the compact layout', async () => {
      card.setConfig({
        ...mockConfig,
        layout: 'compact',
        weight: { presentation: 'statistics' },
        cleaning_entity: 'binary_sensor.needs_cleaning',
      });
      card.hass = registered({ hopper_status: 'sensor.hopper' }, [
        { id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' },
      ]);

      const el = await fixture(card.render() as TemplateResult);

      // the title row survives, with the status line under it
      expect(el.classList.contains('compact')).to.be.true;
      expect(el.querySelector('.card-title')?.textContent).to.equal(
        'Living Room LR',
      );
      expect(el.querySelector('.card-title-status [data-chip=status]')).to.not
        .be.null;
      expect(el.querySelectorAll('litter-robot-levels')).to.have.length(1);

      // everything else is dropped
      expect(el.querySelector('.robot-image-stack')).to.be.null;
      expect(el.querySelector('litter-robot-status-panel')).to.be.null;
      expect(el.querySelector('litter-robot-controls-entity')).to.be.null;
      expect(el.querySelector('litter-robot-pet-graph')).to.be.null;
      expect(el.querySelector('litter-robot-pet-trend')).to.be.null;
      expect(el.querySelector('litter-robot-stats')).to.be.null;
    });

    it('should keep a small photo in compact when a picture is asked for', async () => {
      card.setConfig({
        device_id: 'lr-1',
        layout: 'compact',
        picture: 'small',
      });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);

      expect(el.classList.contains('with-image')).to.be.true;
      expect(el.querySelectorAll('.compact-image img')).to.have.length(1);
      expect(el.querySelector('.heading .card-title')).to.not.be.null;
      expect(
        el.querySelectorAll('.card-face > litter-robot-levels'),
      ).to.have.length(1);
      expect(el.querySelector('litter-robot-status-panel')).to.be.null;
    });

    it('should keep the action buttons in compact when they are shown', async () => {
      for (const picture of ['none', 'small'] as const) {
        card.setConfig({
          device_id: 'lr-1',
          layout: 'compact',
          picture,
          show_actions: true,
        });
        card.hass = mockHass;

        const el = await fixture(card.render() as TemplateResult);

        expect(el.querySelectorAll('litter-robot-status-panel')).to.have.length(
          1,
        );
        expect(el.querySelector('.details')).to.be.null;
      }
    });

    type Graph = HTMLElement & {
      metric?: string;
      type?: string;
      entities?: string[];
    };
    const graphsIn = (el: Element) =>
      [...el.querySelectorAll('litter-robot-pet-graph')] as Graph[];
    const cat = {
      id: 'pet-1',
      name: 'Cat',
      weight: 'sensor.cat_weight',
      visits: 'sensor.cat_visits',
    };

    it('keeps a configured weight graph with auto-detected sensors', async () => {
      card.setConfig({ ...mockConfig, weight: { presentation: 'statistics' } });
      card.hass = registered({}, [cat]);
      const el = await fixture(card.render() as TemplateResult);
      const weight = graphsIn(el).find((graph) => graph.metric === 'weight');
      expect(weight).to.exist;
      expect(weight!.type).to.equal('statistics');
      expect(weight!.entities).to.deep.equal(['sensor.cat_weight']);
    });

    it('should not render the weight graph when weight is off', async () => {
      card.setConfig({ ...mockConfig, weight: { presentation: 'off' } });
      card.hass = registered({}, [cat]);
      const el = await fixture(card.render() as TemplateResult);
      expect(graphsIn(el).map((graph) => graph.metric)).to.not.include(
        'weight',
      );
    });

    it('keeps a configured visits graph with auto-detected sensors', async () => {
      card.setConfig({
        ...mockConfig,
        visits: { presentation: 'statistics', days_to_show: 14 },
      });
      card.hass = registered({}, [cat]);
      const el = await fixture(card.render() as TemplateResult);
      const visits = graphsIn(el).find((graph) => graph.metric === 'visits');
      expect(visits).to.exist;
      expect(visits!.entities).to.deep.equal(['sensor.cat_visits']);
    });

    it('should not render the visits graph when visits is off', async () => {
      card.setConfig({ device_id: 'lr-1', visits: { presentation: 'off' } });
      card.hass = registered({}, [cat]);
      const el = await fixture(card.render() as TemplateResult);
      expect(graphsIn(el).map((graph) => graph.metric)).to.not.include(
        'visits',
      );
    });

    it('shows both seven-day trends by default and turns them off independently', async () => {
      const hass = registered({}, [cat]);
      for (const hidden of [
        [],
        ['weight'],
        ['visits'],
        ['weight', 'visits'],
      ] as const) {
        const config = { ...mockConfig };
        for (const metric of hidden) config[metric] = { presentation: 'off' };
        card.setConfig(config);
        card.hass = hass;
        const el = await fixture(card.render() as TemplateResult);
        const list = el.querySelector('litter-robot-pet-states')!;
        const enabled = ['weight', 'visits'].filter(
          (metric) => !hidden.some((name) => name === metric),
        );
        expect(list.trends?.weight ?? []).to.deep.equal(
          enabled.includes('weight') ? [cat.weight] : [],
        );
        expect(list.trends?.visits ?? []).to.deep.equal(
          enabled.includes('visits') ? [cat.visits] : [],
        );
        expect(el.querySelector('litter-robot-pet-trend')).to.be.null;
        expect(el.querySelector('.graphs')).to.be.null;
        expect(el.querySelector('litter-robot-pet-graph')).to.be.null;
      }
    });

    it.each([true, false])(
      'keeps explicit weight sensors together in order with collapsed %s',
      async (collapsed) => {
        const scale = 'sensor.scale';
        const home = house();
        home.states[scale] = createState(scale, '4', {
          friendly_name: 'Scale',
        });
        card.setConfig({
          device_id: ROBOT,
          details: 'expanded',
          visits: { presentation: 'off' },
          weight: {
            entities: ['sensor.bo_weight', scale, 'sensor.ada_weight'],
            collapsed,
          },
        });
        card.hass = {
          ...baseHass,
          ...home,
          callWS: vi.fn().mockResolvedValue({}),
        } as HomeAssistant;
        const host = await fixture('<div></div>');
        host.append(card);
        await card.updateComplete;
        const list = card.shadowRoot!.querySelector('litter-robot-pet-states')!;
        const trend = card.shadowRoot!.querySelector('litter-robot-pet-trend')!;
        await list.updateComplete;
        await trend.updateComplete;
        expect(
          list.shadowRoot!.querySelector('litter-robot-pet-week'),
        ).toBeNull();
        if (collapsed) trend.shadowRoot!.querySelector('button')!.click();
        const labels = () =>
          Array.from(
            trend.shadowRoot!.querySelectorAll('.name > span:last-child'),
            (el) => el.textContent,
          );
        await waitUntil(() => labels().length > 0);
        expect(labels()).toEqual(['Bo', 'Scale', 'Ada']);
      },
    );

    it('keeps automatic trends still when only the drawer changes', async () => {
      const home = {
        ...baseHass,
        ...house(),
        callWS: vi.fn().mockResolvedValue({}),
      } as HomeAssistant;
      card.setConfig({
        device_id: ROBOT,
        details: 'expanded',
        weight: { entities: [] },
      });
      card.hass = home;
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const list = card.shadowRoot!.querySelector('litter-robot-pet-states')!;
      await waitUntil(
        () =>
          list.shadowRoot!.querySelectorAll('litter-robot-pet-week').length ===
          2,
      );
      await new Promise((resolve) => setImmediate(resolve));
      const redraw = vi.spyOn(list, 'render');
      const drawer = 'sensor.laundry_waste_drawer';
      card.hass = {
        ...home,
        states: { ...home.states, [drawer]: createState(drawer, '39') },
      };
      await card.updateComplete;
      await list.updateComplete;
      expect(redraw).not.toHaveBeenCalled();
    });

    it('should render both graphs independently', async () => {
      card.setConfig({
        ...mockConfig,
        weight: { presentation: 'off' },
        visits: { presentation: 'history' },
      });
      card.hass = registered({}, [cat]);
      const el = await fixture(card.render() as TemplateResult);
      const graphs = graphsIn(el);
      expect(graphs.map((graph) => graph.metric)).to.deep.equal(['visits']);
      expect(graphs[0]!.type).to.equal('history');
    });

    it('should list pets under the hero when pets exist', async () => {
      const pets = [{ id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' }];
      card.hass = registered({}, pets);

      const el = await fixture(card.render() as TemplateResult);
      const tiles = el.querySelector(
        '.pets litter-robot-pet-states',
      ) as HTMLElement & { pets?: unknown };
      expect(tiles).to.exist;
      expect(tiles.pets).to.deep.equal(pets);
    });

    it('should not render the pets section when no pets are reported', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('litter-robot-pet-states')).to.be.null;
      expect(el.querySelector('litter-robot-visit-log')).to.exist;
    });

    it('can hide the pet list while the default trends still follow the pets', async () => {
      card.setConfig({ ...mockConfig, show_pets: false });
      card.hass = registered({}, [
        { id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' },
      ]);

      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('litter-robot-pet-trend')?.metric).to.equal(
        'weight',
      );
      expect(el.querySelector('litter-robot-pet-states')).to.be.null;
      expect(el.querySelector('litter-robot-visit-log')).to.exist;
    });

    it('should keep pets, graphs and stats behind a closed Details row by default', async () => {
      card.setConfig({ device_id: 'lr-1' });
      card.hass = registered({}, [
        { id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' },
      ]);

      const el = await fixture(card.render() as TemplateResult);
      const toggle = el.querySelector('.details-toggle');
      expect(toggle?.getAttribute('aria-expanded')).to.equal('false');
      expect(el.querySelector('.details-body')).to.be.null;
      expect(el.querySelector('litter-robot-stats')).to.be.null;
      // the glance content stays on the card face
      expect(el.querySelector('.hero litter-robot-status-panel')).to.exist;
    });

    it('reads the robot history on demand and restores focus when the sheet closes', async () => {
      const callWS = vi.fn().mockResolvedValue({});
      card.setConfig({ device_id: 'lr-1', show_pets: false, details: 'sheet' });
      card.hass = { ...mockHass, callWS };
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const root = card.shadowRoot!;
      const trigger = root.querySelector<HTMLButtonElement>('.details-toggle')!;
      expect(trigger.textContent?.trim()).to.equal('Activity');
      expect(trigger.getAttribute('aria-haspopup')).to.equal('dialog');
      expect(callWS).not.toHaveBeenCalled();
      trigger.focus();
      trigger.click();
      await card.updateComplete;
      const panel = root.querySelector('litter-robot-activity-panel')!;
      await panel.updateComplete;
      const sheet = root.querySelector('litter-robot-controls-sheet')!;
      await sheet.updateComplete;
      expect(sheet.shadowRoot!.querySelector('dialog')?.open).to.be.true;
      expect(callWS.mock.calls[0]![0].entity_ids).to.deep.equal([
        'sensor.lr_status',
      ]);
      expect(root.querySelector('litter-robot-pet-states')).to.be.null;
      const close =
        panel.shadowRoot!.querySelector<HTMLButtonElement>('.panel-close')!;
      expect(close.getAttribute('aria-label')).to.equal('Close Activity');
      close.click();
      await card.updateComplete;
      expect(root.querySelector('litter-robot-activity-panel')).to.be.null;
      expect(root.activeElement).to.equal(trigger);
      expect(trigger.getAttribute('aria-expanded')).to.equal('false');
    });

    it('does not reopen a sheet when its last section returns', async () => {
      const config: Config = {
        device_id: 'lr-1',
        show_pets: false,
        details: 'sheet',
      };
      card.setConfig(config);
      card.hass = { ...mockHass, callWS: vi.fn().mockResolvedValue({}) };
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const root = card.shadowRoot!;
      root.querySelector<HTMLButtonElement>('.details-toggle')!.click();
      await card.updateComplete;
      expect(root.querySelector('litter-robot-activity-panel')).to.exist;
      card.setConfig({ ...config, show_activity: false });
      await card.updateComplete;
      expect(root.querySelector('.details')).to.be.null;
      card.setConfig(config);
      await card.updateComplete;
      expect(root.querySelector('litter-robot-activity-panel')).to.be.null;
      expect(
        root.querySelector('.details-toggle')?.getAttribute('aria-expanded'),
      ).to.equal('false');
    });

    it('hides the log independently of the pets and removes an empty details row', async () => {
      const callWS = vi.fn().mockResolvedValue({});
      card.hass = {
        ...registered({}, [{ id: 'p', name: 'Ada', visits: 'sensor.ada' }]),
        callWS,
      };
      const config: Config = {
        device_id: 'lr-1',
        details: 'expanded',
        show_activity: false,
        visits: { presentation: 'off' },
      };
      card.setConfig(config);
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const root = card.shadowRoot!;
      expect(root.querySelector('litter-robot-visit-log')).to.be.null;
      expect(root.querySelector('litter-robot-pet-states')).to.exist;
      expect(
        root.querySelector('.details-toggle')?.textContent?.trim(),
      ).to.equal('Details');
      expect(callWS).not.toHaveBeenCalled();
      card.setConfig({ ...config, show_pets: false });
      await card.updateComplete;
      expect(root.querySelector('.details')).to.be.null;
    });

    it('ticks only while the estimate has time left, then shows the due filter without a new hass', async () => {
      const host = await fixture('<div></div>');
      vi.useFakeTimers({
        now: Date.parse('2026-12-14T12:00:00Z'),
        toFake: ['Date', 'setTimeout', 'clearTimeout'],
      });
      try {
        const hass = registered({
          cycle_delay: 'select.delay',
          next_filter_replacement: 'sensor.filter',
        });
        const status = hass.states['sensor.lr_status']!;
        const at = (minutes: number) =>
          new Date(Date.now() + minutes * 60_000).toISOString();
        card.setConfig({ device_id: 'lr-1', layout: 'compact' });
        card.hass = {
          ...hass,
          language: 'en',
          states: {
            ...hass.states,
            'sensor.lr_status': {
              ...status,
              state: 'cst',
              last_changed: at(-5),
            },
            'select.delay': {
              ...status,
              entity_id: 'select.delay',
              state: '7',
              last_changed: at(-10),
            },
            'sensor.filter': {
              ...status,
              entity_id: 'sensor.filter',
              state: at(3),
            },
          },
        };
        host.append(card);
        await card.updateComplete;
        const words = () =>
          card
            .shadowRoot!.querySelector('[data-chip=status]')
            ?.textContent?.trim();
        expect(words()).to.equal('Cleaning in about 2 min');
        await vi.advanceTimersByTimeAsync(60_000);
        expect(words()).to.equal('Cleaning in about 1 min');
        await vi.advanceTimersByTimeAsync(60_000);
        expect(words()).to.equal('Waiting to clean');
        expect(card.shadowRoot!.querySelector('[data-chip=filter]')).to.be.null;
        await vi.advanceTimersByTimeAsync(60_000);
        expect(card.shadowRoot!.querySelector('[data-chip=filter]')).to.exist;
        card.remove();
        // Let jsdom finish its focus check on the next rendering frame.
        await vi.advanceTimersByTimeAsync(1000 / 60);
        expect(vi.getTimerCount()).to.equal(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('opens pets and stats under the activity heading by default on desktop', async () => {
      card.setConfig({
        device_id: 'lr-1',
        stats: ['status_changed'],
      });
      card.hass = registered({}, [
        { id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' },
      ]);

      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const root = card.shadowRoot!;
      const section = root.querySelector('section.details')!;
      const toggle = section.querySelector<HTMLButtonElement>('h3 button')!;
      toggle.click();
      await card.updateComplete;
      expect(toggle.getAttribute('aria-expanded')).to.equal('true');
      const label = root.getElementById(
        section.getAttribute('aria-labelledby')!,
      );
      expect(label?.textContent?.trim()).to.equal('Activity & details');
      const body = root.getElementById(toggle.getAttribute('aria-controls')!)!;
      expect(body.querySelector('h4')?.textContent).to.equal('Pets');
      expect(body.querySelector('litter-robot-stats')).to.exist;
      toggle.click();
      await card.updateComplete;
      expect(body.hidden).to.be.true;
    });

    it('keeps a manual disclosure through unrelated changes and follows an edited starting state', async () => {
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const toggle = () =>
        card.shadowRoot!.querySelector<HTMLButtonElement>('.details-toggle')!;
      toggle().click();
      await card.updateComplete;
      card.setConfig({ ...mockConfig, title: '   ' });
      await card.updateComplete;
      expect(
        card.shadowRoot!.querySelector('.card-title')?.textContent,
      ).to.equal('Living Room LR');
      expect(toggle().getAttribute('aria-expanded')).to.equal('false');
      card.setConfig({ ...mockConfig, details: 'collapsed' });
      await card.updateComplete;
      card.setConfig(mockConfig);
      await card.updateComplete;
      expect(toggle().getAttribute('aria-expanded')).to.equal('true');
    });

    it('leaves no blank gauges, settings button or stats section while readings are missing', async () => {
      const host = await fixture('<div></div>');
      host.append(card);
      const home = registered({ reset: null });
      card.setConfig({
        ...mockConfig,
        show_pets: false,
        stats: ['litter_level'],
      });
      card.hass = { ...home, states: {} };
      await card.updateComplete;
      const root = card.shadowRoot!;
      expect(root.querySelector('litter-robot-levels')).to.be.null;
      expect(root.querySelector('.details-toggle')).to.be.null;
      expect(root.querySelector('litter-robot-controls-entity')).to.be.null;
      card.hass = {
        ...home,
        states: { 'sensor.waste': home.states['sensor.waste']! },
      };
      await card.updateComplete;
      expect(root.querySelector('.hero')?.getAttribute('data-gauges')).to.equal(
        '1',
      );
      expect(
        root
          .querySelector('litter-robot-levels')
          ?.shadowRoot?.querySelectorAll('litter-robot-gauge'),
      ).to.have.length(1);
      card.hass = home;
      await card.updateComplete;
      expect(root.querySelector('.hero')?.getAttribute('data-gauges')).to.equal(
        '2',
      );
      expect(root.querySelector('litter-robot-stats')).to.exist;
    });

    it('should render the level meters inside the hero', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.hero litter-robot-levels')).to.exist;
    });

    const levelsLayout = (el: Element) =>
      el.querySelector<HTMLElementTagNameMap['litter-robot-levels']>(
        'litter-robot-levels',
      )!.layout;

    describe('the status line', () => {
      const render = async (
        duty: Partial<DutyReport>,
        states: Record<string, string>,
        config: Partial<SingleConfig> = {},
      ) => {
        card.setConfig({ ...mockConfig, ...config });
        const template = mockHass.states['sensor.lr_status']!;
        const host = await fixture('<div></div>');
        host.append(card);
        card.hass = {
          ...registered(duty),
          states: Object.fromEntries(
            Object.entries({ 'sensor.lr_status': 'rdy', ...states }).map(
              ([id, state]) => [id, { ...template, entity_id: id, state }],
            ),
          ),
        } as unknown as HomeAssistant;
        await card.updateComplete;
        return card.shadowRoot!.querySelector('.card-title-status')!;
      };
      const text = (el: Element | null) =>
        el?.textContent?.replace(/\s+/g, ' ').trim();
      const kinds = (status: Element) =>
        Array.from(status.querySelectorAll<HTMLElement>('.chip'), (chip) =>
          chip.getAttribute('data-chip'),
        );

      it('draws each chip in its order, each opening its own entity', async () => {
        const status = await render(
          {
            drawer_removed: 'binary_sensor.drawer',
            hopper_status: 'sensor.hopper',
          },
          {
            'sensor.lr_status': 'ccp',
            'binary_sensor.drawer': 'on',
            'sensor.hopper': 'Empty',
            'input_boolean.clean': 'on',
          },
          { cleaning_entity: 'input_boolean.clean' },
        );
        expect(kinds(status)).to.deep.equal([
          'alert',
          'status',
          'hopper',
          'cleaning',
        ]);
        const alert = status.querySelector<HTMLElement>('[data-chip=alert]')!;
        expect(alert.classList.contains('attention')).to.be.true;
        expect(alert.title).to.equal('Show more info: drawer');
        expect(
          alert.querySelector('.chip-sign')?.getAttribute('data-severity'),
        ).to.equal('warning');
        expect(
          status
            .querySelector('[data-chip=cleaning] ha-icon')
            ?.getAttribute('icon'),
        ).to.equal('mdi:broom');

        const opened = vi.spyOn(card, 'dispatchEvent').mockReturnValue(true);
        status.querySelector<HTMLElement>('[data-chip=hopper]')!.click();
        expect(opened.mock.calls[0]![0]).to.include({
          type: 'hass-more-info',
        });
        expect((opened.mock.calls[0]![0] as CustomEvent).detail).to.deep.equal({
          entityId: 'sensor.hopper',
        });
      });

      it('keeps the last seen time with its caption in the offline button', async () => {
        const status = await render(
          { online: 'binary_sensor.online', last_seen: 'sensor.last_seen' },
          {
            'binary_sensor.online': 'off',
            'sensor.last_seen': '2026-12-09T08:00:00+00:00',
          },
        );
        const offline = status.querySelector('[data-chip=offline]')!;
        const time = offline.querySelector(
          '.chip-detail hui-timestamp-display',
        ) as HTMLElement & { ts: Date };
        expect(time.ts.toISOString()).to.equal('2026-12-09T08:00:00.000Z');
        expect(time.getAttribute('format')).to.equal('relative');
        expect(time.hasAttribute('capitalize')).to.be.false;
        expect(text(offline.querySelector('.chip-label'))).to.equal('Offline');
        expect(text(offline.querySelector('.chip-detail'))).to.match(
          /^Last seen/,
        );
        expect(text(status.querySelector('.status-advice'))).to.equal(
          'Check its power and Wi\u2011Fi.',
        );
      });

      for (const picture of ['none', 'small'] as const) {
        it(`keeps advice in the Compact status tooltip and description with picture: ${picture}`, async () => {
          const status = await render(
            {},
            { 'sensor.lr_status': 'p' },
            { layout: 'compact', picture },
          );
          const paused = status.querySelector('[data-chip=status]')!;
          expect(status.querySelector('.status-advice')).to.be.null;
          expect(paused.getAttribute('title')).to.include('Press Cycle');
          expect(paused.getAttribute('aria-description')).to.equal(
            paused.getAttribute('title'),
          );
          expect(status.querySelector('hui-timestamp-display')).to.be.null;
          expect(status.querySelector('.chip-detail')).to.be.null;
        });
      }

      it('draws the advice again as a band under the levels, beside a large or medium picture only', async () => {
        const band = () =>
          card.shadowRoot!.querySelector('.hero > .advice-band');
        await render({}, { 'sensor.lr_status': 'pd' });
        expect(text(band())).to.contain('unplug the robot');
        // apart from its status, it carries that status's sign and not its words
        expect(band()!.querySelector('.chip-sign')).to.exist;
        expect(text(band())).not.to.contain('Pinch detected');
        await render({}, { 'sensor.lr_status': 'pd' }, { picture: 'medium' });
        expect(band()).to.exist;
        // a thumbnail has no tall picture to keep clear of, and a calm robot no advice
        await render({}, { 'sensor.lr_status': 'pd' }, { picture: 'small' });
        expect(band()).to.be.null;
        await render({}, { 'sensor.lr_status': 'rdy' });
        expect(band()).to.be.null;
      });

      it('gives the next step and the matching article under the status', async () => {
        const status = await render(
          { serial_number: 'LR5-123', model: 'Litter-Robot 5 Pro' },
          { 'sensor.lr_status': 'otf' },
        );
        const advice = status.querySelector(
          '[data-chip=status] + .status-advice',
        )!;
        expect(text(advice)).to.contain('excess litter or a blockage');
        expect(advice.querySelector('a')!.getAttribute('href')).to.equal(
          'https://www.litter-robot.com/support/article/litter-robot-5-overloaded-globe/',
        );
      });

      it('draws again as the alerts come and go', async () => {
        const duty = {
          drawer_removed: 'binary_sensor.drawer',
          laser_dirty: 'binary_sensor.laser',
        };
        const alerts = async (drawer: string, laser: string) => {
          const status = await render(duty, {
            'binary_sensor.drawer': drawer,
            'binary_sensor.laser': laser,
          });
          return kinds(status);
        };
        expect(await alerts('on', 'on')).to.deep.equal(['alert', 'alert']);
        expect(await alerts('off', 'on')).to.deep.equal(['alert']);
        expect(await alerts('off', 'off')).to.deep.equal(['status']);
      });
    });

    it('should pass litter_box vacuum entity to the status panel', async () => {
      card.hass = registered({ litter_box: 'vacuum.r2_poop2_litter_box' });
      const el = await fixture(card.render() as TemplateResult);
      const panel = el.querySelector(
        'litter-robot-status-panel',
      ) as HTMLElementTagNameMap['litter-robot-status-panel'];
      expect(panel.duty.litter_box).to.equal('vacuum.r2_poop2_litter_box');
    });

    it('keeps the last confirmed hopper on the same robot through an unavailable reading', async () => {
      const id = 'binary_sensor.fitted';
      mockHass = registered(
        { model: 'Litter-Robot 5', hopper_connected: id },
        [],
        {
          second: {
            name: 'Second',
            model: 'Litter-Robot 4',
            hopper_connected: 'binary_sensor.other',
          },
        },
      );
      card.hass = mockHass;
      const still = async () =>
        (await fixture(card.render() as TemplateResult))
          .querySelector('.robot-image-stack img')
          ?.getAttribute('src');
      const reading = (value: string) => {
        card.hass = {
          ...mockHass,
          states: {
            ...mockHass.states,
            [id]: createState(id, value),
          },
        };
      };
      expect(await still()).to.equal(ROBOT_IMAGES['lr5-white']);
      reading('on');
      expect(await still()).to.equal(FITTED_IMAGES['lr5-white']);
      reading('unavailable');
      expect(await still()).to.equal(FITTED_IMAGES['lr5-white']);
      reading('off');
      expect(await still()).to.equal(ROBOT_IMAGES['lr5-white']);
      reading('on');
      card.setConfig({ ...mockConfig, device_id: 'second' });
      expect(await still()).to.equal(ROBOT_IMAGES['lr4-white']);
    });

    it('draws an installed hopper on a compact photo even without entities', async () => {
      card.setConfig({
        ...mockConfig,
        layout: 'compact',
        picture: 'small',
        hopper_artwork: 'installed',
      });
      card.hass = registered({ model: 'Litter-Robot 4' });
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.compact-image img')?.getAttribute('src'),
      ).to.equal(FITTED_IMAGES['lr4-white']);
      expect(el.querySelector('[data-chip=hopper]')).to.be.null;
    });

    it('can hide the physical hopper in the photo while a real empty hopper reports its status', async () => {
      card.setConfig({ ...mockConfig, hopper_artwork: 'none' });
      const hass = registered({
        model: 'Litter-Robot 5',
        hopper_status: 'sensor.hopper',
      });
      card.hass = {
        ...hass,
        states: {
          ...hass.states,
          'sensor.hopper': {
            ...hass.states['sensor.lr_status']!,
            entity_id: 'sensor.hopper',
            state: 'empty',
          },
        },
      };
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.robot-image-stack img')?.getAttribute('src'),
      ).to.equal(ROBOT_IMAGES['lr5-white']);
      expect(el.querySelector('[data-chip=hopper]')).to.exist;
      card.setConfig(mockConfig);
      const auto = await fixture(card.render() as TemplateResult);
      expect(
        auto.querySelector('.robot-image-stack img')?.getAttribute('src'),
      ).to.equal(FITTED_IMAGES['lr5-white']);
    });

    it('draws a large picture small on the compact card, and none by default', async () => {
      card.setConfig({ ...mockConfig, layout: 'compact', picture: 'large' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.compact-image img')).to.exist;
      expect(el.querySelector('.hero.side')).to.be.null;
      card.setConfig({ ...mockConfig, layout: 'compact' });
      const plain = await fixture(card.render() as TemplateResult);
      expect(plain.querySelector('.compact-image')).to.be.null;
    });

    it('marks the card with the main button style it was asked for', async () => {
      card.setConfig({ ...mockConfig });
      card.hass = mockHass;
      const tinted = await fixture(card.render() as TemplateResult);
      expect(tinted.getAttribute('data-buttons')).to.equal('tinted');
      card.setConfig({ ...mockConfig, button_style: 'filled' });
      const filled = await fixture(card.render() as TemplateResult);
      expect(filled.getAttribute('data-buttons')).to.equal('filled');
    });

    it('gives a large picture the side of the card and stacks the levels', async () => {
      card.setConfig({ ...mockConfig });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      // large, and on the left, unless told otherwise
      expect(el.querySelector('.hero.side.start')).to.exist;
      card.setConfig({
        ...mockConfig,
        picture: 'large',
        picture_side: 'end',
      });
      const right = await fixture(card.render() as TemplateResult);
      expect(right.querySelector('.hero.side.end')).to.exist;
      // the levels are arranged as the view says (view.spec.ts)
      expect(levelsLayout(el)).to.equal('stacked');

      // a thumbnail keeps the levels side by side
      card.setConfig({ ...mockConfig, picture: 'small' });
      const small = await fixture(card.render() as TemplateResult);
      expect(small.querySelector('.hero.side')).to.be.null;
      expect(small.querySelector('.robot-image-stack')).to.exist;

      // with no picture to enlarge, the card is laid out as usual
      card.setConfig({ ...mockConfig, picture: 'none' });
      const plain = await fixture(card.render() as TemplateResult);
      expect(plain.querySelector('.hero.side')).to.be.null;
    });

    it('should use title from config when set', async () => {
      card.setConfig({ ...mockConfig, title: 'Custom' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.card-title')?.textContent).to.equal('Custom');
    });

    it('should not render controls menu when no control entities are configured', async () => {
      card.hass = registered({ reset: null });
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('litter-robot-controls-entity')).to.be.null;
    });

    it('keeps the details row to its label, with no visit count beside it', async () => {
      card.setConfig({ device_id: 'lr-1' });
      document.body.append(card);
      try {
        const hass = registered({}, [
          { id: 'pet-bao', name: 'Bao', visits: 'sensor.bao_today' },
        ]);
        card.hass = {
          ...hass,
          states: {
            ...hass.states,
            'sensor.bao_today': {
              ...mockHass.states['sensor.lr_status']!,
              state: '4',
            },
          },
        };
        await card.updateComplete;
        const closed = card.shadowRoot!.querySelector('.details-toggle')!;
        expect(closed.textContent?.trim()).to.equal('Activity & details');
        expect(closed.hasAttribute('aria-haspopup')).to.be.false;
        expect(card.shadowRoot!.querySelector('litter-robot-controls-sheet')).to
          .be.null;
      } finally {
        card.remove();
      }
    });

    it('puts the settings close target where the trigger was', async () => {
      document.body.append(card);
      try {
        await card.updateComplete;
        card
          .shadowRoot!.querySelector('litter-robot-controls-entity')!
          .shadowRoot!.querySelector('button')!
          .click();
        await card.updateComplete;
        // the panel covers the card, and the card's styles set its close
        // button as far from the side as the trigger is from the top
        expect(
          card.shadowRoot!.querySelector(
            'ha-card > litter-robot-controls-entity[panel]',
          ),
        ).to.exist;
        expect(styles.cssText).to.include(
          '--_lr-controls-end: var(--_lr-controls-top)',
        );
      } finally {
        card.remove();
      }
    });

    for (const layout of ['full', 'compact', 'compact with photo'] as const) {
      it(`opens settings on the same ${layout} card and restores focus when closed`, async () => {
        if (layout !== 'full')
          card.setConfig({
            ...mockConfig,
            layout: 'compact',
            show_controls: true,
            picture: layout === 'compact' ? 'none' : 'small',
          });
        card.hass = registered({
          globe_light: 'select.lr_globe_light',
          brightness_level: 'select.lr_panel_brightness',
        });
        document.body.append(card);
        try {
          await card.updateComplete;
          const surface = card.shadowRoot!.querySelector('ha-card')!;
          const face = surface.querySelector('.card-face')!;
          const opener = face.querySelector('litter-robot-controls-entity')!;
          const trigger =
            opener.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
          trigger.click();
          await card.updateComplete;
          const panel = surface.querySelector<
            HTMLElementTagNameMap['litter-robot-controls-entity']
          >('litter-robot-controls-entity[panel]')!;
          await panel.updateComplete;
          expect(panel.parentElement).to.equal(surface);
          expect(face.hasAttribute('inert')).to.be.true;
          expect(trigger.getAttribute('aria-expanded')).to.equal('true');
          const close =
            panel.shadowRoot!.querySelector<HTMLButtonElement>('.panel-close')!;
          expect(panel.shadowRoot!.activeElement).to.equal(close);
          expect(
            Array.from(
              panel.shadowRoot!.querySelectorAll(
                'litter-robot-controls-entity-row',
              ),
              (row) => row.entity,
            ),
          ).to.deep.equal([
            'select.lr_globe_light',
            'select.lr_panel_brightness',
          ]);
          if (layout === 'full') {
            close.dispatchEvent(
              new window.KeyboardEvent('keydown', {
                key: 'Escape',
                bubbles: true,
                composed: true,
                cancelable: true,
              }),
            );
          } else close.click();
          await card.updateComplete;
          expect(surface.querySelector('[panel]')).to.be.null;
          expect(face.hasAttribute('inert')).to.be.false;
          expect(opener.shadowRoot!.activeElement).to.equal(trigger);
        } finally {
          card.remove();
        }
      });
    }

    it('closes the panel when the last live setting disappears and stays closed when it returns', async () => {
      const id = 'sensor.filter_due';
      const missing = registered({ reset: null, next_filter_replacement: id });
      const live = {
        ...missing,
        states: { ...missing.states, [id]: createState(id, '2027-01-03') },
      };
      card.hass = live;
      document.body.append(card);
      try {
        await card.updateComplete;
        const root = card.shadowRoot!;
        const trigger = () =>
          root
            .querySelector('litter-robot-controls-entity')
            ?.shadowRoot?.querySelector('button');
        trigger()!.click();
        await card.updateComplete;
        expect(root.querySelector('litter-robot-controls-entity[panel]')).to
          .exist;

        card.hass = missing;
        await card.updateComplete;
        expect(root.querySelector('litter-robot-controls-entity')).to.be.null;
        expect(root.querySelector('.card-face')!.hasAttribute('inert')).to.be
          .false;

        card.hass = live;
        await card.updateComplete;
        expect(trigger()?.getAttribute('aria-expanded')).to.equal('false');
        expect(root.querySelector('litter-robot-controls-entity[panel]')).to.be
          .null;
      } finally {
        card.remove();
      }
    });

    it('closes settings the card stops showing, and they do not come back open', async () => {
      card.hass = registered({ globe_light: 'select.lr_globe_light' });
      document.body.append(card);
      try {
        await card.updateComplete;
        const open = () =>
          card.shadowRoot!.querySelector('litter-robot-controls-entity[panel]');
        card
          .shadowRoot!.querySelector('litter-robot-controls-entity')!
          .shadowRoot!.querySelector('button')!
          .click();
        await card.updateComplete;
        expect(open()).to.exist;

        card.setConfig({
          ...mockConfig,
          layout: 'compact',
          show_controls: false,
        });
        await card.updateComplete;
        expect(open()).to.be.null;
        card.setConfig(mockConfig);
        await card.updateComplete;
        expect(open()).to.be.null;
        expect(
          card.shadowRoot!.querySelector('.card-face')!.hasAttribute('inert'),
        ).to.be.false;
      } finally {
        card.remove();
      }
    });

    it('opens settings in a popover over the page when asked to, leaving the card as it is', async () => {
      card.setConfig({
        ...mockConfig,
        controls_style: 'popup',
        title: 'Laundry',
      });
      card.hass = registered({
        globe_light: 'select.lr_globe_light',
        brightness_level: 'select.lr_panel_brightness',
      });
      document.body.append(card);
      try {
        await card.updateComplete;
        const surface = card.shadowRoot!.querySelector('ha-card')!;
        const face = surface.querySelector('.card-face')!;
        const opener = face.querySelector('litter-robot-controls-entity')!;
        const trigger =
          opener.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
        trigger.click();
        await card.updateComplete;

        const sheet = surface.querySelector('litter-robot-controls-sheet')!;
        await sheet.updateComplete;
        expect(sheet.anchor).to.equal(opener);
        expect(sheet.mode).to.equal('popup');
        expect(sheet.shadowRoot!.querySelector('dialog')!.open).to.be.true;
        expect(trigger.getAttribute('aria-label')).to.equal(
          'Device controls for Laundry',
        );
        expect(
          sheet.shadowRoot!.querySelector('dialog')!.getAttribute('aria-label'),
        ).to.equal(trigger.getAttribute('aria-label'));
        const panel = sheet.querySelector<
          HTMLElementTagNameMap['litter-robot-controls-entity']
        >('litter-robot-controls-entity[panel]')!;
        await panel.updateComplete;
        expect(face.hasAttribute('inert')).to.be.false;
        expect(surface.hasAttribute('data-controls-open')).to.be.false;
        expect(trigger.getAttribute('aria-expanded')).to.equal('true');

        panel
          .shadowRoot!.querySelector<HTMLButtonElement>('.panel-close')!
          .click();
        await card.updateComplete;
        await card.updateComplete;
        expect(surface.querySelector('litter-robot-controls-sheet')).to.be.null;
        expect(opener.shadowRoot!.activeElement).to.equal(trigger);
      } finally {
        card.remove();
      }
    });
  });

  describe('redrawing', () => {
    const stateOf = (state: string) => ({ state, attributes: {} });
    const redrawsFor = (id: string) => {
      const update = vi
        .spyOn(card, 'requestUpdate')
        .mockImplementation(() => {});
      try {
        card.hass = {
          ...mockHass,
          states: { ...mockHass.states, [id]: stateOf('changed') },
        } as unknown as HomeAssistant;
        return update.mock.calls.length > 0;
      } finally {
        update.mockRestore();
      }
    };

    // the parts draw from the `hass` the card hands them when it draws, so
    // the card draws again for every entity any of them reads
    it('draws again for the robot, its pets, their graphs and the cleaning badge', () => {
      card.setConfig({
        ...mockConfig,
        cleaning_entity: 'input_boolean.needs_cleaning',
        weight: { presentation: 'trend', entities: ['sensor.scale'] },
      });
      mockHass = registered({}, [
        {
          id: 'pet-1',
          name: 'Cat',
          weight: 'sensor.cat_weight',
          visits: 'sensor.cat_visits',
          image: 'image.cat',
        },
      ]);
      card.hass = mockHass;
      for (const id of [
        'sensor.waste',
        'sensor.lr_status',
        'sensor.cat_weight',
        'sensor.cat_visits',
        'image.cat',
        'sensor.scale',
        'input_boolean.needs_cleaning',
      ]) {
        expect(redrawsFor(id), id).to.be.true;
      }
    });

    it('does not draw again for an entity nothing on it reads', () => {
      expect(redrawsFor('light.kitchen')).to.be.false;
    });
  });

  describe('getConfigElement()', () => {
    it('should return a litter-robot-card-editor element', async () => {
      const el = await LitterRobotCard.getConfigElement();
      expect(el?.localName).to.equal('litter-robot-card-editor');
      expect(el).to.have.property('setConfig');
    });
  });

  describe('size', () => {
    it('refuses a configuration it cannot draw', () => {
      expect(() =>
        card.setConfig({ device_id: 'lr-1', color: 'pink' } as never),
      ).to.throw('The setting color');
    });

    it('estimates a masonry height from the layout', () => {
      card.setConfig({ device_id: 'lr-1' });
      expect(card.getCardSize()).to.equal(6);
      card.setConfig({ device_id: 'lr-1', details: 'expanded' });
      expect(card.getCardSize()).to.equal(10);
      card.setConfig({ device_id: 'lr-1', picture: 'none' });
      expect(card.getCardSize()).to.equal(4);
      card.setConfig({ device_id: 'lr-1', layout: 'compact' });
      expect(card.getCardSize()).to.equal(2);
      const robots = [{ device_id: 'lr-1' }, { device_id: 'lr-2' }];
      card.setConfig({ robots });
      expect(card.getCardSize()).to.equal(7);
      card.setConfig({ robots, details: 'expanded', show_actions: true });
      expect(card.getCardSize()).to.equal(14);
      card.setConfig({ robots, layout: 'compact' });
      expect(card.getCardSize()).to.equal(6);
      card.setConfig({
        device_id: 'lr-1',
        layout: 'compact',
        show_actions: true,
      });
      expect(card.getCardSize()).to.equal(3);
    });

    it('takes a section\u2019s width and its own height', () => {
      expect(card.getGridOptions()).to.deep.equal({
        columns: 12,
        min_columns: 6,
        rows: 'auto',
      });
    });
  });

  describe('getStubConfig()', () => {
    it('should return device_id for a Litter Robot device when present', async () => {
      const config = await LitterRobotCard.getStubConfig(mockHass);
      expect(config.device_id).to.equal('lr_found');
    });

    it('prefers a second robot when the first already has a reading on the dashboard', () => {
      const first = mockHass.devices['lr_found']!;
      const hass = {
        ...mockHass,
        devices: { ...mockHass.devices, second: { ...first, id: 'second' } },
        entities: {
          'sensor.drawer': {
            entity_id: 'sensor.drawer',
            device_id: first.id,
            platform: 'litterrobot',
          },
          'sensor.one': {
            entity_id: 'sensor.one',
            device_id: first.id,
            platform: 'litterrobot',
          },
          'sensor.two': {
            entity_id: 'sensor.two',
            device_id: 'second',
            platform: 'litterrobot',
          },
        },
      };
      expect(
        LitterRobotCard.getStubConfig(
          hass,
          ['sensor.one', 'sensor.two'],
          ['sensor.drawer'],
        ),
      ).toEqual({ device_id: 'second' });
      expect(LitterRobotCard.getStubConfig(hass)).toEqual({
        device_id: first.id,
      });
    });

    it('should return empty device_id when no Litter Robot device exists', async () => {
      const hassNoLr = {
        devices: {
          other: {
            id: 'other',
            identifiers: [['other', 'x']] as [string, string][],
          },
        },
      } as unknown as HomeAssistant;
      const config = await LitterRobotCard.getStubConfig(hassNoLr);
      expect(config.device_id).to.equal('');
    });
  });
});
