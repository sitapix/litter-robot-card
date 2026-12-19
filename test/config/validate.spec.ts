import { assertConfig, assertPetConfig } from '@/config/validate';
import { describe, expect, it } from 'vitest';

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
        layout: 'full',
        picture: 'small',
        gauges: 'tanks',
        details: 'expanded',
        show_pets: false,
        stats: ['status', 'last_seen'],
        weight: { presentation: 'trend', entities: ['sensor.ada_weight'] },
        visits: { presentation: 'statistics', days_to_show: 14 },
      }),
    ).not.to.throw();
    expect(
      pet({
        pets: ['pet-1'],
        show_pets: true,
        weight: { presentation: 'trend' },
      }),
    ).not.to.throw();
    expect(pet({})).not.to.throw();
  });

  it('accepts distinct robots with their own names, artwork and reminders', () => {
    expect(
      robot({
        robots: [
          { device_id: 'first' },
          {
            device_id: 'second',
            color: 'black',
            title: 'Upstairs',
            cleaning_entity: 'input_boolean.clean',
          },
          { device_id: 'third', artwork: 'lr4' },
        ],
      }),
    ).not.toThrow();
  });

  it.each(
    [
      'second',
      [{}],
      [{ device_id: ' ' }],
      [],
      [{ device_id: 'first', title: 18 }],
      [{ device_id: 'second' }, { device_id: 'second' }],
      [{ device_id: 'second', layout: 'compact' }],
      [{ device_id: 'second', color: 'pink' }],
      [{ device_id: 'second', colour: 'black' }],
      [{ device_id: 'second', stats: ['status'] }],
    ].map((robots) => ({ robots })),
  )('rejects invalid or duplicate robots in $robots', ({ robots }) => {
    expect(robot({ robots })).toThrow('robots');
  });

  it('points to misplaced settings when a list and single-robot options are mixed', () => {
    const robots = [{ device_id: 'a' }, { device_id: 'b' }];
    expect(robot({ robots, device_id: 'a' })).toThrow('Move device_id');
    expect(robot({ robots, color: 'black' })).toThrow('Move color');
    expect(robot({ robots: [{ device_id: 'a', show_actions: true }] })).toThrow(
      'applies to the whole card',
    );
    expect(robot({ robots: [{ device_id: 'a' }] })).not.toThrow();
  });

  it('lets the picker start from a card with no robot chosen', () => {
    expect(robot({ device_id: '' })).not.to.throw();
  });

  it('asks for a robot when there is no device', () => {
    expect(robot({})).to.throw('Choose a Litter-Robot');
    expect(robot(null)).to.throw('needs a card configuration');
    expect(pet([])).to.throw('needs a card configuration');
  });

  it('leaves keys that are Home Assistant’s or another card’s alone', () => {
    expect(
      robot({
        device_id: 'lr-1',
        grid_options: { columns: 6 },
        visibility: [],
        card_mod: { style: '' },
      }),
    ).not.to.throw();
  });

  it('names the setting that is wrong, and what it may be', () => {
    const base = { device_id: 'lr-1' };
    expect(robot({ ...base, color: 'pink' })).to.throw(
      'The setting color must be one of: white, black.',
    );
    expect(robot({ ...base, layout: 'tiny' })).to.throw(
      'The setting layout must be one of: full, compact.',
    );
    expect(robot({ ...base, layout: 'compact' })).not.to.throw();
    expect(robot({ ...base, show_pets: 'yes' })).to.throw(
      'The setting show_pets must be true or false.',
    );
    expect(robot({ ...base, stats: 'status' })).to.throw(
      'The setting stats must be a list.',
    );
    expect(robot({ ...base, stats: ['cycles'] })).to.throw(
      'The setting stats has "cycles"',
    );
    expect(robot({ ...base, artwork: 'lr6' })).to.throw(
      'The setting artwork must be one of: auto, lr3, lr4, lr5, lr5-pro, lre.',
    );
    expect(robot({ ...base, artwork: 'lr5-pro' })).not.to.throw();
    expect(robot({ ...base, picture: 'huge' })).to.throw(
      'The setting picture must be one of: large, medium, small, none.',
    );
    expect(robot({ ...base, picture: 'none' })).not.to.throw();
    expect(robot({ ...base, picture_side: 'right' })).to.throw(
      'The setting picture_side must be one of: start, end.',
    );
    expect(robot({ ...base, picture_side: 'end' })).not.to.throw();
    expect(robot({ ...base, button_style: 'blue' })).to.throw(
      'The setting button_style must be one of: tinted, filled.',
    );
    expect(robot({ ...base, button_style: 'filled' })).not.to.throw();
    expect(robot({ ...base, hopper_artwork: true })).to.throw(
      'The setting hopper_artwork must be one of: auto, installed, none.',
    );
    expect(robot({ ...base, hopper_artwork: 'none' })).not.to.throw();
    expect(robot({ ...base, hopper_status: 'never' })).to.throw(
      'The setting hopper_status must be one of: attention, always.',
    );
    expect(robot({ ...base, controls_style: 'drawer' })).to.throw(
      'The setting controls_style must be one of: card, popup, popover, sheet.',
    );
    expect(robot({ ...base, controls_style: 'sheet' })).not.to.throw();
    expect(robot({ ...base, levels: 'tall' })).to.throw(
      'The setting levels must be one of: stacked, side_by_side.',
    );
    expect(robot({ ...base, gauges: 'dials' })).to.throw(
      'The setting gauges must be one of: bars, tanks.',
    );
    expect(robot({ ...base, show_actions: 'hidden' })).to.throw(
      'The setting show_actions must be true or false.',
    );
    expect(robot({ ...base, picture: 'auto' })).to.throw(
      'The setting picture must be one of: large, medium, small, none.',
    );
    expect(robot({ ...base, details: 'open' })).to.throw(
      'The setting details must be one of: responsive, sheet, collapsed, expanded.',
    );
    expect(robot({ ...base, title: 5 })).to.throw(
      'The setting title must be text.',
    );
    expect(pet({ show_pets: 'no' })).to.throw(
      'The setting show_pets must be true or false.',
    );
  });

  it('checks inside a graph section', () => {
    const base = { device_id: 'lr-1' };
    expect(robot({ ...base, weight: { presentation: 'chart' } })).to.throw(
      'The setting weight.presentation must be one of: off, trend, history, statistics.',
    );
    expect(robot({ ...base, visits: { days_to_show: 0 } })).to.throw(
      'The setting visits.days_to_show must be a number above 0.',
    );
    expect(pet({ weight: { collapsed: 'no' } })).to.throw(
      'The setting weight.collapsed must be true or false.',
    );
    expect(pet({ visits: 'on' })).to.throw('The setting visits needs');
  });

  it('refuses a key a graph section does not take, naming the ones it does', () => {
    expect(
      robot({ device_id: 'lr-1', visits: { graph_type: 'statistics' } }),
    ).to.throw('The setting visits.graph_type is not one this card knows.');
    expect(pet({ weight: { kitties: [] } })).to.throw(
      'It takes: presentation, entities,',
    );
  });
});
