import { stateActive } from '@hass/common/entity/state_active';
import { OFF, UNAVAILABLE, UNKNOWN } from '@hass/data/entity/entity';
import { describe, expect, it } from 'vitest';
import { createState as s } from '../../test-helpers';

describe('stateActive', () => {
  it('ignores off and missing readings for a cleaning reminder', () => {
    const reminder = s('binary_sensor.clean', 'on');
    expect(stateActive(reminder)).to.be.true;
    for (const state of [OFF, UNKNOWN, UNAVAILABLE]) {
      expect(stateActive(reminder, state), state).to.be.false;
    }
  });

  it('keeps an acknowledged alert active until it returns to idle', () => {
    expect(stateActive(s('alert.clean', 'on'))).to.be.true;
    expect(stateActive(s('alert.clean', OFF))).to.be.true;
    expect(stateActive(s('alert.clean', 'idle'))).to.be.false;
  });

  it('treats a button with no last press as active unless unavailable', () => {
    expect(stateActive(s('button.reset', UNKNOWN))).to.be.true;
    expect(stateActive(s('button.reset', UNAVAILABLE))).to.be.false;
  });

  it('uses the domain’s active states for other entities set in YAML', () => {
    for (const [domain, active, ...inactive] of [
      ['alarm_control_panel', 'armed_home', 'disarmed'],
      ['cover', 'open', 'closed'],
      ['device_tracker', 'home', 'not_home'],
      ['person', 'home', 'not_home'],
      ['lawn_mower', 'mowing', 'docked', 'paused'],
      ['lock', 'unlocked', 'locked'],
      ['media_player', 'playing', 'standby', 'paused'],
      ['vacuum', 'cleaning', 'idle', 'docked', 'paused'],
      ['valve', 'open', 'closed'],
      ['plant', 'problem', 'ok'],
      ['group', 'on', 'not_home'],
      ['timer', 'active', 'idle'],
      ['camera', 'streaming', 'idle'],
    ] as const) {
      const entity = s(`${domain}.test`, active);
      expect(stateActive(entity), `${domain} ${active}`).to.be.true;
      for (const state of inactive) {
        expect(stateActive(entity, state), `${domain} ${state}`).to.be.false;
      }
    }
  });
});
