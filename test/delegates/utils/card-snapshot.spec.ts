import { faceActions } from '@common/action-reading';
import { deviceControls } from '@common/device-controls';
import { hopperFitted } from '@common/hopper-status';
import { statusLine } from '@common/status-line';
import {
  petSnapshot,
  type RobotSnapshot,
  robotSnapshot,
} from '@delegates/utils/card-snapshot';
import type { PlottedSensor } from '@delegates/utils/graph-config';
import type { HomeAssistant } from '@hass/types';
import { household } from '@test/helpers/registries';
import { type Config, type SingleConfig, STAT_ITEMS } from '@type/config';
import { describe, expect, it } from 'vitest';
import { HALL, house, ROBOT } from '../../../demo/house';

// the demo's house: a robot and two pets, Ada and Bo, as the integration
// registers them
/** The reading of a card with one robot. */
const only = (snapshot: RobotSnapshot) => snapshot.robots[0]!;

describe('card-snapshot.ts', () => {
  const hass = (changes: Partial<HomeAssistant> = {}): HomeAssistant =>
    ({ ...house(), ...changes }) as unknown as HomeAssistant;
  const entities = (plotted: PlottedSensor[]) =>
    plotted.map(({ entity }) => entity);
  const card = (config: Partial<SingleConfig> = {}): Config => ({
    device_id: ROBOT,
    ...config,
  });

  describe('robotSnapshot', () => {
    it('leaves feeder controls out of both single and grouped cards', () => {
      const home = hass(
        household({
          box: { status: 'sensor.box_status' },
          food: {
            model: 'Feeder-Robot',
            night_light_switch: 'switch.food_light',
            panel_lockout: 'switch.food_lock',
            power_status: 'binary_sensor.food_power',
          },
        }),
      );
      const feeder = { device_id: 'food' };
      expect(only(robotSnapshot(home, feeder)).duty).toBeUndefined();
      const group = robotSnapshot(home, {
        robots: [feeder, { device_id: 'box' }],
      });
      expect(only(group).duty).toBeUndefined();
      expect(group.watched.filter(Boolean)).toEqual(['sensor.box_status']);
    });

    it('keeps three robots in the configured order and rejects a cat as a robot', () => {
      const home = hass(
        household(
          {
            first: { name: 'Laundry', litter_box: 'vacuum.laundry' },
            second: { name: 'Hall', litter_box: 'vacuum.hall' },
            third: { name: 'Basement', litter_box: 'vacuum.basement' },
          },
          [{ id: 'ada', name: 'Ada', visits: 'sensor.ada_visits_today' }],
        ),
      );
      const config = {
        robots: [
          { device_id: 'first' },
          { device_id: 'third' },
          { device_id: 'ada' },
          { device_id: 'second' },
        ],
      };
      const first = robotSnapshot(home, config);
      expect(first.robots.map((row) => row.duty?.name)).toEqual([
        'Laundry',
        'Basement',
        undefined,
        'Hall',
      ]);
      expect(first.pets.map((pet) => pet.name)).toEqual(['Ada']);
      const next = robotSnapshot(
        home,
        {
          robots: [
            { device_id: 'first' },
            { device_id: 'second' },
            { device_id: 'third' },
          ],
        },
        first,
      );
      expect(next.robots[1]).toBe(first.robots[3]);
      expect(next.robots[2]).toBe(first.robots[1]);
    });

    it('distinguishes duplicate names by model and then vacuum, without saving a generated title', () => {
      const home = hass(
        household({
          hall: {
            name: 'Robot',
            model: 'Litter-Robot 4',
            litter_box: 'vacuum.hall',
          },
          office: {
            name: 'Robot',
            model: 'Litter-Robot 5',
            litter_box: 'vacuum.office',
          },
          laundry: {
            name: 'Robot',
            model: 'Litter-Robot 5',
            litter_box: 'vacuum.laundry',
          },
        }),
      );
      const robots = [
        { device_id: 'hall' },
        { device_id: 'office' },
        { device_id: 'laundry' },
      ];
      const first = robotSnapshot(home, { robots });
      expect(first.robots.map((row) => row.config.title)).toEqual([
        'Robot · Litter-Robot 4',
        'Robot · Litter-Robot 5 · vacuum.office',
        'Robot · Litter-Robot 5 · vacuum.laundry',
      ]);
      expect(robots[0]).toEqual({ device_id: 'hall' });
      const next = robotSnapshot(
        home,
        { robots: [...robots].reverse() },
        first,
      );
      expect(next.robots[0]).toBe(first.robots[2]);
    });

    it('watches each robot separately and shares one set of pet histories', () => {
      const home = house({ count: 2 }) as unknown as HomeAssistant;
      const config = {
        robots: [
          { device_id: ROBOT },
          { device_id: HALL, cleaning_entity: 'input_boolean.hall' },
        ],
      };
      const first = robotSnapshot(home, config);
      expect(first.watched).to.include.members([
        'sensor.laundry_status_code',
        'sensor.hall_status_code',
        'input_boolean.hall',
      ]);
      expect(first.robots[0]!.watched).not.toContain('sensor.hall_status_code');
      expect(first.robots[1]!.watched).not.toContain(
        'sensor.laundry_status_code',
      );
      expect(
        first.watched.filter((id) => id === 'sensor.ada_visits_today'),
      ).toHaveLength(1);
      const next = robotSnapshot(
        home,
        { robots: [{ device_id: ROBOT }, { device_id: HALL, title: 'Hall' }] },
        first,
      );
      expect(next.robots[0]).toBe(first.robots[0]);
      expect(next.robots[1]).not.toBe(first.robots[1]);
      expect(next.pets).toBe(first.pets);
      const compact = robotSnapshot(
        home,
        { ...config, layout: 'compact' },
        next,
      );
      expect(compact.watched).not.toContain('sensor.ada_visits_today');
      expect(compact.pets).toHaveLength(0);
    });

    // Entity maps in home-assistant/core@2026.12.2, homeassistant/components/litterrobot.
    // The display registry omits disabled entities. A robot's own weight
    // reading never belongs in the household's list of pets.
    for (const model of ['lr3', 'lr4'] as const) {
      it(`uses only the ${model} entities enabled by default`, () => {
        const home = house({ model }) as unknown as HomeAssistant;
        const snapshot = robotSnapshot(home, card({ stats: [...STAT_ITEMS] }));
        const { watched, pets } = snapshot;
        const { duty, stats } = only(snapshot);
        const robot = duty!;
        const controls = deviceControls(robot, home.states)!;
        expect(controls.timing.schedule).to.be.empty;
        expect(controls.filter).to.deep.equal({
          next: undefined,
          change: undefined,
        });
        expect(controls.lights.nightLight).to.be.undefined;
        expect(robot.online).to.be.undefined;
        expect(robot.power_status).to.be.undefined;
        expect(robot.sleeping).to.be.undefined;
        expect(robot.hopper_connected).to.be.undefined;
        expect(pets.map((pet) => pet.name)).to.deep.equal(['Ada', 'Bo']);
        expect(
          statusLine(robot, home).chips.map((chip) => chip.kind),
        ).to.deep.equal(['status']);
        expect(watched).to.include.members([
          'sensor.laundry_status_code',
          'select.laundry_cycle_delay',
          'switch.laundry_panel_lockout',
        ]);
        const common = [
          'status_changed',
          'last_seen',
          'status',
          'waste_drawer',
        ];
        const keys = stats.map((stat) => stat.key);
        if (model === 'lr3') {
          expect(keys).to.have.members(common);
          expect(faceActions(robot)).to.deep.equal([
            'vacuum',
            'reset_waste_drawer',
          ]);
          expect(controls.reset).to.be.undefined;
          expect(controls.timing.sleepStart).to.equal(
            'time.laundry_sleep_mode_start_time',
          );
          expect(watched).to.include.members([
            'time.laundry_sleep_mode_start_time',
            'switch.laundry_night_light_mode',
          ]);
          expect(watched).not.to.include(
            'sensor.laundry_sleep_mode_start_time',
          );
        } else {
          expect(keys).to.have.members([
            ...common,
            'pet_weight',
            'litter_level',
            'hopper_status',
          ]);
          expect(faceActions(robot)).to.deep.equal(['vacuum']);
          expect(controls.reset).to.equal('button.laundry_reset');
          expect(controls.timing.sleepStart).to.be.undefined;
          expect(hopperFitted(robot, home.states, false)).to.be.false;
          expect(watched).to.include.members([
            'binary_sensor.laundry_laser_dirty',
            'sensor.laundry_hopper_status',
            'select.laundry_globe_light',
            'select.laundry_globe_brightness',
            'select.laundry_brightness_level',
          ]);
        }
      });

      it(`reads ${model} offline from the status code and picks up optional sensors when enabled`, () => {
        const config = card({ stats: ['total_cycles', 'hopper_connected'] });
        const home = house({
          model,
          states: { status_code: 'offline' },
        }) as unknown as HomeAssistant;
        const before = robotSnapshot(home, config);
        expect(statusLine(only(before).duty!, home).chips[0]).to.include({
          kind: 'offline',
          entity: 'sensor.laundry_status_code',
        });
        const enabled = house({
          model,
          diagnostics: true,
          hopper: true,
          states: { sleeping: 'on' },
        }) as unknown as HomeAssistant;
        const after = robotSnapshot(enabled, config, before);
        expect(after.watched).to.include.members([
          'binary_sensor.laundry_power_status',
          'binary_sensor.laundry_sleeping',
        ]);
        expect(statusLine(only(after).duty!, enabled).chips[0]?.kind).to.equal(
          'sleeping',
        );
        expect(only(after).stats.map((stat) => stat.key)).to.deep.equal(
          model === 'lr3'
            ? ['total_cycles']
            : ['total_cycles', 'hopper_connected'],
        );
      });
    }

    it('finds the robot, its pets, their sensors and its stats', () => {
      const snapshot = robotSnapshot(
        hass(),
        card({ stats: ['pet_weight', 'next_filter_replacement'] }),
      );
      expect(only(snapshot).stats.map((s) => s.key)).to.deep.equal([
        'pet_weight',
        'next_filter_replacement',
      ]);
      expect(snapshot.watched).to.include.members([
        'sensor.laundry_pet_weight',
        'sensor.laundry_sleep_mode_end_time',
        'sensor.laundry_next_filter_replacement',
        'select.laundry_cycle_delay',
      ]);
      expect(only(snapshot).duty?.name).to.equal('Laundry Robot');
      expect(snapshot.pets.map(({ name }) => name)).to.deep.equal([
        'Ada',
        'Bo',
      ]);
      expect(snapshot.trends?.weight).to.deep.equal([
        'sensor.ada_weight',
        'sensor.bo_weight',
      ]);
      expect(snapshot.trends?.visits).to.deep.equal([
        'sensor.ada_visits_today',
        'sensor.bo_visits_today',
      ]);
      expect(snapshot.plotted).to.deep.equal({ weight: [], visits: [] });
      expect(only(snapshot).stats).to.not.be.empty;
    });

    it('watches the robot, the pets’ sensors and the cleaning reminder', () => {
      const { watched } = robotSnapshot(
        hass(),
        card({ cleaning_entity: 'input_boolean.clean' }),
      );
      expect(watched).to.include.members([
        'sensor.laundry_status_code',
        'sensor.laundry_litter_level',
        'sensor.ada_weight',
        'sensor.bo_visits_today',
        'input_boolean.clean',
      ]);
    });

    it('plots the sensors a graph lists, in place of the pets’', () => {
      const { plotted } = robotSnapshot(
        hass(),
        card({
          weight: { presentation: 'trend', entities: ['sensor.scale'] },
        }),
      );
      expect(entities(plotted.weight)).to.deep.equal(['sensor.scale']);
    });

    it('keeps chosen pet visits in order while weight follows the pet list', () => {
      const home = hass();
      const ids = ['sensor.bo_visits_today', 'sensor.ada_visits_today'];
      const first = robotSnapshot(home, card());
      const chosen = robotSnapshot(
        home,
        card({ visits: { entities: ids } }),
        first,
      );
      expect(entities(chosen.plotted.visits)).toEqual(ids);
      expect(chosen.trends?.visits).toEqual([]);
      expect(chosen.trends?.weight).toBe(first.trends?.weight);
      expect(chosen.plotted.weight).toBe(first.plotted.weight);
      const hidden = robotSnapshot(home, card({ show_pets: false }), chosen);
      expect(hidden.trends).toBeUndefined();
      expect(entities(hidden.plotted.weight)).toEqual(first.trends?.weight);
    });

    it('leaves the pets out where the card has no room for them', () => {
      expect(robotSnapshot(hass(), card({ layout: 'compact' })).pets).to.be
        .empty;
      expect(
        robotSnapshot(
          hass(),
          card({
            show_pets: false,
            weight: { presentation: 'off' },
            visits: { presentation: 'off' },
          }),
        ).pets,
      ).to.be.empty;
      // a graph still needs them, for its sensors and avatars
      expect(
        robotSnapshot(hass(), card({ show_pets: false })).pets,
      ).to.have.length(2);
    });

    it('keeps collapsed trends separate and leaves invisible scales unwatched', () => {
      const home = hass();
      const collapsed = robotSnapshot(
        home,
        card({ weight: { collapsed: true } }),
      );
      expect(
        collapsed.plotted.weight.map(({ pet, place }) => [pet, place]),
      ).toEqual([
        [collapsed.pets[0], 0],
        [collapsed.pets[1], 1],
      ]);
      expect(collapsed.trends?.weight).toEqual([]);
      const entities = ['sensor.scale'];
      for (const config of [
        card({ layout: 'compact', weight: { entities } }),
        card({ weight: { entities, presentation: 'off' } }),
      ]) {
        const snapshot = robotSnapshot(home, config);
        expect(snapshot.plotted.weight).toEqual([]);
        expect(snapshot.watched).not.toContain('sensor.scale');
      }
    });

    it('has nothing for a robot it cannot find', () => {
      const snapshot = robotSnapshot(
        hass(),
        card({ device_id: 'gone', cleaning_entity: 'input_boolean.clean' }),
      );
      expect(only(snapshot).duty).to.be.undefined;
      expect(snapshot.pets).to.be.empty;
      expect(only(snapshot).stats).to.be.empty;
      expect(snapshot.watched).to.deep.equal(['input_boolean.clean']);
    });

    it('keeps what did not change, so nothing is drawn again for it', () => {
      const config = card();
      const first = robotSnapshot(hass(), config);
      // the registries were sent again, unchanged
      expect(robotSnapshot(hass(), config, first)).to.equal(first);

      // a pet renamed: the pets change, the robot does not
      const renamed = hass();
      (renamed.devices['pet-ada'] as { name: string }).name = 'Ada Lovelace';
      const next = robotSnapshot(renamed, config, first);
      expect(next.pets).to.not.equal(first.pets);
      expect(next.pets[0]?.name).to.equal('Ada Lovelace');
      expect(next.robots).to.equal(first.robots);
      expect(only(next).duty).to.equal(only(first).duty);
      expect(only(next).stats).to.equal(only(first).stats);
      // Names changed, but the same sensors still supply each week.
      expect(next.trends).to.equal(first.trends);
    });
  });

  describe('petSnapshot', () => {
    it('shows every pet, or only those the card names', () => {
      expect(petSnapshot(hass(), {}).pets).to.have.length(2);
      const ada = petSnapshot(hass(), { pets: ['pet-ada'] });
      expect(ada.pets.map(({ name }) => name)).to.deep.equal(['Ada']);
      expect(entities(ada.plotted.weight)).to.deep.equal(['sensor.ada_weight']);
      expect(ada.watched).to.include('sensor.ada_visits_today');
      expect(ada.watched).to.not.include('sensor.bo_weight');
    });

    it('keeps itself while the registries say the same', () => {
      const first = petSnapshot(hass(), {});
      expect(petSnapshot(hass(), {}, first)).to.equal(first);
    });

    it('plots only the pets’ own sensors by default', () => {
      const { plotted } = petSnapshot(hass(), {});
      expect(entities(plotted.weight)).to.deep.equal([
        'sensor.ada_weight',
        'sensor.bo_weight',
      ]);
      expect(entities(plotted.visits)).to.deep.equal([
        'sensor.ada_visits_today',
        'sensor.bo_visits_today',
      ]);
    });
  });
});
