import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { Config } from '@type/config';
import { describe, expect, it } from 'vitest';

const e = (
  domain: string,
  name: string,
  state: string = 'on',
  attributes = {},
): HassEntity =>
  ({
    entity_id: `${domain}.${name}`,
    state,
    attributes,
    last_changed: '2024-06-01T12:00:00+00:00',
  }) as HassEntity;

describe('scoop-droppings.ts', () => {
  const deviceId = 'lr-device-1';

  const mockHass = {
    devices: {
      [deviceId]: {
        id: deviceId,
        name: 'Living Room LR',
      },
    },
    entities: {
      'sensor.lr_waste': {
        entity_id: 'sensor.lr_waste',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'waste_drawer',
      },
      'sensor.lr_litter': {
        entity_id: 'sensor.lr_litter',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'litter_level',
      },
      'sensor.other_device': {
        entity_id: 'sensor.other_device',
        device_id: 'other',
        platform: 'litterrobot',
        translation_key: 'waste_drawer',
      },
      'sensor.lr_pet_weight': {
        entity_id: 'sensor.lr_pet_weight',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'pet_weight',
      },
      'sensor.lr_last_seen': {
        entity_id: 'sensor.lr_last_seen',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'last_seen',
      },
      'sensor.lr_total_cycles': {
        entity_id: 'sensor.lr_total_cycles',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'total_cycles',
      },
      'sensor.lr_status': {
        entity_id: 'sensor.lr_status',
        device_id: deviceId,
        platform: 'litterrobot',
        translation_key: 'status_code',
      },
    },
    states: {
      'sensor.lr_waste': e('sensor', 'lr_waste', '42'),
      'sensor.lr_litter': e('sensor', 'lr_litter', '7.5'),
      'sensor.other_device': e('sensor', 'other_device', '99'),
      'sensor.lr_pet_weight': e('sensor', 'lr_pet_weight', '10.5'),
      'sensor.lr_last_seen': e(
        'sensor',
        'lr_last_seen',
        '2024-06-01T12:00:00+00:00',
      ),
      'sensor.lr_total_cycles': e('sensor', 'lr_total_cycles', '1234'),
      'sensor.lr_status': e('sensor', 'lr_status', 'rdy'),
    },
  } as unknown as HomeAssistant;

  const config: Config = {
    device_id: deviceId,
    weight: { presentation: 'trend' },
    visits: { presentation: 'trend' },
  };

  /** What the robot of {@link mockHass} reports. */
  const robot = {
    name: 'Living Room LR',
    model: null,
    serial_number: null,
    waste_drawer: 'sensor.lr_waste',
    litter_level: 'sensor.lr_litter',
    status: 'sensor.lr_status',
    last_seen: 'sensor.lr_last_seen',
    total_cycles: 'sensor.lr_total_cycles',
    pet_weight: 'sensor.lr_pet_weight',
  };

  it('should return undefined when device is missing', () => {
    expect(scoopDroppings(mockHass, { device_id: 'missing' })).to.be.undefined;
  });

  it('should map device name and only matching device entities to levels', () => {
    expect(scoopDroppings(mockHass, config)).to.deep.equal(robot);
  });

  it("should report the device's model and serial number", () => {
    const hass = {
      ...mockHass,
      devices: {
        [deviceId]: {
          id: deviceId,
          name: 'Living Room LR',
          model: 'Litter-Robot 5',
          serial_number: 'LR5-0001',
        },
      },
    } as unknown as HomeAssistant;

    const report = scoopDroppings(hass, config);
    expect(report?.model).to.equal('Litter-Robot 5');
    expect(report?.serial_number).to.equal('LR5-0001');
  });

  // the pets are their own devices, found by herdKitties; the robot's report
  // is the robot alone, whatever its graphs show
  it("should leave the pets' sensors out of the robot's report", () => {
    const hass = {
      ...mockHass,
      entities: {
        ...mockHass.entities,
        'sensor.cat_weight': {
          entity_id: 'sensor.cat_weight',
          device_id: 'pet-1',
          platform: 'litterrobot',
        },
        'sensor.ellie_visits_today': {
          entity_id: 'sensor.ellie_visits_today',
          device_id: 'pet-1',
          platform: 'litterrobot',
          translation_key: 'visits_today',
        },
      },
      states: {
        ...mockHass.states,
        'sensor.cat_weight': e('sensor', 'cat_weight', '11.2', {
          device_class: 'weight',
        }),
        'sensor.ellie_visits_today': e('sensor', 'ellie_visits_today', '3'),
      },
    } as unknown as HomeAssistant;

    expect(scoopDroppings(hass, config)).to.deep.equal(robot);
    expect(
      scoopDroppings(hass, {
        device_id: deviceId,
        weight: { presentation: 'history', entities: ['sensor.my_cat'] },
      }),
    ).to.deep.equal(robot);
  });

  it('should ignore a visits_today entity on the configured device', () => {
    const hass = {
      ...mockHass,
      entities: {
        ...mockHass.entities,
        'sensor.lr_visits_today': {
          entity_id: 'sensor.lr_visits_today',
          device_id: deviceId,
          platform: 'litterrobot',
          translation_key: 'visits_today',
        },
      },
      states: {
        ...mockHass.states,
        'sensor.lr_visits_today': e('sensor', 'lr_visits_today', '9'),
      },
    } as unknown as HomeAssistant;

    expect(scoopDroppings(hass, config)).to.deep.equal(robot);
  });

  describe('each entity, by its translation key', () => {
    /** The report of a robot with these entities, as `[entity_id, translation_key]`. */
    const reportOf = (entities: [string, string | undefined][]) =>
      scoopDroppings(
        {
          devices: {
            [deviceId]: {
              id: deviceId,
              name: 'Living Room LR',
              model: 'Litter-Robot 5',
            },
          },
          entities: Object.fromEntries(
            entities.map(([entity_id, translation_key]) => [
              entity_id,
              {
                entity_id,
                device_id: deviceId,
                platform: 'litterrobot',
                translation_key,
              },
            ]),
          ),
          states: {},
        } as unknown as HomeAssistant,
        { device_id: deviceId },
      )!;

    it('files every entity the card reads under its field', () => {
      const cases = [
        ['sensor.lr_waste', 'waste_drawer', 'waste_drawer'],
        ['sensor.lr_litter', 'litter_level', 'litter_level'],
        ['sensor.lr_litter_state', 'litter_level_state', 'litter_state'],
        ['button.lr_reset', 'reset', 'reset'],
        ['button.lr_drawer', 'reset_waste_drawer', 'reset_waste_drawer'],
        ['vacuum.r2_poop2_litter_box', 'litter_box', 'litter_box'],
        ['light.globe', 'night_light', 'night_light'],
        ['switch.lr_night_light', 'night_light_mode', 'night_light_switch'],
        ['time.lr_sleep', 'sleep_mode_start_time', 'sleep_start'],
        ['sensor.scoops', 'scoops_saved_count', 'scoops_saved'],
        ['sensor.filter', 'next_filter_replacement', 'next_filter_replacement'],
        ['button.filter', 'change_filter', 'change_filter'],
        ['binary_sensor.drawer', 'drawer_removed', 'drawer_removed'],
        ['binary_sensor.bonnet', 'bonnet_removed', 'bonnet_removed'],
        ['binary_sensor.laser', 'laser_dirty', 'laser_dirty'],
        ['binary_sensor.lr_online', 'online', 'online'],
        ['binary_sensor.lr_sleeping', 'sleeping', 'sleeping'],
        ['binary_sensor.lr_power', 'power_status', 'power_status'],
        ['select.lr_globe_light', 'globe_light', 'globe_light'],
        ['select.lr_globe_brightness', 'globe_brightness', 'globe_brightness'],
        ['select.lr_panel_brightness', 'brightness_level', 'brightness_level'],
        ['select.lr_cycle_delay', 'cycle_delay', 'cycle_delay'],
        ['switch.lr_panel_lockout', 'panel_lockout', 'panel_lockout'],
        ['sensor.lr_total_cycles', 'total_cycles', 'total_cycles'],
        ['sensor.lr_last_seen', 'last_seen', 'last_seen'],
        ['sensor.lr_status', 'status_code', 'status'],
        ['sensor.hopper', 'hopper_status', 'hopper_status'],
        ['binary_sensor.hopper', 'hopper_connected', 'hopper_connected'],
      ] as const;
      const report = reportOf(cases.map(([id, key]) => [id, key]));
      for (const [id, key, field] of cases) {
        expect(report[field], key).to.equal(id);
      }
    });

    it('groups each day of the sleep schedule, whatever the entities are called', () => {
      const report = reportOf([
        ['time.end', 'sleep_mode_end_time_tuesday'],
        ['switch.quiet', 'sleep_mode_tuesday'],
        ['time.start', 'sleep_mode_start_time_tuesday'],
        ['switch.friday', 'sleep_mode_friday'],
      ]);
      expect(report.sleep_schedule).to.deep.equal({
        tuesday: {
          enabled: 'switch.quiet',
          start: 'time.start',
          end: 'time.end',
        },
        friday: { enabled: 'switch.friday' },
      });
    });

    it('takes the control, not the read-only sensor that shares its key', () => {
      const report = reportOf([
        ['sensor.lr_sleep_start', 'sleep_mode_start_time'],
        ['sensor.lr_night_light_mode', 'night_light_mode'],
      ]);
      expect(report.sleep_start).to.be.undefined;
      expect(report.night_light_switch).to.be.undefined;
    });

    it('leaves out an entity with no key, or one the card does not read', () => {
      const report = reportOf([
        ['sensor.lr_mystery', 'unknown_key'],
        ['sensor.lr_metadata', 'model'],
        ['sensor.lr_inherited', 'constructor'],
        ['sensor.lr_unkeyed', undefined],
      ]);
      expect(Object.keys(report)).to.have.members([
        'name',
        'model',
        'serial_number',
      ]);
    });
  });
});
