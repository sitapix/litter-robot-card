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
});
