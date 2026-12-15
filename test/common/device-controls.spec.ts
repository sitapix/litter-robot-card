import { deviceControls } from '@common/device-controls';
import type { HassEntities } from '@hass/ws/types';
import { describe, expect, it } from 'vitest';

describe('device-controls.ts', () => {
  // the entities Home Assistant reports a state for
  const reporting = (...ids: string[]) =>
    Object.fromEntries(
      ids.map((id) => [id, { entity_id: id, state: 'on' }]),
    ) as unknown as HassEntities;

  it('offers nothing to a robot with no settings, so there is nothing to open', () => {
    expect(deviceControls({}, reporting())).to.be.undefined;
    expect(deviceControls({ name: 'Laundry', reset: null }, reporting())).to.be
      .undefined;
  });

  it('lists the action buttons only while the card’s face hides them', () => {
    const duty = {
      litter_box: 'vacuum.box',
      reset_waste_drawer: 'button.drawer',
    };
    expect(deviceControls(duty, reporting())).to.be.undefined;
    expect(deviceControls(duty, reporting(), true)?.actions).to.deep.equal([
      'vacuum',
      'reset_waste_drawer',
    ]);
    // a robot with no action to offer still has nothing to open
    expect(deviceControls({}, reporting(), true)).to.be.undefined;
  });

  it('counts a registered setting only while it reports a state', () => {
    const duty = {
      night_light: 'light.night',
      next_filter_replacement: 'sensor.filter',
      change_filter: 'button.filter',
      sleep_schedule: { monday: { enabled: 'switch.monday' } },
    };
    expect(deviceControls(duty, reporting())).to.be.undefined;
    expect(deviceControls(duty, undefined)).to.be.undefined;

    const controls = deviceControls(
      duty,
      reporting('sensor.filter', 'switch.monday'),
    );
    expect(controls?.filter).to.deep.equal({
      next: 'sensor.filter',
      change: undefined,
    });
    expect(controls?.lights.nightLight).to.be.undefined;
    expect(controls?.timing.schedule).to.deep.equal([
      {
        day: 'monday',
        index: 0,
        enabled: 'switch.monday',
        start: undefined,
        end: undefined,
      },
    ]);
  });

  it('keeps only the schedule’s days that report something, in the week’s order', () => {
    const controls = deviceControls(
      {
        sleep_schedule: {
          sunday: { start: 'time.sunday_start' },
          tuesday: { enabled: 'switch.tuesday', end: 'time.tuesday_end' },
          monday: { enabled: 'switch.monday' },
        },
      },
      reporting('time.sunday_start', 'switch.tuesday', 'time.tuesday_end'),
    );
    expect(
      controls?.timing.schedule.map(({ day, index }) => [day, index]),
    ).to.deep.equal([
      ['tuesday', 1],
      ['sunday', 6],
    ]);
  });

  it('folds the globe light and its brightness into a dimmable night light', () => {
    const duty = {
      night_light: 'light.night',
      globe_light: 'select.globe',
      globe_brightness: 'select.globe_brightness',
      night_light_switch: 'switch.night',
      brightness_level: 'select.panel',
    };
    expect(
      deviceControls(duty, reporting('light.night'))?.lights,
    ).to.deep.equal({
      nightLight: {
        entity: 'light.night',
        mode: 'select.globe',
        preset: 'select.globe_brightness',
      },
      globeLight: undefined,
      nightLightSwitch: undefined,
      globeBrightness: undefined,
      panelBrightness: 'select.panel',
      panelLock: undefined,
    });
    // without the light, the globe's own settings stand alone
    expect(deviceControls(duty, reporting())?.lights).to.include({
      globeLight: 'select.globe',
      globeBrightness: 'select.globe_brightness',
      nightLightSwitch: undefined,
    });
  });

  it('gives a Litter-Robot 3 its plain night light and its one nightly time', () => {
    const controls = deviceControls(
      {
        night_light_switch: 'switch.night',
        sleep_start: 'time.sleep',
        cycle_delay: 'select.delay',
        reset: 'button.reset',
      },
      reporting(),
    );
    expect(controls?.lights.nightLightSwitch).to.equal('switch.night');
    expect(controls?.timing).to.deep.equal({
      cycleDelay: 'select.delay',
      schedule: [],
      sleepStart: 'time.sleep',
    });
    expect(controls?.reset).to.equal('button.reset');
  });
});
