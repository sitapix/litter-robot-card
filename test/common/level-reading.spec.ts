import { formatLevelPercent, levelReading } from '@common/level-reading';
import { describe, expect, it } from 'vitest';

const level = (state: string | number, unit?: string) => ({
  state: String(state),
  attributes: unit ? { unit_of_measurement: unit } : {},
});

const litter = (state: string | number, word?: unknown) =>
  levelReading('litter', level(state, '%'), { word });

const waste = (state: string | number) =>
  levelReading('waste', level(state, '%'));

describe('level-reading.ts', () => {
  describe('the waste drawer', () => {
    it('keeps the reported percentage while following a full drawer warning', () => {
      const reading = levelReading('waste', level(38, '%'), { cueSaid: true });
      expect(reading)
        .to.include({ fill: 38, severity: 'error', cue: 'Full' })
        .and.not.have.property('sign');
    });

    it('is ok below 80%, a warning until it is full and an error from there', () => {
      expect(
        [0, 50, 79.9, 80, 99, 100, 150].map((n) => waste(n).severity),
      ).to.deep.equal([
        'ok',
        'ok',
        'ok',
        'warning',
        'warning',
        'error',
        'error',
      ]);
    });

    it('signs how near full it is, and ends in an octagon once full', () => {
      expect(waste(10)).to.include({ cue: '' }).and.not.have.property('sign');
      expect(waste(60)).to.include({ cue: '' }).and.not.have.property('sign');
      expect(waste(90)).to.include({ cue: 'Almost full', sign: 'warning' });
      expect(waste(100)).to.include({ cue: 'Full', sign: 'fault' });
    });

    it('says "full" after a number counted in percent, and nothing else', () => {
      expect(waste(46).caption).to.equal('full');
      expect(waste(91).caption).to.equal('full');
      expect(levelReading('waste', level(46)).caption).to.equal('');
      expect(waste('unavailable').caption).to.equal('');
    });
  });

  describe('the litter', () => {
    it('estimates the litter state from the unrounded percentage', () => {
      for (const [percent, cue, severity] of [
        [0, 'Empty', 'error'],
        [0.1, 'Refill', 'error'],
        [34.88, 'Refill', 'error'],
        [35, 'Low', 'caution'],
        [68.9, 'Low', 'caution'],
        [69.99, 'Low', 'caution'],
        [70, '', 'ok'],
        [100, '', 'ok'],
      ] as const) {
        expect(litter(percent), `${percent}%`).to.include({ cue, severity });
      }
    });

    it('names its state after the number, and signs it once it needs a refill', () => {
      expect(litter(100))
        .to.include({ cue: '', caption: '' })
        .and.not.have.property('sign');
      expect(litter(40))
        .to.include({ cue: 'Low', caption: 'Low' })
        .and.not.have.property('sign');
      expect(litter(5)).to.include({ cue: 'Refill', sign: 'warning' });
      expect(litter(0)).to.include({ cue: 'Empty', sign: 'fault' });
    });

    it('takes the state the robot reports over the percentage', () => {
      expect(litter(100, 'overfill')).to.include({
        cue: 'Overfilled',
        severity: 'caution',
        sign: 'warning',
      });
      expect(litter(40, 'OPTIMAL')).to.include({ cue: '', severity: 'ok' });
      expect(litter(80, 'low').cue).to.equal('Low');
      expect(litter(60, 'refill').cue).to.equal('Refill');
      expect(litter(60, 'empty').cue).to.equal('Empty');
    });

    it('falls back to the percentage for a word it does not know', () => {
      for (const word of ['unavailable', 'unknown', 'brand_new', '', null, 7]) {
        expect(litter(20, word).cue).to.equal('Refill');
        expect(litter(40, word).cue).to.equal('Low');
        expect(litter(100, word).cue).to.equal('');
      }
    });
  });

  describe('a level with no number', () => {
    it('is drawn plain and empty, with nothing said about it, whatever the word', () => {
      for (const reading of [
        litter('unavailable', 'empty'),
        waste('unknown'),
        levelReading('waste', level('unavailable', '%'), { tanks: true }),
      ]) {
        expect(reading).to.deep.equal({
          reported: false,
          fill: 0,
          severity: 'ok',
          cue: '',
          caption: '',
        });
      }
    });
  });

  it('keeps the last level of a robot out of reach, without judging it', () => {
    const old = (kind: 'litter' | 'waste', n: number | string) =>
      levelReading(kind, level(n, '%'), { stale: true });
    for (const reading of [old('waste', 100), old('litter', 5)]) {
      expect(reading.severity).to.equal('stale');
      expect(reading).to.not.have.property('sign');
    }
    expect(old('waste', 24)).to.include({ severity: 'stale', fill: 24 });
    expect(old('waste', 'unavailable').severity).to.equal('ok');
  });

  it('fills the rail to the nearest real level', () => {
    expect(litter(42).fill).to.equal(42);
    expect(litter(150).fill).to.equal(100);
    expect(waste(-5).fill).to.equal(0);
  });

  it('writes the sign’s words under a tank, and nothing while the level is fine', () => {
    const tank = (n: number) =>
      levelReading('waste', level(n, '%'), { tanks: true }).caption;
    expect([46, 60, 91, 100].map(tank)).to.deep.equal([
      '',
      '',
      'Almost full',
      'Full',
    ]);
    expect(
      levelReading('litter', level(40, '%'), { tanks: true }).caption,
    ).to.equal('Low');
  });

  it('leaves the sign out while the card already says it, but keeps the words', () => {
    const said = levelReading('waste', level(100, '%'), {
      tanks: true,
      cueSaid: true,
    });
    expect(said)
      .to.include({ cue: 'Full', caption: 'Full' })
      .and.not.have.property('sign');
  });

  describe('formatLevelPercent', () => {
    it('rounds to whole percentages in the viewer’s language', () => {
      expect(formatLevelPercent(level('95.35', '%'), 'en')).to.equal('95%');
      expect(formatLevelPercent(level('42.5', '%'), 'en')).to.equal('43%');
      expect(formatLevelPercent(level('26.00', '%'), 'de')).to.equal(
        '26\u00a0%',
      );
    });

    it('pulls an impossible percentage to the nearest real level', () => {
      // a cat standing on a Litter-Robot 4 has reported 730%
      expect(formatLevelPercent(level('730', '%'), 'en')).to.equal('100%');
      expect(formatLevelPercent(level('-5', '%'), 'en')).to.equal('0%');
    });

    it('leaves missing readings and other units to Home Assistant', () => {
      for (const entity of [
        level('unknown', '%'),
        level('unavailable', '%'),
        level('730'),
        level('4.25', 'lb'),
      ]) {
        expect(formatLevelPercent(entity)).to.be.undefined;
      }
    });
  });
});
