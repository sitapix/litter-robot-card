import { litterRobotHelpUrl } from '@common/litterrobot-help';
import {
  litterRobotAdvice,
  litterRobotStatusPresentation,
  needsAttention,
} from '@common/litterrobot-status';
import { describe, expect, it } from 'vitest';

const STATUS_CODES = [
  'br',
  'ccc',
  'ccp',
  'cd',
  'csf',
  'csi',
  'cst',
  'df1',
  'df2',
  'dfs',
  'dhf',
  'dpf',
  'ec',
  'hpf',
  'off',
  'offline',
  'otf',
  'p',
  'pd',
  'pwrd',
  'pwru',
  'rdy',
  'scf',
  'sdf',
  'spf',
];

describe('litterrobot-help.ts', () => {
  describe('litterRobotAdvice', () => {
    it('has a next step for every status that needs the owner', () => {
      for (const code of STATUS_CODES.filter((code) =>
        needsAttention(litterRobotStatusPresentation(code).severity),
      )) {
        expect(litterRobotAdvice(code), code).to.be.a('string');
      }
    });

    it('says nothing while the robot is ready or working', () => {
      for (const code of ['rdy', 'ccc', 'ccp', 'cd', 'cst', 'ec', 'off']) {
        expect(litterRobotAdvice(code), code).to.be.undefined;
      }
    });

    it('ignores case and missing states', () => {
      expect(litterRobotAdvice('BR')).to.equal(litterRobotAdvice('br'));
      expect(litterRobotAdvice(undefined)).to.be.undefined;
      expect(litterRobotAdvice('unavailable')).to.be.undefined;
    });
  });

  describe('litterRobotHelpUrl', () => {
    it('links the article for the robot the fault is on', () => {
      expect(litterRobotHelpUrl('br', 'lr5')).to.contain(
        'litter-robot-5-bonnet-removed',
      );
      expect(litterRobotHelpUrl('br', 'lre')).to.contain(
        'litter-robot-evo-bonnet-removed',
      );
      expect(litterRobotHelpUrl('otf', 'lr4')).to.contain('over-torque-fault');
      expect(litterRobotHelpUrl('pd', 'lr3')).to.contain('pinch-sensor');
    });

    it('treats the LR5 Pro as an LR5', () => {
      expect(litterRobotHelpUrl('hpf', 'lr5-pro')).to.equal(
        litterRobotHelpUrl('hpf', 'lr5'),
      );
    });

    it('links the matching LR3 and LR4 fault guides', () => {
      for (const family of ['lr3', 'lr4'] as const) {
        for (const code of ['br', 'csf', 'pd', 'dfs']) {
          expect(litterRobotHelpUrl(code, family), code).to.contain(
            `litter-robot-${family.slice(-1)}-`,
          );
        }
      }
    });

    it('returns nothing when no article names the fault', () => {
      expect(litterRobotHelpUrl('dfs', 'lr5')).to.be.undefined;
      expect(litterRobotHelpUrl('p', 'lr4')).to.be.undefined;
    });
  });
});
