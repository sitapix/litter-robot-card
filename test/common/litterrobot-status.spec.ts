import {
  canLitterRobotCycle,
  isLitterRobotDrawerStatus,
  isLitterRobotSettled,
  isLitterRobotWaitingToCycle,
  litterRobotEffectiveStatus,
  litterRobotPlainLabel,
  litterRobotStatusPresentation,
  needsAttention,
} from '@common/litterrobot-status';
import { describe, expect, it } from 'vitest';

describe('litterrobot-status.ts', () => {
  it('should map rdy to good presentation', () => {
    const p = litterRobotStatusPresentation('rdy');
    expect(p.icon).to.equal('mdi:check-circle-outline');
    expect(p.severity).to.equal('none');
    expect(p.sign).to.equal('none');
  });

  it('should map offline to offline icon', () => {
    const p = litterRobotStatusPresentation('offline');
    expect(p.icon).to.equal('mdi:cloud-off-outline');
  });

  it('should map ccp to active', () => {
    const p = litterRobotStatusPresentation('ccp');
    expect(p.icon).to.equal('mdi:autorenew');
  });

  it('should treat unknown codes as unavailable styling', () => {
    const p = litterRobotStatusPresentation('not_a_real_code');
    expect(p.icon).to.equal('mdi:help-circle-outline');
  });

  it('should handle unknown and unavailable states', () => {
    expect(litterRobotStatusPresentation('unknown').icon).to.equal(
      'mdi:help-circle-outline',
    );
    expect(litterRobotStatusPresentation('unavailable').icon).to.equal(
      'mdi:help-circle-outline',
    );
    expect(litterRobotStatusPresentation(null).icon).to.equal(
      'mdi:help-circle-outline',
    );
  });

  describe('isLitterRobotDrawerStatus', () => {
    it('is true for the drawer-full statuses, in any case', () => {
      for (const code of ['dfs', 'sdf', 'DFS']) {
        expect(isLitterRobotDrawerStatus(code)).to.be.true;
      }
    });

    it('is false for other or missing statuses', () => {
      for (const code of [
        'rdy',
        'df1',
        'df2',
        'unavailable',
        '',
        undefined,
        null,
      ]) {
        expect(isLitterRobotDrawerStatus(code)).to.be.false;
      }
    });
  });

  describe('needsAttention', () => {
    const asks = (code: string | undefined): boolean =>
      needsAttention(litterRobotStatusPresentation(code).severity);

    it('is true for warnings and faults', () => {
      for (const code of [
        'df1',
        'dfs',
        'p',
        'pd',
        'br',
        'csf',
        'dhf',
        'offline',
      ]) {
        expect(asks(code), code).to.be.true;
      }
    });

    it('is false when the robot is ready, busy, off or unknown', () => {
      for (const code of ['rdy', 'ccp', 'cd', 'off', '', undefined]) {
        expect(asks(code), String(code)).to.be.false;
      }
    });
  });
});

describe('litterRobotPlainLabel', () => {
  it('keeps the countdown in a single status value for stats', () => {
    expect(litterRobotPlainLabel('df1', 'en')).to.equal(
      'Drawer almost full (2 cycles left)',
    );
    expect(litterRobotPlainLabel('df2', 'en')).to.equal(
      'Drawer almost full (1 cycle left)',
    );
  });

  it('gives plain words for a jargon status to an English viewer', () => {
    expect(litterRobotPlainLabel('cst', 'en')).to.equal('Waiting to clean');
    expect(litterRobotPlainLabel('DHF', 'en-GB')).to.equal('Position fault');
    expect(litterRobotPlainLabel('otf', 'en_US')).to.equal('Overloaded globe');
  });

  it('defers to Home Assistant for statuses that already read plainly', () => {
    expect(litterRobotPlainLabel('rdy', 'en')).to.be.undefined;
    expect(litterRobotPlainLabel('br', 'en')).to.be.undefined;
  });

  it('defers for any other language', () => {
    expect(litterRobotPlainLabel('cst', 'ja')).to.be.undefined;
    expect(litterRobotPlainLabel('cst', 'entirely-made-up')).to.be.undefined;
    expect(litterRobotPlainLabel('cst', undefined)).to.be.undefined;
  });

  it('defers for a code it has never seen or a state that is not a code', () => {
    expect(litterRobotPlainLabel('new_code_2030', 'en')).to.be.undefined;
    expect(litterRobotPlainLabel('Cat sensor timing', 'en')).to.be.undefined;
    expect(litterRobotPlainLabel('unavailable', 'en')).to.be.undefined;
    expect(litterRobotPlainLabel(undefined, 'en')).to.be.undefined;
    expect(litterRobotPlainLabel(null, 'en')).to.be.undefined;
    expect(litterRobotPlainLabel(7, 'en')).to.be.undefined;
  });

  describe('litterRobotEffectiveStatus', () => {
    it('is the reported status, in lower case', () => {
      expect(litterRobotEffectiveStatus('RDY')).to.equal('rdy');
      expect(litterRobotEffectiveStatus('ccp', 'on')).to.equal('ccp');
      expect(litterRobotEffectiveStatus(undefined)).to.be.undefined;
    });

    it('is offline once the robot drops off the cloud, whatever it last said', () => {
      expect(litterRobotEffectiveStatus('rdy', 'off')).to.equal('offline');
    });
  });

  describe('cycle predicates', () => {
    it('lets a cycle be asked for unless the robot cannot run one', () => {
      for (const code of ['rdy', 'ccc', 'df1', 'p']) {
        expect(canLitterRobotCycle(code), code).to.be.true;
      }
      for (const code of [
        'cd',
        'off',
        'dfs',
        'sdf',
        'offline',
        'unavailable',
      ]) {
        expect(canLitterRobotCycle(code), code).to.be.false;
      }
    });

    it('knows where a finished cycle leaves the robot', () => {
      for (const code of ['rdy', 'ccc', 'df1', 'df2', 'dfs']) {
        expect(isLitterRobotSettled(code), code).to.be.true;
      }
      for (const code of ['ccp', 'cst', 'p', 'sdf', undefined]) {
        expect(isLitterRobotSettled(code), String(code)).to.be.false;
      }
    });

    it('tells waiting to clean from cleaning', () => {
      expect(isLitterRobotWaitingToCycle('cst')).to.be.true;
      expect(isLitterRobotWaitingToCycle('ccp')).to.be.false;
    });
  });
});
