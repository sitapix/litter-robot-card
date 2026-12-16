import { dropDefaults } from '@/config/normalize';
import {
  type Config,
  GRAPH_DEFAULTS,
  type GraphSectionConfig,
  type PetConfig,
} from '@type/config';
import { describe, expect, expectTypeOf, it } from 'vitest';

describe('dropDefaults', () => {
  it('removes only the defaults for the saved layout and preserves extra dashboard fields', () => {
    expectTypeOf<{ picture: undefined }>().not.toExtend<Partial<Config>>();
    expectTypeOf<{ show_actions: undefined }>().not.toExtend<Partial<Config>>();
    const saved = {
      device_id: 'lr-1',
      layout: 'compact',
      picture: 'none',
      show_actions: true,
      show_controls: false,
      grid_options: { columns: 6 },
    } as const;
    dropDefaults(saved);
    expect(saved).to.deep.equal({
      device_id: 'lr-1',
      layout: 'compact',
      show_actions: true,
      grid_options: { columns: 6 },
    });
  });

  it('keeps graph choices without changing the sections shared with the card', () => {
    const weight: GraphSectionConfig = Object.freeze({
      ...GRAPH_DEFAULTS.weight,
      presentation: 'statistics',
      days_to_show: 7,
      entities: [],
    });
    const saved: PetConfig = {
      show_pets: true,
      weight,
      visits: {
        ...GRAPH_DEFAULTS.visits,
        presentation: 'off',
        collapsed: false,
      },
    };

    dropDefaults(saved);
    const expected = {
      weight: { presentation: 'statistics', days_to_show: 7 },
      visits: { presentation: 'off' },
    };
    expect(saved).toEqual(expected);
    expect(weight.entities).toEqual([]);
    dropDefaults(saved);
    expect(saved).toEqual(expected);
  });

  const normalized = (config: Config) => {
    dropDefaults(config);
    return config;
  };

  it('should drop an empty weight object', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { entities: [] },
    });
    expect(config).not.to.have.property('weight');
  });

  it('should drop the default hours_to_show but keep the display and entities', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: {
        presentation: 'history',
        entities: ['sensor.pet_weight'],
        hours_to_show: GRAPH_DEFAULTS.weight.hours_to_show,
      },
    });
    expect(config.weight).to.deep.equal({
      presentation: 'history',
      entities: ['sensor.pet_weight'],
    });
  });

  it('should drop hide_names and whole_numbers when false', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { hours_to_show: 48, hide_names: false },
      visits: { whole_numbers: false },
    });
    expect(config.weight).to.deep.equal({ hours_to_show: 48 });
    expect(config).not.to.have.property('visits');
  });

  it('should keep hide_names and whole_numbers when true', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { hide_names: true },
      visits: { whole_numbers: true },
    });
    expect(config.weight).to.deep.equal({ hide_names: true });
    expect(config.visits).to.deep.equal({ whole_numbers: true });
  });

  it('should keep a non-default hours_to_show', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { hours_to_show: 48 },
    });
    expect(config.weight).to.deep.equal({ hours_to_show: 48 });
  });

  it('should keep statistics options and the statistics presentation', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: {
        presentation: 'statistics',
        days_to_show: 60,
        period: 'week',
        stat_types: ['mean', 'max'],
        chart_type: 'bar',
      },
    });
    expect(config.weight).to.deep.equal({
      presentation: 'statistics',
      days_to_show: 60,
      period: 'week',
      stat_types: ['mean', 'max'],
      chart_type: 'bar',
    });
  });

  it('should drop default statistics values and keep the history presentation', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: {
        presentation: 'history',
        days_to_show: 30,
        period: 'day',
        stat_types: [],
        chart_type: 'line',
      },
    });
    expect(config.weight).to.deep.equal({ presentation: 'history' });
  });

  it('keeps Automatic when it is chosen for the weight graph period', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { presentation: 'statistics', period: 'auto' },
    });
    expect(config.weight?.period).to.equal('auto');
  });

  it('only writes a nonempty stat selection', () => {
    expect(normalized({ device_id: 'lr-1', stats: [] }).stats).to.be.undefined;
    expect(
      normalized({ device_id: 'lr-1', stats: ['status'] }).stats,
    ).to.deep.equal(['status']);
  });

  it('should drop an empty visits object', () => {
    const config = normalized({
      device_id: 'lr-1',
      visits: { entities: [] },
    });
    expect(config).not.to.have.property('visits');
  });

  it('should drop the visits defaults but keep the display and entities', () => {
    const config = normalized({
      device_id: 'lr-1',
      visits: {
        presentation: 'statistics',
        entities: ['sensor.ellie_visits_today'],
        days_to_show: 30,
        period: 'day',
        chart_type: 'bar-stack',
        stat_types: ['change'],
      },
    });
    expect(config.visits).to.deep.equal({
      presentation: 'statistics',
      entities: ['sensor.ellie_visits_today'],
    });
  });

  it('should drop default weight stat_types', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: {
        days_to_show: 60,
        stat_types: ['mean', 'max', 'min'],
      },
    });
    expect(config.weight).to.deep.equal({ days_to_show: 60 });
  });

  it('should keep non-default visits options', () => {
    const config = normalized({
      device_id: 'lr-1',
      visits: {
        presentation: 'history',
        hours_to_show: 48,
        stat_types: ['sum'],
        chart_type: 'line',
      },
    });
    expect(config.visits).to.deep.equal({
      presentation: 'history',
      hours_to_show: 48,
      stat_types: ['sum'],
      chart_type: 'line',
    });
  });

  it('should drop collapsed when false', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { hours_to_show: 48, collapsed: false },
      visits: { days_to_show: 14, collapsed: false },
    });
    expect(config.weight).to.deep.equal({ hours_to_show: 48 });
    expect(config.visits).to.deep.equal({ days_to_show: 14 });
  });

  it('should keep collapsed when true', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { collapsed: true },
      visits: { collapsed: true },
    });
    expect(config.weight).to.deep.equal({ collapsed: true });
    expect(config.visits).to.deep.equal({ collapsed: true });
  });

  it('should clean weight and visits independently', () => {
    const config = normalized({
      device_id: 'lr-1',
      weight: { hours_to_show: 48 },
      visits: { entities: [] },
    });
    expect(config.weight).to.deep.equal({ hours_to_show: 48 });
    expect(config.visits).to.be.undefined;
  });
});
