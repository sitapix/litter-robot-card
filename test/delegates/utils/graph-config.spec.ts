import type { PetReport } from '@/types/types';
import {
  buildGraphConfig,
  graphEntities,
  graphPresentation,
  plottedSensors,
} from '@delegates/utils/graph-config';
import type { HomeAssistant } from '@hass/types';
import type { GraphDefaults } from '@type/config';
import { assert, describe, expect, it } from 'vitest';

describe('graph-config.ts', () => {
  const defaults: GraphDefaults = {
    hours_to_show: 168,
    days_to_show: 30,
    period: 'day',
    stat_types: ['mean', 'max', 'min'],
    chart_type: 'line',
  };

  const entities = ['sensor.cat_weight'];

  describe('graphPresentation', () => {
    it('defaults missing and partial sections to the seven-day trend', () => {
      expect(graphPresentation(undefined)).to.equal('trend');
      expect(graphPresentation({})).to.equal('trend');
      expect(graphPresentation({ collapsed: true })).to.equal('trend');
    });

    it('is what the section asks for', () => {
      expect(graphPresentation({ presentation: 'off' })).to.equal('off');
      expect(graphPresentation({ presentation: 'trend' })).to.equal('trend');
      expect(graphPresentation({ presentation: 'history' })).to.equal(
        'history',
      );
      expect(graphPresentation({ presentation: 'statistics' })).to.equal(
        'statistics',
      );
    });
  });

  describe('graphEntities', () => {
    const pets = [
      { id: 'a', name: 'Ellie', weight: 'sensor.ellie_weight' },
      {
        id: 'b',
        name: 'Milo',
        weight: 'sensor.milo_weight',
        visits: 'sensor.milo_visits',
      },
      { id: 'c', name: 'Nala' },
    ] as PetReport[];

    it("plots every pet's sensor for the metric, in the pets' order", () => {
      expect(graphEntities(undefined, pets, 'weight')).to.deep.equal([
        'sensor.ellie_weight',
        'sensor.milo_weight',
      ]);
      expect(graphEntities({}, pets, 'visits')).to.deep.equal([
        'sensor.milo_visits',
      ]);
    });

    it('plots the listed entities in place of the pets', () => {
      expect(
        graphEntities({ entities: ['sensor.other'] }, pets, 'weight'),
      ).to.deep.equal(['sensor.other']);
    });

    it("falls back to the pets' sensors when the list is empty", () => {
      expect(graphEntities({ entities: [] }, pets, 'weight')).to.deep.equal([
        'sensor.ellie_weight',
        'sensor.milo_weight',
      ]);
    });
  });

  describe('plottedSensors', () => {
    const hass = {
      entities: {
        'sensor.ada_weight': { device_id: 'pet-ada' },
        'sensor.bo_weight': { device_id: 'pet-bo' },
        'sensor.scale_weight': { device_id: 'scale' },
        'sensor.scale_fat': { device_id: 'scale' },
      },
      devices: { scale: { name: 'Bathroom scale' } },
      states: {
        'sensor.loose': {
          entity_id: 'sensor.loose',
          state: '4',
          attributes: { friendly_name: 'Loose sensor' },
        },
      },
    } as unknown as HomeAssistant;
    const pets: PetReport[] = [
      { id: 'pet-ada', name: 'Ada' },
      { id: 'pet-bo', name: 'Bo' },
    ];

    it('draws a pet’s sensor as that pet, in its place in the card’s lists', () => {
      expect(
        plottedSensors(hass, ['sensor.bo_weight', 'sensor.ada_weight'], pets),
      ).to.deep.equal([
        { entity: 'sensor.bo_weight', pet: pets[1], place: 1 },
        { entity: 'sensor.ada_weight', pet: pets[0], place: 0 },
      ]);
    });

    it('names any other sensor after its device, in a colour after the pets’', () => {
      const plotted = plottedSensors(
        hass,
        ['sensor.scale_weight', 'sensor.loose', 'sensor.scale_fat'],
        pets,
      );
      expect(plotted.map(({ pet, place }) => [pet.name, place])).to.deep.equal([
        ['Bathroom scale', 2],
        ['Loose sensor', 3],
        // the same device, the same colour
        ['Bathroom scale', 2],
      ]);
    });

    it('falls back to the entity id for a sensor Home Assistant knows nothing of', () => {
      expect(plottedSensors(hass, ['sensor.gone'], [])).to.deep.equal([
        {
          entity: 'sensor.gone',
          pet: { id: 'sensor.gone', name: 'sensor.gone' },
          place: 0,
        },
      ]);
    });
  });

  describe('statistics graph', () => {
    it('should build a statistics-graph from defaults when no options are set', () => {
      expect(
        buildGraphConfig(entities, 'statistics', undefined, defaults),
      ).to.deep.equal({
        type: 'statistics-graph',
        entities,
        days_to_show: 30,
        stat_types: ['mean', 'max', 'min'],
        chart_type: 'line',
        hide_legend: false,
        period: 'day',
      });
    });

    it('should pass configured options through', () => {
      const result = buildGraphConfig(
        entities,
        'statistics',
        {
          presentation: 'statistics',
          days_to_show: 90,
          period: 'week',
          stat_types: ['change'],
          chart_type: 'bar',
          hide_names: true,
        },
        defaults,
      );

      expect(result).to.deep.equal({
        type: 'statistics-graph',
        entities,
        days_to_show: 90,
        period: 'week',
        stat_types: ['change'],
        chart_type: 'bar',
        hide_legend: true,
      });
    });

    it('should fall back to default stat_types when configured empty', () => {
      const result = buildGraphConfig(
        entities,
        'statistics',
        { stat_types: [] },
        defaults,
      );

      assert(result.type === 'statistics-graph');
      expect(result.stat_types).to.deep.equal(['mean', 'max', 'min']);
    });

    it('should honour non-statistics defaults for the visits graph', () => {
      const visitsDefaults: GraphDefaults = {
        ...defaults,
        stat_types: ['change'],
        chart_type: 'bar',
      };

      expect(
        buildGraphConfig(
          ['sensor.ellie_visits_today'],
          'statistics',
          undefined,
          visitsDefaults,
        ),
      ).to.deep.equal({
        type: 'statistics-graph',
        entities: ['sensor.ellie_visits_today'],
        days_to_show: 30,
        stat_types: ['change'],
        chart_type: 'bar',
        hide_legend: false,
        period: 'day',
      });
    });
  });

  describe('history graph', () => {
    it('should build a history-graph when the type is history', () => {
      const result = buildGraphConfig(
        entities,
        'history',
        { presentation: 'history' },
        defaults,
      );

      expect(result).to.deep.equal({
        type: 'history-graph',
        entities,
        hours_to_show: 168,
        show_names: true,
      });
    });

    it('should use the configured hours_to_show', () => {
      const result = buildGraphConfig(
        entities,
        'history',
        { hours_to_show: 48 },
        defaults,
      );

      assert(result.type === 'history-graph');
      expect(result.hours_to_show).to.equal(48);
    });

    it('should invert hide_names into show_names', () => {
      const result = buildGraphConfig(
        entities,
        'history',
        { hide_names: true },
        defaults,
      );

      assert(result.type === 'history-graph');
      expect(result.show_names).to.equal(false);
    });

    it('should pin a whole-number y-axis on both graph types when enabled', () => {
      const axis = { min_y_axis: 0, max_y_axis: 4, fit_y_data: true };

      expect(
        buildGraphConfig(
          entities,
          'history',
          { whole_numbers: true },
          defaults,
        ),
      ).to.include(axis);
      expect(
        buildGraphConfig(
          entities,
          'statistics',
          { whole_numbers: true },
          defaults,
        ),
      ).to.include(axis);
      // off by default: HA keeps auto-scaling the axis
      expect(
        buildGraphConfig(entities, 'statistics', undefined, defaults),
      ).to.not.have.any.keys('min_y_axis', 'max_y_axis', 'fit_y_data');
    });
  });
});
