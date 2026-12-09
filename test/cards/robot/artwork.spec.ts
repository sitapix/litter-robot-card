import {
  resolveGlobeMotion,
  resolveRamp,
  resolveRobotImage,
} from '@cards/robot/artwork';
import { MODEL_KEYS, ROBOT_COLORS } from '@type/config';
import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// the pictures are stand-ins (test/helpers/card-assets-stub.cjs); which one a
// robot gets is the card's own code
describe('artwork.ts', () => {
  it('ships both LR3 finishes as self-contained vector drawings', () => {
    for (const color of ROBOT_COLORS) {
      const file = `lr3-${color}.svg`;
      const source = readFileSync(
        join(__dirname, '../../../src/assets', file),
        'utf8',
      );
      const svg = new window.DOMParser().parseFromString(
        source,
        'image/svg+xml',
      );
      expect(svg.documentElement.localName, file).to.equal('svg');
      expect(svg.querySelector('path'), file).to.exist;
      expect(svg.querySelector('image, feImage, foreignObject'), file).to.be
        .null;
      for (const use of svg.querySelectorAll('use')) {
        const href =
          use.getAttribute('href') ?? use.getAttribute('xlink:href') ?? '';
        expect(href, file).to.match(/^#/);
        expect(svg.getElementById(href.slice(1)), href).to.exist;
      }
    }
  });

  describe('resolveRobotImage', () => {
    it('has a picture of every model in every colour', () => {
      for (const model of MODEL_KEYS) {
        for (const color of ROBOT_COLORS) {
          expect(resolveRobotImage(null, null, color, false, model)).to.equal(
            `img:${model}|${color}`,
          );
        }
      }
    });

    it('tells the device’s model from what the integration reports', () => {
      expect(resolveRobotImage('Litter-Robot 4', 'LR4C000001')).to.equal(
        'img:lr4|white',
      );
    });

    it('draws the chosen model in place of the device’s own', () => {
      expect(
        resolveRobotImage(
          'Litter-Robot 4',
          'LR4C000001',
          'black',
          false,
          'lre',
        ),
      ).to.equal('img:lre|black');
    });

    it('draws a robot it cannot tell as the default model, without a hopper', () => {
      expect(resolveRobotImage('Something new', null, 'black', true)).to.equal(
        'img:lr5|black',
      );
      expect(resolveRobotImage(null, undefined)).to.equal('img:lr5|white');
    });

    it('fits the hopper only on a model that has one drawn', () => {
      expect(resolveRobotImage(null, null, 'white', true, 'lr4')).to.equal(
        'img:lr4|white|hopper',
      );
      expect(resolveRobotImage(null, null, 'white', true, 'lr3')).to.equal(
        'img:lr3|white',
      );
    });
  });

  describe('resolveRamp', () => {
    it('places the photo by the ramp drawing’s own frame', () => {
      // the LR5 ramp is drawn on a 720 × 900 canvas with the photo 4 in, 45 down
      expect(resolveRamp('lr5', 'black')).to.deep.equal({
        src: 'ramp:lr5|black',
        photo: {
          left: `${(4 / 720) * 100}%`,
          top: '5%',
          width: `${(560 / 720) * 100}%`,
        },
      });
      expect(resolveRamp('lr4').src).to.equal('ramp:lr4|white');
      expect(resolveRamp('lr4').photo.width).to.equal(`${(560 / 832) * 100}%`);
    });
  });

  describe('resolveGlobeMotion', () => {
    it('exists only for a standard Litter-Robot 5', () => {
      expect(resolveGlobeMotion(null, null, 'black', 'lr5')).to.deep.equal({
        clip: 'clip:black',
        mask: 'mask',
      });
      expect(resolveGlobeMotion(null, null, 'white', 'lr5-pro')).to.be
        .undefined;
      expect(resolveGlobeMotion('Litter-Robot 4', 'LR4C000001')).to.be
        .undefined;
    });
  });
});
