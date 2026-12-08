import { assertConfig, assertPetConfig } from '@/config/validate';
import { expect } from 'chai';

describe('validate.ts', () => {
  const robot = (config: unknown) => () => assertConfig(config);
  const pet = (config: unknown) => () => assertPetConfig(config);

  it('accepts what the editor writes', () => {
    expect(
      robot({
        type: 'custom:litter-robot-card',
        device_id: 'lr-1',
        title: 'Laundry',
        color: 'black',
        mini: false,
        features: ['hide_pets', 'tank_gauges'],
        footer: ['status', 'last_seen'],
        chonk: { presentation: 'trend', kitties: ['sensor.ada_weight'] },
        visits: { graph_type: 'statistics', days_to_show: 14, hide: false },
      }),
    ).not.to.throw();
    expect(pet({ pets: ['pet-1'], display: 'both' })).not.to.throw();
    expect(pet({})).not.to.throw();
  });

  it('lets the picker start from a card with no robot chosen', () => {
    expect(robot({ device_id: '' })).not.to.throw();
  });

  it('asks for a robot when there is no device', () => {
    expect(robot({})).to.throw('Choose a Litter-Robot');
    expect(robot(null)).to.throw('needs a card configuration');
    expect(pet([])).to.throw('needs a card configuration');
  });

  it('names the setting that is wrong, and what it may be', () => {
    const base = { device_id: 'lr-1' };
    expect(robot({ ...base, color: 'pink' })).to.throw(
      'The setting color must be one of: white, black.',
    );
    expect(robot({ ...base, mini: 'yes' })).to.throw(
      'The setting mini must be true or false.',
    );
    expect(robot({ ...base, features: 'hide_pets' })).to.throw(
      'The setting features must be a list.',
    );
    expect(robot({ ...base, features: ['hide_pest'] })).to.throw(
      'The setting features has "hide_pest"',
    );
    expect(robot({ ...base, footer: ['cycles'] })).to.throw(
      'The setting footer has "cycles"',
    );
    expect(robot({ ...base, hopper_artwork: true })).to.throw(
      'The setting hopper_artwork must be one of: auto, installed, none.',
    );
    expect(robot({ ...base, hopper_artwork: 'none' })).not.to.throw();
    expect(robot({ ...base, controls_style: 'drawer' })).to.throw(
      'The setting controls_style must be one of: card, auto, popover, sheet.',
    );
    expect(robot({ ...base, controls_style: 'sheet' })).not.to.throw();
    expect(robot({ ...base, show_ramp: 'yes' })).to.throw(
      'The setting show_ramp must be true or false.',
    );
    expect(robot({ ...base, title: 5 })).to.throw(
      'The setting title must be text.',
    );
    expect(pet({ display: 'all' })).to.throw(
      'The setting display must be one of: states, graphs, both.',
    );
  });

  it('checks inside a graph section', () => {
    const base = { device_id: 'lr-1' };
    expect(robot({ ...base, chonk: { presentation: 'chart' } })).to.throw(
      'The setting chonk.presentation must be one of: off, trend, graph.',
    );
    expect(robot({ ...base, visits: { days_to_show: 0 } })).to.throw(
      'The setting visits.days_to_show must be a number above 0.',
    );
    expect(pet({ chonk: { hide: 'no' } })).to.throw(
      'The setting chonk.hide must be true or false.',
    );
    expect(pet({ visits: 'on' })).to.throw('The setting visits needs');
  });
});
