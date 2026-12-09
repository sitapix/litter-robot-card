import { chipStyles } from '@cards/components/chip-styles';
import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { LitterRobotCard } from '@cards/robot/card';
import { styles } from '@cards/robot/styles';
import * as herdModule from '@delegates/utils/herd-kitties';
import * as scoopModule from '@delegates/utils/scoop-droppings';
import type { CardHelpers } from '@hass/helpers/card-helpers';
import * as cardHelpersModule from '@hass/helpers/card-helpers';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { Config } from '@type/config';
import type { DutyReport } from '@type/types';
import { expect } from 'chai';
import { type TemplateResult } from 'lit';
import { stub } from 'sinon';

describe('card.ts', () => {
  let card: LitterRobotCard;
  let mockHass: HomeAssistant;
  let mockConfig: Config;
  let mockDuty: DutyReport;
  let scoopStub: sinon.SinonStub;
  let herdStub: sinon.SinonStub;
  let resolveCardHelpersStub: sinon.SinonStub;

  beforeEach(() => {
    cardHelpersModule.resetCardHelpersForTests();
    scoopStub = stub(scoopModule, 'scoopDroppings');
    herdStub = stub(herdModule, 'herdKitties').returns([]);

    // most tests look inside the details, so start with them open
    mockConfig = { device_id: 'lr-1', details: 'expanded' };
    mockDuty = {
      name: 'Living Room LR',
      waste_drawer: 'sensor.waste',
      litter_level: 'sensor.litter',
      reset: 'button.lr_reset',
      litter_box: 'vacuum.lr_box',
      status: 'sensor.lr_status',
    };

    mockHass = {
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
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
        'sensor.lr_status': {
          entity_id: 'sensor.lr_status',
          state: 'ccp',
          attributes: {},
          last_changed: '2024-06-01T10:00:00+00:00',
        },
      },
    } as unknown as HomeAssistant;

    resolveCardHelpersStub = stub(cardHelpersModule, 'resolveCardHelpers');

    scoopStub.returns(mockDuty);

    if (!customElements.get('litter-robot-card')) {
      customElements.define('litter-robot-card', LitterRobotCard);
    }

    card = new LitterRobotCard();
    card.setConfig(mockConfig);
    card.hass = mockHass;
  });

  afterEach(() => {
    resolveCardHelpersStub.restore();
    scoopStub.restore();
    herdStub.restore();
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
    it('should call scoopDroppings with hass and config', () => {
      expect(scoopStub.calledWith(mockHass, card['_config'])).to.be.true;
    });

    it('should not update duty when scoopDroppings returns the same data', () => {
      const first = card['_duty'];
      card.hass = mockHass;
      expect(card['_duty']).to.equal(first);
    });
  });

  describe('styles', () => {
    it('should return expected styles', () => {
      expect(LitterRobotCard.styles).to.deep.equal([
        iosTokens,
        cardTitleStyles,
        chipStyles,
        styles,
      ]);
    });
  });

  describe('rendering', () => {
    beforeEach(() => {
      (card as unknown as { _cardHelpers: CardHelpers })._cardHelpers =
        {} as CardHelpers;
    });

    it('should say so when the device is missing, rather than draw nothing', async () => {
      scoopStub.returns(undefined);
      card.hass = mockHass;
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
      expect(el.querySelector('litter-robot-hopper')).to.be.null;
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

    describe('animate_cleaning', () => {
      const motion = async (duty: Partial<DutyReport>, config: Config) => {
        scoopStub.returns({ ...mockDuty, ...duty });
        card.setConfig(config);
        // the robot is worked out again when the registries change
        card.hass = { ...mockHass, entities: {} };
        const el = await fixture(card.render() as TemplateResult);
        return el.querySelector('litter-robot-globe-motion');
      };
      const lr5 = { model: 'Litter-Robot 5', serial_number: 'LR5C000001' };
      const asked: Config = {
        device_id: 'lr-1',
        color: 'black',
        animate_cleaning: true,
      };

      it('turns the globe over the photo of a cleaning Litter-Robot 5', async () => {
        const overlay = await motion(lr5, asked);
        expect(overlay?.playing).to.be.true;
        expect(overlay?.clip).to.equal('clip:black');
        expect(overlay?.previousElementSibling?.localName).to.equal('img');
      });

      it('rests when the robot is not cleaning', async () => {
        mockHass.states['sensor.lr_status']!.state = 'rdy';
        expect((await motion(lr5, asked))?.playing).to.be.false;
      });

      it('is left out unless it is asked for', async () => {
        expect(await motion(lr5, { device_id: 'lr-1' })).to.be.null;
      });

      it('is left out for a robot it was not drawn for', async () => {
        expect(await motion({ model: 'Litter-Robot 5 Pro' }, asked)).to.be.null;
        expect(await motion({ model: 'Litter-Robot 4' }, asked)).to.be.null;
      });

      it('is left out of the mini layout, photo or not', async () => {
        expect(
          await motion(lr5, { ...asked, layout: 'mini', picture: 'small' }),
        ).to.be.null;
      });
    });

    it('should render only the title row and gauges on the mini layout', async () => {
      herdStub.returns([
        { id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' },
      ]);
      scoopStub.returns({ ...mockDuty, hopper_status: 'sensor.hopper' });
      card.setConfig({
        ...mockConfig,
        layout: 'mini',
        weight: { presentation: 'statistics' },
        cleaning_entity: 'binary_sensor.needs_cleaning',
      });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);

      // title row survives, badges included
      expect(el.classList.contains('mini')).to.be.true;
      expect(el.querySelector('.card-title')?.textContent).to.equal(
        'Living Room LR',
      );
      expect(el.querySelector('litter-robot-status')).to.not.be.null;
      expect(el.querySelector('litter-robot-cleaning')).to.not.be.null;
      expect(el.querySelector('litter-robot-hopper')).to.not.be.null;
      expect(el.querySelectorAll('litter-robot-levels')).to.have.length(1);

      // everything else is dropped
      expect(el.querySelector('.robot-image-stack')).to.be.null;
      expect(el.querySelector('litter-robot-status-panel')).to.be.null;
      expect(el.querySelector('litter-robot-controls-entity')).to.be.null;
      expect(el.querySelector('litter-robot-pet-graph')).to.be.null;
      expect(el.querySelector('litter-robot-stats')).to.be.null;
    });

    it('should keep a small photo in mini when a picture is asked for', async () => {
      card.setConfig({ device_id: 'lr-1', layout: 'mini', picture: 'small' });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);

      expect(el.classList.contains('with-image')).to.be.true;
      expect(el.querySelectorAll('.mini-image img')).to.have.length(1);
      expect(el.querySelector('.mini-body .card-title')).to.not.be.null;
      expect(
        el.querySelectorAll('.mini-body litter-robot-levels'),
      ).to.have.length(1);
      expect(el.querySelector('litter-robot-status-panel')).to.be.null;
    });

    it('should keep the action buttons in mini when they are shown', async () => {
      for (const picture of ['none', 'small'] as const) {
        card.setConfig({
          device_id: 'device_1',
          layout: 'mini',
          picture,
          actions: 'shown',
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
      herdStub.returns([cat]);
      card.setConfig({ ...mockConfig, weight: { presentation: 'statistics' } });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const weight = graphsIn(el).find((graph) => graph.metric === 'weight');
      expect(weight).to.exist;
      expect(weight!.type).to.equal('statistics');
      expect(weight!.entities).to.deep.equal(['sensor.cat_weight']);
    });

    it('should not render the weight graph when weight is off', async () => {
      herdStub.returns([cat]);
      card.setConfig({ ...mockConfig, weight: { presentation: 'off' } });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(graphsIn(el).map((graph) => graph.metric)).to.not.include(
        'weight',
      );
    });

    it('keeps a configured visits graph with auto-detected sensors', async () => {
      herdStub.returns([cat]);
      card.setConfig({
        ...mockConfig,
        visits: { presentation: 'statistics', days_to_show: 14 },
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const visits = graphsIn(el).find((graph) => graph.metric === 'visits');
      expect(visits).to.exist;
      expect(visits!.entities).to.deep.equal(['sensor.cat_visits']);
    });

    it('should not render the visits graph when visits is off', async () => {
      herdStub.returns([cat]);
      card.setConfig({ device_id: 'lr-1', visits: { presentation: 'off' } });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(graphsIn(el).map((graph) => graph.metric)).to.not.include(
        'visits',
      );
    });

    it('opts in to each seven-day trend independently', async () => {
      herdStub.returns([cat]);
      for (const mode of ['neither', 'weight', 'visits', 'both']) {
        card.setConfig({
          ...mockConfig,
          weight:
            mode === 'weight' || mode === 'both'
              ? { presentation: 'trend' }
              : undefined,
          visits:
            mode === 'visits' || mode === 'both'
              ? { presentation: 'trend' }
              : undefined,
        });
        card.hass = mockHass;
        const el = await fixture(card.render() as TemplateResult);
        const trends = Array.from(
          el.querySelectorAll('litter-robot-pet-trend'),
          (el) => (el as HTMLElement & { metric: string }).metric,
        );
        expect(trends).to.deep.equal(
          mode === 'both'
            ? ['weight', 'visits']
            : mode === 'neither'
              ? []
              : [mode],
        );
        expect(el.querySelector('litter-robot-pet-graph')).to.be.null;
      }
    });

    it('should render both graphs independently', async () => {
      herdStub.returns([cat]);
      card.setConfig({
        ...mockConfig,
        weight: { presentation: 'off' },
        visits: { presentation: 'history' },
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const graphs = graphsIn(el);
      expect(graphs.map((graph) => graph.metric)).to.deep.equal(['visits']);
      expect(graphs[0]!.type).to.equal('history');
    });

    it('should list pets under the hero when pets exist', async () => {
      const pets = [{ id: 'pet-1', name: 'Cat', weight: 'sensor.cat_weight' }];
      herdStub.returns(pets);
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      const tiles = el.querySelector(
        '.pets litter-robot-pet-states',
      ) as HTMLElement & { pets?: unknown };
      expect(tiles).to.exist;
      expect(tiles.pets).to.deep.equal(pets);
    });

    it('should not render the pets section when no pets are reported', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.pets')).to.be.null;
    });

    it('should skip pets entirely without show_pets', async () => {
      herdStub.returns([{ id: 'pet-1', name: 'Cat' }]);
      herdStub.resetHistory();
      card.setConfig({ ...mockConfig, show_pets: false });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      expect(herdStub.called).to.be.false;
      expect(el.querySelector('.pets')).to.be.null;
    });

    it('should keep pets, graphs and stats behind a closed Details row by default', async () => {
      herdStub.returns([{ id: 'pet-1', name: 'Cat' }]);
      card.setConfig({ device_id: 'lr-1' });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      const toggle = el.querySelector('.details-toggle');
      expect(toggle?.getAttribute('aria-expanded')).to.equal('false');
      expect(el.querySelector('.details-body')).to.be.null;
      expect(el.querySelector('litter-robot-stats')).to.be.null;
      // the glance content stays on the card face
      expect(el.querySelector('.hero litter-robot-status-panel')).to.exist;
    });

    it('groups the pet sections and stats under the activity disclosure heading', async () => {
      herdStub.returns([{ id: 'pet-1', name: 'Cat' }]);
      card.setConfig({ device_id: 'lr-1' });
      card.hass = mockHass;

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

    it('should render the level meters inside the hero', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.hero litter-robot-levels')).to.exist;
    });

    const levelsLayout = (el: Element) =>
      el.querySelector<HTMLElementTagNameMap['litter-robot-levels']>(
        'litter-robot-levels',
      )!.layout;

    it('stacks the levels on the plain mini card only', async () => {
      const layout = async (picture: Config['picture']) => {
        card.setConfig({ ...mockConfig, layout: 'mini', picture });
        card.hass = mockHass;
        return levelsLayout(await fixture(card.render() as TemplateResult));
      };
      expect(await layout('none')).to.equal('stacked');
      // beside its picture the mini card has the full card's large readings
      expect(await layout('small')).to.equal('large');
    });

    it('puts the mini levels side by side when asked', async () => {
      card.setConfig({
        ...mockConfig,
        layout: 'mini',
        levels: 'side_by_side',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(levelsLayout(el)).to.equal('inline');
    });

    it('should render hopper badge in the title row when hopper entities exist', async () => {
      scoopStub.returns({
        ...mockDuty,
        hopper_status: 'sensor.lr_hopper_status',
        hopper_connected: 'binary_sensor.lr_hopper_connected',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const titleStatus = el.querySelector('.card-title-status');
      const hopper = titleStatus?.querySelector(
        'litter-robot-hopper',
      ) as HTMLElement & {
        statusEntity?: string | null;
        connectedEntity?: string | null;
      };
      expect(hopper).to.exist;
      expect(hopper.statusEntity).to.equal('sensor.lr_hopper_status');
      expect(hopper.connectedEntity).to.equal(
        'binary_sensor.lr_hopper_connected',
      );
      expect(el.querySelector('.robot-image-stack litter-robot-hopper')).to.be
        .null;
    });

    it('should not render the cleaning badge when cleaning_entity is unset', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('litter-robot-cleaning')).to.be.null;
    });

    it('should render the cleaning badge in the title row when cleaning_entity is set', async () => {
      card.setConfig({
        device_id: 'lr-1',
        cleaning_entity: 'input_boolean.litter_robots_needs_cleaned',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const titleStatus = el.querySelector('.card-title-status');
      const cleaning = titleStatus?.querySelector(
        'litter-robot-cleaning',
      ) as HTMLElement & { entity?: string };
      expect(cleaning).to.exist;
      expect(cleaning.entity).to.equal(
        'input_boolean.litter_robots_needs_cleaned',
      );
    });

    it('shows active maintenance instructions and restores Ready when the last sensor clears', async () => {
      scoopStub.returns({
        ...mockDuty,
        drawer_removed: 'binary_sensor.drawer',
        laser_dirty: 'binary_sensor.laser',
      });
      const host = await fixture('<div></div>');
      host.append(card);
      const update = async (drawer: string, laser: string) => {
        const template = mockHass.states['sensor.lr_status']!;
        card.hass = {
          ...mockHass,
          entities: {},
          states: {
            'sensor.lr_status': { ...template, state: 'rdy' },
            'binary_sensor.drawer': { ...template, state: drawer },
            'binary_sensor.laser': { ...template, state: laser },
          },
        };
        await card.updateComplete;
      };
      await update('on', 'on');
      const labels = () =>
        Array.from(card.shadowRoot!.querySelectorAll('.device-alert'), (el) =>
          el.textContent?.trim(),
        );
      expect(labels()).to.deep.equal([
        'Reinsert waste drawer',
        'Clean laser sensors',
      ]);
      expect(card.shadowRoot!.querySelector('litter-robot-status')).to.be.null;
      await update('off', 'on');
      expect(labels()).to.deep.equal(['Clean laser sensors']);
      await update('off', 'off');
      expect(labels()).to.be.empty;
      expect(card.shadowRoot!.querySelector('litter-robot-status')).to.exist;
    });

    describe('connection, sleep and power', () => {
      const render = async (
        duty: Partial<DutyReport>,
        states: Record<string, string>,
      ) => {
        scoopStub.returns({ ...mockDuty, ...duty });
        const template = mockHass.states['sensor.lr_status']!;
        const host = await fixture('<div></div>');
        host.append(card);
        card.hass = {
          ...mockHass,
          entities: {},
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

      it('reads Offline, with what to check, when the robot leaves the cloud', async () => {
        const status = await render(
          { online: 'binary_sensor.online' },
          { 'binary_sensor.online': 'off' },
        );
        expect(status.querySelector('litter-robot-status')).to.be.null;
        expect(text(status.querySelector('.chip'))).to.equal('Offline');
        expect(text(status.querySelector('.status-advice'))).to.equal(
          "Check the robot's power and Wi-Fi.",
        );
      });

      it('reads Sleeping in place of Ready inside the sleep window', async () => {
        const status = await render(
          { sleeping: 'binary_sensor.sleeping' },
          { 'binary_sensor.sleeping': 'on' },
        );
        expect(status.querySelector('litter-robot-status')).to.be.null;
        expect(text(status.querySelector('.chip'))).to.equal('Sleeping');
      });

      it('keeps a status that is not Ready while sleeping', async () => {
        const status = await render(
          { sleeping: 'binary_sensor.sleeping' },
          { 'binary_sensor.sleeping': 'on', 'sensor.lr_status': 'dfs' },
        );
        expect(status.querySelector('litter-robot-status')).to.exist;
      });

      it('raises battery backup when mains power is off', async () => {
        const status = await render(
          { power_status: 'binary_sensor.power' },
          { 'binary_sensor.power': 'off' },
        );
        expect(text(status.querySelector('.device-alert'))).to.equal(
          'On battery backup',
        );
      });

      it('leaves the status alone while those sensors are healthy', async () => {
        const status = await render(
          {
            online: 'binary_sensor.online',
            sleeping: 'binary_sensor.sleeping',
            power_status: 'binary_sensor.power',
          },
          {
            'binary_sensor.online': 'on',
            'binary_sensor.sleeping': 'off',
            'binary_sensor.power': 'on',
          },
        );
        expect(status.querySelector('litter-robot-status')).to.exist;
        expect(status.querySelector('.device-alert')).to.be.null;
        expect(status.querySelector('.status-advice')).to.be.null;
      });

      it('gives the next step and the matching article for a fault', async () => {
        const status = await render(
          { serial_number: 'LR5-123', model: 'Litter-Robot 5 Pro' },
          { 'sensor.lr_status': 'otf' },
        );
        const advice = status.querySelector('.status-advice')!;
        expect(text(advice)).to.contain('too heavy to turn');
        expect(advice.querySelector('a')!.getAttribute('href')).to.equal(
          'https://www.litter-robot.com/support/article/litter-robot-5-overloaded-globe/',
        );
      });

      it('gives the step without a link when no article names the fault', async () => {
        const status = await render(
          { serial_number: 'LR4-123' },
          { 'sensor.lr_status': 'dfs' },
        );
        const advice = status.querySelector('.status-advice')!;
        expect(text(advice)).to.equal(
          'Empty the waste drawer, then mark it empty.',
        );
        expect(advice.querySelector('a')).to.be.null;
      });
    });

    it('should pass litter_box vacuum entity to the status panel', async () => {
      scoopStub.returns({
        ...mockDuty,
        litter_box: 'vacuum.r2_poop2_litter_box',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const panel = el.querySelector(
        'litter-robot-status-panel',
      ) as HTMLElement & {
        litterBoxEntity?: string | null;
      };
      expect(panel.litterBoxEntity).to.equal('vacuum.r2_poop2_litter_box');
    });

    it('keeps the last confirmed hopper on the same robot through an unavailable reading', async () => {
      const id = 'binary_sensor.fitted';
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 5',
        hopper_connected: id,
      });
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
            [id]: {
              ...mockHass.states['sensor.lr_status'],
              state: value,
            },
          },
        };
      };
      expect(await still()).not.to.contain('|hopper');
      reading('on');
      expect(await still()).to.contain('|hopper');
      reading('unavailable');
      expect(await still()).to.contain('|hopper');
      reading('off');
      expect(await still()).not.to.contain('|hopper');
      reading('on');
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 4',
        hopper_connected: 'binary_sensor.other',
      });
      card.setConfig({ ...mockConfig, device_id: 'second' });
      expect(await still()).not.to.contain('|hopper');
    });

    it('draws an installed hopper with the ramp on a mini photo even without entities', async () => {
      scoopStub.returns({ ...mockDuty, model: 'Litter-Robot 4' });
      card.setConfig({
        ...mockConfig,
        layout: 'mini',
        picture: 'small',
        ramp: 'black',
        hopper_artwork: 'installed',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.ramp-robot img')?.getAttribute('src'),
      ).to.contain('|hopper');
      expect(el.querySelector('img.ramp')?.getAttribute('src')).to.equal(
        'ramp:lr4|black',
      );
      expect(el.querySelector('litter-robot-hopper')).to.be.null;
    });

    it('can hide the physical hopper in the photo while a real empty hopper reports its status', async () => {
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 5',
        hopper_status: 'sensor.lr_status',
      });
      card.setConfig({ ...mockConfig, hopper_artwork: 'none' });
      card.hass = {
        ...mockHass,
        entities: { ...mockHass.entities },
        states: {
          ...mockHass.states,
          'sensor.lr_status': {
            ...mockHass.states['sensor.lr_status'],
            state: 'empty',
          },
        },
      };
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.robot-image-stack img')?.getAttribute('src'),
      ).not.to.contain('|hopper');
      expect(el.querySelector('litter-robot-hopper')).to.exist;
      card.setConfig(mockConfig);
      const auto = await fixture(card.render() as TemplateResult);
      expect(
        auto.querySelector('.robot-image-stack img')?.getAttribute('src'),
      ).to.contain('|hopper');
    });

    it('keeps the globe attached to the original photo when the ramp is enabled', async () => {
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 5',
        serial_number: 'LR5-01',
      });
      card.setConfig({
        ...mockConfig,
        color: 'black',
        ramp: 'match',
        animate_cleaning: true,
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.ramp')?.getAttribute('src')).to.equal(
        'ramp:lr5|black',
      );
      expect(
        el.querySelector('.ramp-robot > img')?.getAttribute('src'),
      ).to.equal('img:lr5|black');
      expect(el.querySelector('.ramp-robot > litter-robot-globe-motion')).to
        .exist;
    });

    it('changes the ramp finish independently of the robot', async () => {
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 4',
        serial_number: 'LR4-01',
      });
      for (const [color, rampColor, expectedRamp] of [
        ['white', 'black', 'black'],
        ['black', 'white', 'white'],
        ['black', 'match', 'black'],
      ] as const) {
        card.setConfig({
          ...mockConfig,
          color,
          ramp: rampColor,
        });
        card.hass = mockHass;
        const el = await fixture(card.render() as TemplateResult);
        expect(
          el.querySelector('.ramp-robot img')?.getAttribute('src'),
        ).to.equal(`img:lr4|${color}`);
        expect(el.querySelector('img.ramp')?.getAttribute('src')).to.equal(
          `ramp:lr4|${expectedRamp}`,
        );
      }
    });

    it('draws a large picture small on the mini card, and none by default', async () => {
      card.setConfig({ ...mockConfig, layout: 'mini', picture: 'large' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.mini-image img')).to.exist;
      expect(el.querySelector('.hero.side')).to.be.null;
      card.setConfig({ ...mockConfig, layout: 'mini' });
      const plain = await fixture(card.render() as TemplateResult);
      expect(plain.querySelector('.mini-image')).to.be.null;
    });

    it('draws the LR4 stairs in mini when its photo is visible', async () => {
      scoopStub.returns({ ...mockDuty, model: null, serial_number: 'LR4-01' });
      card.setConfig({
        ...mockConfig,
        layout: 'mini',
        picture: 'small',
        ramp: 'match',
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.mini-image .ramp')?.getAttribute('src'),
      ).to.equal('ramp:lr4|white');
    });

    for (const [model, ramp, picture] of [
      ['Litter-Robot 3', 'black', 'auto'],
      ['Evo', 'black', 'auto'],
      ['Whisker', 'black', 'auto'],
      ['Litter-Robot 4', 'none', 'auto'],
      ['Litter-Robot 4', undefined, 'auto'],
      ['Litter-Robot 5', 'black', 'none'],
    ] as const) {
      it(`omits the ramp image for ${model}, ramp ${ramp}, picture ${picture}`, async () => {
        scoopStub.returns({ ...mockDuty, model, serial_number: null });
        card.setConfig({ ...mockConfig, ramp, picture });
        card.hass = mockHass;
        const el = await fixture(card.render() as TemplateResult);
        expect(el.querySelector('.ramped-photo')).to.be.null;
      });
    }

    it('draws the robot the config chooses, with its accessories and motion', async () => {
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 3',
        serial_number: 'LR3-01',
      });
      card.setConfig({
        ...mockConfig,
        artwork: 'lr5',
        ramp: 'match',
        animate_cleaning: true,
      });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(
        el.querySelector('.ramp-robot > img')?.getAttribute('src'),
      ).to.match(/^img:lr5\|/);
      expect(el.querySelector('.ramp')?.getAttribute('src')).to.match(
        /^ramp:lr5\|/,
      );
      expect(el.querySelector('litter-robot-globe-motion')).to.exist;

      // left to the robot, a Litter-Robot 3 has neither
      card.setConfig({
        ...mockConfig,
        artwork: 'auto',
        ramp: 'match',
        animate_cleaning: true,
      });
      const own = await fixture(card.render() as TemplateResult);
      expect(own.querySelector('img')?.getAttribute('src')).to.match(
        /^img:lr3\|/,
      );
      expect(own.querySelector('.ramp')).to.be.null;
      expect(own.querySelector('litter-robot-globe-motion')).to.be.null;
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
      expect(levelsLayout(plain)).to.equal('large');
    });

    it('should resolve the robot image from duty model/serial and config color', async () => {
      scoopStub.returns({
        ...mockDuty,
        model: 'Litter-Robot 5 Pro',
        serial_number: 'LR5-02-40',
      });
      card.setConfig({ ...mockConfig, color: 'black' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const img = el.querySelector('img');
      expect(img?.getAttribute('src')).to.equal('img:lr5-pro|black');
    });

    it('should use title from config when set', async () => {
      card.setConfig({ ...mockConfig, title: 'Custom' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.card-title')?.textContent).to.equal('Custom');
    });

    it('should not render controls menu when no control entities are configured', async () => {
      scoopStub.returns({ ...mockDuty, reset: null });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const panel = el.querySelector('litter-robot-controls-entity');
      expect(panel?.shadowRoot?.querySelector('.controls-menu-trigger')).to.be
        .null;
    });

    it('keeps the details row to its label, with no visit count beside it', async () => {
      herdStub.returns([{ name: 'Bao', visits: 'sensor.bao_today' }]);
      card.setConfig({ device_id: 'lr-1' });
      document.body.append(card);
      try {
        card.hass = {
          ...mockHass,
          states: {
            ...mockHass.states,
            'sensor.bao_today': {
              ...mockHass.states['sensor.lr_status']!,
              state: '4',
            },
          },
        };
        await card.updateComplete;
        const closed = card.shadowRoot!.querySelector('.details-toggle')!;
        expect(closed.textContent?.trim()).to.equal('Activity & details');
        expect(
          card.shadowRoot!.getElementById(closed.getAttribute('aria-controls')!)
            ?.hidden,
        ).to.be.true;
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

    for (const layout of ['full', 'mini', 'mini with photo'] as const) {
      it(`opens settings on the same ${layout} card and restores focus when closed`, async () => {
        if (layout !== 'full')
          card.setConfig({
            ...mockConfig,
            layout: 'mini',
            actions: 'shown',
            picture: layout === 'mini' ? 'none' : 'small',
          });
        scoopStub.returns({
          ...mockDuty,
          globe_light: 'select.lr_globe_light',
          brightness_level: 'select.lr_panel_brightness',
        });
        card.hass = mockHass;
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

    it('opens settings in a popover over the page when asked to, leaving the card as it is', async () => {
      card.setConfig({ ...mockConfig, controls_style: 'auto' });
      scoopStub.returns({
        ...mockDuty,
        globe_light: 'select.lr_globe_light',
        brightness_level: 'select.lr_panel_brightness',
      });
      card.hass = mockHass;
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
        expect(sheet.mode).to.equal('auto');
        expect(sheet.shadowRoot!.querySelector('dialog')!.open).to.be.true;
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
      const update = stub(card, 'requestUpdate');
      try {
        card.hass = {
          ...mockHass,
          states: { ...mockHass.states, [id]: stateOf('changed') },
        } as unknown as HomeAssistant;
        return update.called;
      } finally {
        update.restore();
      }
    };

    // the parts draw from the `hass` the card hands them when it draws, so
    // the card draws again for every entity any of them reads
    it('draws again for the robot, its pets, their graphs and the cleaning badge', () => {
      herdStub.returns([
        {
          id: 'pet-1',
          name: 'Cat',
          weight: 'sensor.cat_weight',
          visits: 'sensor.cat_visits',
          image: 'image.cat',
        },
      ]);
      card.setConfig({
        ...mockConfig,
        cleaning_entity: 'input_boolean.needs_cleaning',
        weight: { presentation: 'trend', entities: ['sensor.scale'] },
      });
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
    it('should return a litter-robot-card-editor element', () => {
      const el = LitterRobotCard.getConfigElement();
      expect(el.tagName.toLowerCase()).to.equal('litter-robot-card-editor');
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
      card.setConfig({ device_id: 'lr-1', layout: 'mini' });
      expect(card.getCardSize()).to.equal(2);
      card.setConfig({ device_id: 'lr-1', layout: 'mini', actions: 'shown' });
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
