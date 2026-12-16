import type { LitterRobotPetGraph } from '@cards/components/pet-graph/pet-graph';
import { LitterRobotPetCard } from '@cards/pet/card';
import type { HomeAssistant } from '@hass/types';
import { fixture, waitUntil } from '@open-wc/testing-helpers';
import { createState } from '@test/hass/test-helpers';
import { household } from '@test/helpers/registries';
import type { PetReport } from '@type/types';
import type { TemplateResult } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('pet/card.ts', () => {
  let card: LitterRobotPetCard;
  let mockHass: HomeAssistant;
  let mockPets: PetReport[];

  /**
   * Home Assistant with these pets registered: new registries, so the card
   * looks for its pets again.
   * @param {PetReport[]} pets - The household's pets
   * @returns {HomeAssistant} The new `hass`
   */
  const registered = (pets: PetReport[]): HomeAssistant =>
    ({
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
      ...household({}, pets),
    }) as unknown as HomeAssistant;

  beforeEach(() => {
    mockPets = [
      {
        id: 'pet-1',
        name: 'Ziggy',
        weight: 'sensor.ziggy_weight',
        visits: 'sensor.ziggy_visits',
      },
      { id: 'pet-2', name: 'Aster', weight: 'sensor.aster_weight' },
    ];
    mockHass = registered(mockPets);

    if (!customElements.get('litter-robot-pet-card')) {
      customElements.define('litter-robot-pet-card', LitterRobotPetCard);
    }

    card = new LitterRobotPetCard();
    card.setConfig({});
    card.hass = mockHass;
  });

  describe('configuration', () => {
    it('should not replace config when deeply equal', () => {
      const original = card['_config'];
      card.setConfig({});
      expect(card['_config']).to.equal(original);
    });

    it('keeps only the pets it is configured with', () => {
      card.setConfig({ pets: ['pet-1'] });
      expect(card['_snapshot']?.pets.map(({ id }) => id)).to.deep.equal([
        'pet-1',
      ]);
    });

    it('keeps the same pets when new registries hold the same pets', () => {
      const first = card['_snapshot']?.pets;
      expect(first).to.exist;
      card.hass = registered(mockPets);
      expect(card['_snapshot']?.pets).to.equal(first);
    });
  });

  describe('rendering', () => {
    it('says when it found no pets', async () => {
      // the registries changed: the card looks for its pets again
      card.hass = registered([]);
      const el = await fixture(card.render() as TemplateResult);
      expect(el.textContent).to.include('No pets found');
    });

    it('plots an explicit scale without a registered pet or an empty list', async () => {
      card.hass = registered([]);
      card.setConfig({
        title: '   ',
        weight: { presentation: 'trend', entities: ['sensor.scale'] },
      });
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.card-title')?.textContent).to.equal('Pets');
      expect(el.querySelector('litter-robot-pet-states')).to.be.null;
      expect(
        el.querySelector('litter-robot-pet-trend')?.sensors[0]?.entity,
      ).to.equal('sensor.scale');
    });

    it('updates a scale’s label and initial without rebuilding the trend or rereading history', async () => {
      const id = 'sensor.scale';
      const callWS = vi.fn().mockResolvedValue({});
      const home = { ...registered([]), callWS };
      card.hass = home;
      card.setConfig({ weight: { entities: [id] } });
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const trend = card.shadowRoot!.querySelector('litter-robot-pet-trend')!;
      const name = () =>
        trend.shadowRoot!.querySelector('.name > span:last-child')?.textContent;
      await waitUntil(() => name() === id);
      for (const label of ['Hall scale', 'Bathroom scale']) {
        card.hass = {
          ...home,
          states: { [id]: createState(id, '4', { friendly_name: label }) },
        };
        await card.updateComplete;
        await trend.updateComplete;
        expect(name()).toBe(label);
        expect(
          trend.shadowRoot!.querySelector('.pet-avatar')!.textContent.trim(),
        ).toBe(label[0]);
      }
      expect(callWS).toHaveBeenCalledOnce();
    });

    it('translates an unnamed pet and its initial when the translation arrives', async () => {
      const home = registered([
        { id: 'pet-1', name: undefined, weight: 'sensor.cat_weight' },
      ]);
      card.hass = home;
      card.setConfig({ weight: { presentation: 'off' } });
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const list = card.shadowRoot!.querySelector('litter-robot-pet-states')!;
      await list.updateComplete;
      expect(list.shadowRoot!.querySelector('.pet-name')!.textContent).toBe(
        'Kitty',
      );
      card.hass = { ...home, language: 'fr' };
      await vi.dynamicImportSettled();
      await list.updateComplete;
      expect(list.shadowRoot!.querySelector('.pet-name')!.textContent).toBe(
        'Minou',
      );
      expect(
        list.shadowRoot!.querySelector('.pet-avatar')!.textContent.trim(),
      ).toBe('M');
    });

    it('keeps the visits section when weight is turned off', async () => {
      const trend = { presentation: 'trend', collapsed: true } as const;
      card.setConfig({ weight: trend, visits: trend });
      const host = await fixture('<div></div>');
      host.append(card);
      await card.updateComplete;
      const graphs = () =>
        card.shadowRoot!.querySelectorAll('litter-robot-pet-trend');
      const visits = graphs()[1]!;
      expect(visits.metric).to.equal('visits');
      card.setConfig({ weight: { presentation: 'off' }, visits: trend });
      await card.updateComplete;
      expect(graphs()).to.have.length(1);
      expect(graphs()[0]).to.equal(visits);
    });

    it('lists the pets and both seven-day trends by default', async () => {
      const el = await fixture(card.render() as TemplateResult);

      expect(el.tagName.toLowerCase()).to.equal('ha-card');
      expect(el.querySelector('.card-title')?.textContent).to.equal('Pets');
      expect(el.querySelector('litter-robot-pet-states')).to.not.be.null;
      const trends = el.querySelectorAll('litter-robot-pet-trend');
      expect(Array.from(trends, (trend) => trend.metric)).to.deep.equal([
        'weight',
        'visits',
      ]);
      expect(trends[1]!.sensors.map(({ pet }) => pet.name)).to.deep.equal([
        'Ziggy',
      ]);
      expect(
        el.querySelectorAll<LitterRobotPetGraph>('litter-robot-pet-graph'),
      ).to.have.length(0);
    });

    it('keeps the list under the title when everything is off', async () => {
      card.setConfig({
        title: 'The Cats',
        show_pets: false,
        weight: { presentation: 'off' },
        visits: { presentation: 'off' },
      });
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('.card-title')?.textContent).to.equal('The Cats');
      expect(el.querySelector('litter-robot-pet-states')).to.exist;
      expect(card.getCardSize()).to.equal(3);
    });

    it('shows the list when the only graph has no sensors for the selected pet', async () => {
      card.setConfig({
        pets: ['pet-2'],
        show_pets: false,
        weight: { presentation: 'off' },
      });
      const el = await fixture(card.render() as TemplateResult);
      expect(el.querySelector('litter-robot-pet-states')).to.exist;
      expect(el.querySelector('litter-robot-pet-trend')).to.be.null;
      expect(card.getCardSize()).to.equal(2);
    });

    it('should render both graphs with a custom title when asked', async () => {
      card.setConfig({
        title: 'The Cats',
        weight: { presentation: 'statistics' },
        visits: { presentation: 'history' },
      });
      card.hass = mockHass;

      const el = await fixture(card.render() as TemplateResult);
      const graphs = el.querySelectorAll<LitterRobotPetGraph>(
        'litter-robot-pet-graph',
      );

      expect(el.querySelector('.card-title')?.textContent).to.equal('The Cats');
      expect(el.querySelector('litter-robot-pet-states')).to.not.be.null;
      expect(graphs).to.have.length(2);
      // weight comes from both pets, in their names' order, and visits only
      // from the pet that reports them
      expect(graphs[0]?.entities).to.deep.equal([
        'sensor.aster_weight',
        'sensor.ziggy_weight',
      ]);
      expect(graphs[1]?.entities).to.deep.equal(['sensor.ziggy_visits']);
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
      const graphs = el.querySelectorAll<LitterRobotPetGraph>(
        'litter-robot-pet-graph',
      );

      expect(el.querySelector('litter-robot-pet-states')).to.be.null;
      expect(graphs).to.have.length(1);
      // a configured entity list wins over the detected pets
      expect(graphs[0]?.entities).to.deep.equal(['sensor.only_this_cat']);
    });
  });

  describe('redrawing', () => {
    const stateOf = (state: string) => ({ state, attributes: {} });

    it('should draw again when a pet sensor a part reads changes', () => {
      const update = vi
        .spyOn(card, 'requestUpdate')
        .mockImplementation(() => {});
      card.hass = {
        ...mockHass,
        states: { ...mockHass.states, 'sensor.ziggy_visits': stateOf('3') },
      } as unknown as HomeAssistant;
      expect(update).toHaveBeenCalled();
      update.mockRestore();
    });

    it('should not draw again for an entity no part reads', () => {
      const update = vi
        .spyOn(card, 'requestUpdate')
        .mockImplementation(() => {});
      card.hass = {
        ...mockHass,
        states: { ...mockHass.states, 'light.kitchen': stateOf('on') },
      } as unknown as HomeAssistant;
      expect(update).not.toHaveBeenCalled();
      update.mockRestore();
    });

    it('should draw again for a sensor only a graph plots', () => {
      card.setConfig({
        weight: { presentation: 'trend', entities: ['sensor.scale'] },
      });
      const update = vi
        .spyOn(card, 'requestUpdate')
        .mockImplementation(() => {});
      card.hass = {
        ...mockHass,
        states: { ...mockHass.states, 'sensor.scale': stateOf('4.2') },
      } as unknown as HomeAssistant;
      expect(update).toHaveBeenCalled();
      update.mockRestore();
    });
  });
});
