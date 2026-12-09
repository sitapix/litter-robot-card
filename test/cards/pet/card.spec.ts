import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { LitterRobotPetCard } from '@cards/pet/card';
import { styles } from '@cards/pet/styles';
import * as herdModule from '@delegates/utils/herd-kitties';
import type { CardHelpers } from '@hass/helpers/card-helpers';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { PetReport } from '@type/types';
import { expect } from 'chai';
import { type TemplateResult } from 'lit';
import { stub } from 'sinon';

describe('pet/card.ts', () => {
  let card: LitterRobotPetCard;
  let mockHass: HomeAssistant;
  let herdStub: sinon.SinonStub;
  let mockPets: PetReport[];

  beforeEach(() => {
    herdStub = stub(herdModule, 'herdKitties');
    mockPets = [
      {
        id: 'pet-1',
        name: 'Ziggy',
        weight: 'sensor.ziggy_weight',
        visits: 'sensor.ziggy_visits',
      },
      { id: 'pet-2', name: 'Aster', weight: 'sensor.aster_weight' },
    ];
    herdStub.returns(mockPets);

    mockHass = {
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
      states: {},
      entities: {},
      devices: {},
    } as unknown as HomeAssistant;

    if (!customElements.get('litter-robot-pet-card')) {
      customElements.define('litter-robot-pet-card', LitterRobotPetCard);
    }

    card = new LitterRobotPetCard();
    card.setConfig({});
    card.hass = mockHass;
    (card as unknown as { _cardHelpers: CardHelpers })._cardHelpers =
      {} as CardHelpers;
  });

  afterEach(() => {
    herdStub.restore();
  });

  describe('configuration', () => {
    it('should not replace config when deeply equal', () => {
      const original = card['_config'];
      card.setConfig({});
      expect(card['_config']).to.equal(original);
    });

    it('should pass the configured pets through to the delegate', () => {
      card.setConfig({ pets: ['pet-1'] });
      card.hass = mockHass;
      expect(herdStub.lastCall.args[1]).to.deep.equal(['pet-1']);
    });

    it('should not update pets when the delegate returns the same data', () => {
      const first = card['_pets'];
      card.hass = mockHass;
      expect(card['_pets']).to.equal(first);
    });

    it('should return expected styles', () => {
      expect(LitterRobotPetCard.styles).to.deep.equal([
        iosTokens,
        cardTitleStyles,
        styles,
      ]);
    });
  });

  describe('rendering', () => {
    it('should say so when no pets were found, rather than draw nothing', async () => {
      herdStub.returns([]);
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      expect(el.textContent).to.include('No pets found');
    });

    it('should list the pets, without graphs, by default', async () => {
      const el = await fixture(card.render() as TemplateResult);

      expect(el.tagName.toLowerCase()).to.equal('ha-card');
      expect(el.querySelector('.card-title')?.textContent).to.equal('Pets');
      expect(el.querySelector('litter-robot-pet-states')).to.not.be.null;
      expect(el.querySelectorAll('litter-robot-pet-graph')).to.have.length(0);
    });

    it('should render both graphs with a custom title when asked', async () => {
      card.setConfig({
        title: 'The Cats',
        weight: { presentation: 'statistics' },
        visits: { presentation: 'history' },
      });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      const graphs = el.querySelectorAll('litter-robot-pet-graph');

      expect(el.querySelector('.card-title')?.textContent).to.equal('The Cats');
      expect(el.querySelector('litter-robot-pet-states')).to.not.be.null;
      expect(graphs).to.have.length(2);
      // weight comes from both pets, visits only from the pet that reports it
      expect((graphs[0] as any).entities).to.deep.equal([
        'sensor.ziggy_weight',
        'sensor.aster_weight',
      ]);
      expect((graphs[1] as any).entities).to.deep.equal([
        'sensor.ziggy_visits',
      ]);
    });

    it('should drop the pet list without show_pets, and graphs that are off', async () => {
      card.setConfig({
        show_pets: false,
        weight: {
          presentation: 'statistics',
          entities: ['sensor.only_this_cat'],
        },
        visits: { presentation: 'off' },
      });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      const graphs = el.querySelectorAll('litter-robot-pet-graph');

      expect(el.querySelector('litter-robot-pet-states')).to.be.null;
      expect(graphs).to.have.length(1);
      // a configured entity list wins over the detected pets
      expect((graphs[0] as any).entities).to.deep.equal([
        'sensor.only_this_cat',
      ]);
    });
  });

  describe('redrawing', () => {
    const stateOf = (state: string) => ({ state, attributes: {} });

    it('should draw again when a pet sensor a part reads changes', () => {
      const update = stub(card, 'requestUpdate');
      card.hass = {
        ...mockHass,
        states: { 'sensor.ziggy_visits': stateOf('3') },
      } as unknown as HomeAssistant;
      expect(update.called).to.be.true;
      update.restore();
    });

    it('should not draw again for an entity no part reads', () => {
      const update = stub(card, 'requestUpdate');
      card.hass = {
        ...mockHass,
        states: { 'light.kitchen': stateOf('on') },
      } as unknown as HomeAssistant;
      expect(update.called).to.be.false;
      update.restore();
    });

    it('should draw again for a sensor only a graph plots', () => {
      card.setConfig({
        weight: { presentation: 'trend', entities: ['sensor.scale'] },
      });
      const update = stub(card, 'requestUpdate');
      card.hass = {
        ...mockHass,
        states: { 'sensor.scale': stateOf('4.2') },
      } as unknown as HomeAssistant;
      expect(update.called).to.be.true;
      update.restore();
    });
  });
});
