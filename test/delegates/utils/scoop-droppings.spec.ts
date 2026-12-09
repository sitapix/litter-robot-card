import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { Config } from '@type/config';
import { expect } from 'chai';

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
    pet_weight: 'sensor.lr_pet_weight',
    last_seen: 'sensor.lr_last_seen',
    total_cycles: 'sensor.lr_total_cycles',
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
});
