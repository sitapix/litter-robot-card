import { activityReading } from '@delegates/utils/activity-reading';
import { robotSnapshot } from '@delegates/utils/card-snapshot';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import { describe, expect, it } from 'vitest';
import { HALL, house, ROBOT } from '../../../demo/house';

const home = (count = 1) => house({ count }) as unknown as HomeAssistant;

const reading = (config: Config, phone = false) => {
  const hass = home(config.robots?.length);
  return activityReading(
    robotSnapshot(hass, config),
    config,
    hass.states,
    phone,
  );
};

describe('activityReading', () => {
  const single: Config = { device_id: ROBOT };
  const both: Config = {
    robots: [
      { device_id: ROBOT, title: 'Upstairs' },
      { device_id: HALL, title: 'Downstairs' },
    ],
  };

  it('holds the pets and today’s log for one robot behind a disclosure', () => {
    const panel = reading(single)!;
    expect(panel).toMatchObject({
      heading: 'card.activity',
      opens: 'inline',
      startsOpen: false,
      pets: { title: 'card.pets', showLast: false },
      log: { statuses: ['sensor.laundry_status_code'], names: {} },
      graphs: [],
      stats: [],
    });
    expect(panel.pets!.list.map((pet) => pet.name)).toEqual(['Ada', 'Bo']);
    expect(panel.log!.pets).toBe(panel.pets!.list);
    expect(panel.lastVisit).toBe(panel.pets!.list);
  });

  it.each([single, both])('follows the screen by default for %o', (config) => {
    expect(reading(config, false)).toMatchObject({
      opens: 'inline',
      startsOpen: false,
    });
    expect(reading(config, true)).toMatchObject({
      opens: 'sheet',
      startsOpen: false,
    });
  });

  it.each([
    ['sheet', 'sheet', false],
    ['collapsed', 'inline', false],
    ['expanded', 'inline', true],
  ] as const)('opens %s as %s', (details, opens, startsOpen) => {
    for (const phone of [true, false]) {
      expect(reading({ ...single, details }, phone)).toMatchObject({
        opens,
        startsOpen,
      });
    }
  });

  it('names what is left when sections are turned off', () => {
    // the log alone
    expect(
      reading({
        ...single,
        show_pets: false,
        weight: { presentation: 'off' },
        visits: { presentation: 'off' },
      }),
    ).toMatchObject({ heading: 'card.activity_only', graphs: [], stats: [] });
    // details alone: the pet list then shows each pet's last visit
    const quiet = reading({ ...single, show_activity: false })!;
    expect(quiet.heading).toBe('card.details');
    expect(quiet.log).toBeUndefined();
    expect(quiet.lastVisit).toBeUndefined();
    expect(quiet.pets!.showLast).toBe(true);
  });

  it('lists a graph of its own only for a metric with sensors to plot', () => {
    const panel = reading({
      ...single,
      show_pets: false,
      weight: { presentation: 'history' },
      visits: { presentation: 'off' },
    })!;
    expect(panel.graphs).toEqual(['weight']);
    expect(panel.pets).toBeUndefined();
  });

  it('has no panel on the compact layout, for a missing robot or with nothing to hold', () => {
    expect(reading({ ...single, layout: 'compact' })).toBeUndefined();
    expect(reading({ ...both, layout: 'compact' })).toBeUndefined();
    expect(reading({ device_id: 'gone' })).toBeUndefined();
    expect(
      reading({
        ...single,
        show_pets: false,
        show_activity: false,
        weight: { presentation: 'off' },
        visits: { presentation: 'off' },
      }),
    ).toBeUndefined();
  });

  it('names each robot’s cycles and stats on a grouped card', () => {
    const panel = reading({ ...both, stats: ['waste_drawer'] })!;
    expect(panel.pets!.title).toBe('card.household_pets');
    expect(panel.log).toMatchObject({
      statuses: ['sensor.laundry_status_code', 'sensor.hall_status_code'],
      names: {
        'sensor.laundry_status_code': 'Upstairs',
        'sensor.hall_status_code': 'Downstairs',
      },
    });
    expect(panel.stats.map(({ name, slots }) => [name, slots.length])).toEqual([
      ['Upstairs', 1],
      ['Downstairs', 1],
    ]);
  });

  it('leaves out a robot whose sensors have no state, and keeps the others’ names', () => {
    const hass = home(2);
    const states = { ...hass.states };
    delete states['sensor.laundry_status_code'];
    delete states['sensor.laundry_waste_drawer'];
    const config = { ...both, stats: ['waste_drawer' as const] };
    const panel = activityReading(
      robotSnapshot(hass, config),
      config,
      states,
      false,
    )!;
    expect(panel.log!.statuses).toEqual(['sensor.hall_status_code']);
    expect(panel.stats.map(({ name }) => name)).toEqual(['Downstairs']);
  });
});
