import {
  accessoryFamily,
  artworkChoice,
  DEFAULT_MODEL,
  detectModelKey,
  hasGlobeMotion,
  pictureModel,
} from '@common/robot-model';
import { expect } from 'chai';

describe('robot-model.ts', () => {
  it('selects the ramp for confirmed models and respects the serial before the label', () => {
    expect(accessoryFamily('Litter-Robot 5 Pro', null)).to.equal('lr5');
    expect(accessoryFamily(undefined, 'lr5-02')).to.equal('lr5');
    expect(accessoryFamily('Litter-Robot 5', 'LR4-12')).to.equal('lr4');
    expect(accessoryFamily('Litter-Robot 5', 'LRE-01')).to.be.undefined;
    expect(accessoryFamily('Connect', 'LR3C01')).to.be.undefined;
    expect(accessoryFamily('Whisker', null)).to.be.undefined;
  });

  describe('serial prefix (authoritative)', () => {
    it('maps LR5 serial to lr5', () => {
      expect(
        detectModelKey('Litter-Robot 5', 'LR5-02-40-01-2604-08431D'),
      ).to.equal('lr5');
    });

    it('maps LR5 serial + Pro model to lr5-pro', () => {
      expect(
        detectModelKey('Litter-Robot 5 Pro', 'LR5-02-40-01-2604-08431D'),
      ).to.equal('lr5-pro');
    });

    it('maps LR4 serial to lr4 regardless of model string', () => {
      expect(detectModelKey('Litter-Robot 4', 'LR4-12-34')).to.equal('lr4');
    });

    it('maps LR3 serial to lr3', () => {
      expect(detectModelKey('Litter-Robot 3 Connect', 'LR3C012345')).to.equal(
        'lr3',
      );
    });

    it('maps LRE serial to lre (Litter-Robot Evo)', () => {
      expect(detectModelKey(null, 'LRE-99-00')).to.equal('lre');
    });

    it('is case-insensitive and trims the serial', () => {
      expect(detectModelKey(null, '  lr4-aa  ')).to.equal('lr4');
    });

    it('prefers the serial over a mismatched model string', () => {
      expect(detectModelKey('Litter-Robot 4', 'LR5-xx')).to.equal('lr5');
    });
  });

  describe('model string fallback (no recognized serial)', () => {
    it('detects Evo from the model name', () => {
      expect(detectModelKey('Litter-Robot Evo', null)).to.equal('lre');
    });

    it('detects 5 + Pro from the model name', () => {
      expect(detectModelKey('Litter-Robot 5 Pro', '')).to.equal('lr5-pro');
    });

    it('detects 5 from the model name', () => {
      expect(detectModelKey('Litter-Robot 5', undefined)).to.equal('lr5');
    });

    it('detects 4 from the model name', () => {
      expect(detectModelKey('Litter-Robot 4', null)).to.equal('lr4');
    });

    it('detects 3 from the model name', () => {
      expect(detectModelKey('Litter-Robot 3 Connect', null)).to.equal('lr3');
    });
  });

  describe('default', () => {
    it('falls back to DEFAULT_MODEL when nothing matches', () => {
      expect(detectModelKey(null, null)).to.equal(DEFAULT_MODEL);
      expect(detectModelKey('Feeder-Robot', 'FR-1')).to.equal(DEFAULT_MODEL);
    });
  });

  describe('hasGlobeMotion', () => {
    it('is true only for a device that says it is a Litter-Robot 5', () => {
      expect(hasGlobeMotion('Litter-Robot 5', 'LR5C000001')).to.be.true;
      expect(hasGlobeMotion('Litter-Robot 5', undefined)).to.be.true;
    });

    it('does not guess: a Pro, another robot and an unknown device are not', () => {
      expect(hasGlobeMotion('Litter-Robot 5 Pro', 'LR5P000001')).to.be.false;
      expect(hasGlobeMotion('Litter-Robot 4', 'LR4C000001')).to.be.false;
      // the serial prefix alone could be a Pro
      expect(hasGlobeMotion(undefined, 'LR5C000001')).to.be.false;
      expect(hasGlobeMotion(undefined, undefined)).to.be.false;
      expect(hasGlobeMotion('Litter-Robot 5', 'LR4C000001')).to.be.false;
    });
  });

  describe('pictureModel', () => {
    it('is the model chosen for the picture, else the device identified', () => {
      expect(pictureModel('Litter-Robot 5', 'LR5C000001', 'lr3')).to.equal(
        'lr3',
      );
      expect(pictureModel('Litter-Robot 4', 'LR4C000001')).to.equal('lr4');
    });

    it('does not guess at a device it cannot identify', () => {
      expect(pictureModel('Whisker', null)).to.be.undefined;
    });
  });

  describe('a picture chosen in the config', () => {
    it('is no choice when left automatic', () => {
      expect(artworkChoice(undefined)).to.be.undefined;
      expect(artworkChoice({})).to.be.undefined;
      expect(artworkChoice({ artwork: 'auto' })).to.be.undefined;
      expect(artworkChoice({ artwork: 'lr4' })).to.equal('lr4');
    });

    it('decides the accessories and the motion over the device', () => {
      expect(
        accessoryFamily('Litter-Robot 3', 'LR3C000001', 'lr5-pro'),
      ).to.equal('lr5');
      expect(accessoryFamily('Litter-Robot 5', 'LR5C000001', 'lre')).to.be
        .undefined;
      expect(hasGlobeMotion('Litter-Robot 4', 'LR4C000001', 'lr5')).to.be.true;
      expect(hasGlobeMotion('Litter-Robot 5', 'LR5C000001', 'lr5-pro')).to.be
        .false;
    });
  });
});
