import {
  litterReading,
  litterState,
  plausibleLevel,
  wasteReading,
  wasteSeverity,
} from '@common/level-severity';
import { expect } from 'chai';

describe('level-severity.ts', () => {
  describe('wasteSeverity', () => {
    it('is ok below 50%', () => {
      expect(wasteSeverity(0)).to.equal('ok');
      expect(wasteSeverity(49)).to.equal('ok');
    });

    it('is a warning from 50% up to 79%', () => {
      expect(wasteSeverity(50)).to.equal('warning');
      expect(wasteSeverity(79)).to.equal('warning');
    });

    it('is an error at 80% and above, however far above', () => {
      expect(wasteSeverity(80)).to.equal('error');
      expect(wasteSeverity(100)).to.equal('error');
      expect(wasteSeverity(150)).to.equal('error');
    });
  });

  describe('litterState', () => {
    it('names nothing while the level is optimal', () => {
      expect(litterState(100)).to.equal('');
      expect(litterState(30)).to.equal('');
    });

    it('names low, refill and empty as the level falls', () => {
      expect(litterState(29)).to.equal('Low');
      expect(litterState(11)).to.equal('Low');
      expect(litterState(10)).to.equal('Refill');
      expect(litterState(1)).to.equal('Refill');
      expect(litterState(0)).to.equal('Empty');
    });
  });

  describe('litterReading', () => {
    it('is ok while the level is optimal', () => {
      expect(litterReading(100).severity).to.equal('ok');
    });

    it('is a caution while low and an error once it wants refilling', () => {
      expect(litterReading(29).severity).to.equal('caution');
      expect(litterReading(10).severity).to.equal('error');
      expect(litterReading(0).severity).to.equal('error');
    });
  });

  describe('what the sign of a level says', () => {
    it('names the litter state, and ends in an octagon once empty', () => {
      expect(litterReading(100)).to.deep.equal({
        severity: 'ok',
        cue: '',
        spent: false,
      });
      expect(litterReading(20)).to.include({ cue: 'Low' });
      expect(litterReading(0)).to.include({ cue: 'Empty', spent: true });
    });

    it('says how near full the drawer is, and has no word of its own', () => {
      expect(wasteReading(10)).to.deep.equal({
        severity: 'ok',
        cue: '',
        spent: false,
      });
      expect(wasteReading(60)).to.include({ cue: 'Filling up' });
      expect(wasteReading(90)).to.include({ cue: 'Almost full', spent: false });
      expect(wasteReading(100)).to.include({ cue: 'Full', spent: true });
    });
  });

  describe('a litter state the robot reports', () => {
    it('wins over the percentage', () => {
      expect(litterState(100, 'overfill')).to.equal('Overfilled');
      expect(litterReading(100, 'overfill').severity).to.equal('caution');
      // 40% is still optimal in the app, and 20% might be too
      expect(litterState(20, 'OPTIMAL')).to.equal('');
      expect(litterReading(20, 'optimal').severity).to.equal('ok');
      expect(litterState(60, 'low')).to.equal('Low');
      expect(litterState(60, 'refill')).to.equal('Refill');
      expect(litterState(60, 'empty')).to.equal('Empty');
    });

    it('falls back to the percentage for anything it does not know', () => {
      for (const word of ['unavailable', 'unknown', 'brand_new', '', null, 7]) {
        expect(litterState(20, word)).to.equal('Low');
        expect(litterState(100, word)).to.equal('');
      }
    });

    it('names nothing when there is neither a word nor a number', () => {
      expect(litterState(Number.NaN)).to.equal('');
    });
  });

  describe('plausibleLevel', () => {
    const level = (state: string, unit?: string) => ({
      state,
      attributes: unit ? { unit_of_measurement: unit } : {},
    });

    it('pulls an impossible percentage to the nearest real level', () => {
      expect(plausibleLevel(level('730', '%')).state).to.equal('100');
      expect(plausibleLevel(level('-5', '%')).state).to.equal('0');
    });

    it('leaves every other reading exactly as it is', () => {
      for (const entity of [
        level('42.5', '%'),
        level('100', '%'),
        level('unavailable', '%'),
        level('730'),
        level('730', 'lb'),
      ]) {
        expect(plausibleLevel(entity)).to.equal(entity);
      }
    });
  });
});
