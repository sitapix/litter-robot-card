import { hopperFitted, hopperStatusPresentation } from '@common/hopper-status';
import type { HassEntities } from '@hass/ws/types';
import { describe, expect, it } from 'vitest';

describe('hopper-status.ts', () => {
  it('reads Enabled as ready, whatever its case', () => {
    expect(hopperStatusPresentation('Enabled')).to.deep.equal({
      label: 'LitterHopper ready',
      severity: 'none',
    });
  });

  it('keeps all four LR5 hopper conditions distinct when connectivity is unreported', () => {
    for (const [state, label] of Object.entries({
      ready: 'LitterHopper ready',
      litter_low: 'Refill LitterHopper',
      jammed: 'LitterHopper jammed',
      offline: 'LitterHopper offline',
    })) {
      const result = hopperStatusPresentation(state);
      expect(result.label).to.equal(label);
      expect(result.severity === 'none').to.equal(state === 'ready');
    }
  });

  it('asks for a refill as a warning and reports a jam as an error', () => {
    expect(hopperStatusPresentation('Empty').severity).to.equal('warning');
    expect(hopperStatusPresentation('offline').severity).to.equal('warning');
    expect(hopperStatusPresentation('jammed').severity).to.equal('error');
  });

  it('says a removed hopper is disconnected, whatever its status', () => {
    expect(hopperStatusPresentation('Enabled', 'off')).to.deep.equal({
      label: 'LitterHopper disconnected',
      severity: 'none',
    });
  });

  it('reports motor faults as errors when connected', () => {
    for (const state of [
      'motor_fault_short',
      'motor_ot_amps',
      'motor_disconnected',
    ]) {
      expect(hopperStatusPresentation(state, 'on').severity, state).to.equal(
        'error',
      );
    }
  });

  it('says so when connected with no status yet', () => {
    expect(hopperStatusPresentation(undefined, 'on').label).to.equal(
      'LitterHopper connected',
    );
  });

  it('reads unknown as unavailable', () => {
    expect(hopperStatusPresentation('unknown')).to.deep.equal({
      label: 'LitterHopper status unavailable',
      severity: 'none',
    });
  });
});

describe('hopperFitted', () => {
  const STATUS = 'sensor.hopper_status';
  const CONNECTED = 'binary_sensor.hopper_connected';

  /** Home Assistant's states, with these entities in these states. */
  const states = (given: Record<string, string | undefined>): HassEntities =>
    Object.fromEntries(
      Object.entries(given)
        .filter(([, state]) => state !== undefined)
        .map(([entity_id, state]) => [entity_id, { entity_id, state }]),
    ) as unknown as HassEntities;

  /** What a robot with both entities says, given what it said before. */
  const both = (status: string, connected: string, before = false) =>
    hopperFitted(
      { hopper_status: STATUS, hopper_connected: CONNECTED },
      states({ [STATUS]: status, [CONNECTED]: connected }),
      before,
    );

  /** What a robot with only a status entity says. */
  const statusOnly = (status: string | undefined, before = false) =>
    hopperFitted(
      { hopper_status: STATUS },
      states({ [STATUS]: status }),
      before,
    );

  it('has none on a robot that registers no hopper entity', () => {
    expect(hopperFitted({}, states({}), true)).to.be.false;
    expect(hopperFitted(undefined, undefined, true)).to.be.false;
  });

  it('takes the connection entity’s word over the status', () => {
    expect(both('empty', 'off', true)).to.be.false;
    expect(both('offline', 'on')).to.be.true;
  });

  it('keeps what was last confirmed while the connection says nothing', () => {
    for (const unavailable of ['unknown', 'unavailable']) {
      expect(both('ready', unavailable, true), unavailable).to.be.true;
      expect(both('ready', unavailable, false), unavailable).to.be.false;
    }
    expect(
      hopperFitted(
        { hopper_status: STATUS, hopper_connected: CONNECTED },
        states({ [STATUS]: 'ready' }),
        true,
      ),
    ).to.be.true;
  });

  it('recognizes a working or faulted hopper when only a status is available', () => {
    for (const state of [
      'Enabled',
      'ready',
      'empty',
      'litter_low',
      'jammed',
      'motor_fault_short',
      'motor_ot_amps',
    ]) {
      expect(statusOnly(state), state).to.be.true;
    }
  });

  it('leaves the last word in place for a status that does not settle it', () => {
    for (const state of [
      undefined,
      'disabled',
      'offline',
      'unknown',
      'motor_disconnected',
      'unexpected',
    ]) {
      expect(statusOnly(state, false), state).to.be.false;
      expect(statusOnly(state, true), state).to.be.true;
    }
  });
});
