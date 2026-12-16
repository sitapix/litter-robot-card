// @vitest-environment node

import { type RobotDevice, robotPicture } from '@cards/robot/picture';
import { MODELS } from '@common/robot-model';
import {
  type Config,
  MODEL_KEYS,
  ROBOT_COLORS,
  type SingleConfig,
} from '@type/config';
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const imageName = (...args: Parameters<typeof robotPicture>) =>
  basename(fileURLToPath(robotPicture(...args).src));

describe('picture.ts', () => {
  const lr3: RobotDevice = { model: 'Litter-Robot 3', serial_number: 'LR3C01' };
  const lr4: RobotDevice = { model: 'Litter-Robot 4', serial_number: 'LR4C01' };
  const lr5: RobotDevice = { model: 'Litter-Robot 5', serial_number: 'LR5C01' };
  const pro: RobotDevice = {
    model: 'Litter-Robot 5 Pro',
    serial_number: 'LR5-02-40',
  };
  const card = (config: Partial<SingleConfig> = {}): Config => ({
    device_id: 'lr-1',
    ...config,
  });

  describe('the photo', () => {
    it('loads a distinct file for every model, colour and fitted hopper', () => {
      const photos = new Set<string>();
      for (const artwork of MODEL_KEYS) {
        for (const color of ROBOT_COLORS) {
          for (const fitted of MODELS[artwork].accessories
            ? [false, true]
            : [false]) {
            const { src } = robotPicture(
              undefined,
              card({ artwork, color }),
              fitted,
            );
            expect(existsSync(new URL(src)), src).to.be.true;
            expect(basename(fileURLToPath(src))).to.match(
              new RegExp(`^${artwork}-${color}[.-]`),
            );
            expect(photos.has(src), src).to.be.false;
            photos.add(src);
          }
        }
      }
    });

    it('tells the robot from what the integration reports, serial first', () => {
      expect(imageName(lr4, card())).to.equal('lr4-white.avif');
      expect(imageName(pro, card({ color: 'black' }))).to.equal(
        'lr5-pro-black-no-hopper.avif',
      );
      expect(
        imageName({ model: 'Litter-Robot 5', serial_number: 'LR4-12' }, card()),
      ).to.equal('lr4-white.avif');
    });

    it('draws the model chosen in place of the robot’s own', () => {
      expect(imageName(lr4, card({ artwork: 'lre', color: 'black' }))).to.equal(
        'lre-black.avif',
      );
    });

    it('draws a robot it cannot tell as the default model, without a hopper', () => {
      const unknown = { model: 'Something new' };
      expect(
        imageName(
          unknown,
          card({ color: 'black', hopper_artwork: 'installed' }),
        ),
      ).to.equal('lr5-black-no-hopper.avif');
      expect(imageName(undefined, undefined)).to.equal(
        'lr5-white-no-hopper.avif',
      );
    });
  });

  describe('the hopper', () => {
    it('is drawn when the robot reports one, unless told otherwise', () => {
      expect(imageName(lr5, card(), true)).to.equal('lr5-white.avif');
      expect(imageName(lr5, card(), false)).to.equal(
        'lr5-white-no-hopper.avif',
      );
      expect(imageName(lr5, card({ hopper_artwork: 'none' }), true)).to.equal(
        'lr5-white-no-hopper.avif',
      );
      expect(
        imageName(lr4, card({ hopper_artwork: 'installed' }), false),
      ).to.equal('lr4-white-with-hopper.avif');
    });

    it('is drawn only on a model that has one drawn', () => {
      expect(imageName(lr3, card({ hopper_artwork: 'installed' }))).to.equal(
        'lr3-white.avif',
      );
    });
  });

  describe('what the editor offers', () => {
    it('offers the hopper for a model that has it drawn', () => {
      expect(robotPicture(pro, card()).offers.accessories).to.be.true;
      expect(robotPicture(lr4, card()).offers.accessories).to.be.true;
      expect(robotPicture(lr3, card()).offers.accessories).to.be.false;
      expect(robotPicture({ model: 'Whisker' }, card()).offers.accessories).to
        .be.false;
      expect(robotPicture(lr3, card({ artwork: 'lr4' })).offers.accessories).to
        .be.true;
    });
  });
});
