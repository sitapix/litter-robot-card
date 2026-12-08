import {
  hopperStatusPresentation,
  reportedHopperInstallation,
} from '@common/hopper-status';
import { expect } from 'chai';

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

describe('reportedHopperInstallation', () => {
  it('gives explicit connections precedence, even when the last status disagrees', () => {
    expect(reportedHopperInstallation('empty', 'off')).to.equal(false);
    expect(reportedHopperInstallation('offline', 'on')).to.equal(true);
    for (const unavailable of ['unknown', 'unavailable', null]) {
      expect(reportedHopperInstallation('ready', unavailable)).to.be.undefined;
    }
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
      expect(reportedHopperInstallation(state), state).to.equal(true);
    }
    for (const state of [
      undefined,
      'disabled',
      'offline',
      'unknown',
      'motor_disconnected',
      'unexpected',
    ]) {
      expect(reportedHopperInstallation(state), state).to.be.undefined;
    }
  });
});
