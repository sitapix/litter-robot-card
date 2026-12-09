import {
  DEFAULT_MODEL,
  hasGlobeMotion,
  pictureModel,
  type AccessoryFamily,
  type ModelKey,
} from '@common/robot-model';
import { CONFIG_DEFAULTS, type RobotColor } from '@type/config';
import {
  FITTED_IMAGES,
  GLOBE_CLIPS,
  GLOBE_OPENING,
  RAMP_ART,
  ROBOT_IMAGES,
} from './assets';

/** The width every robot photo is drawn at inside a ramp drawing. */
const PHOTO_WIDTH = 560;

/** A ramp to draw over the robot's photo, and where the photo sits in it. */
export interface Ramp {
  src: string;

  /** The photo's place in the ramp drawing, as CSS percentages of the drawing */
  photo: { left: string; top: string; width: string };
}

const percent = (part: number, whole: number): string =>
  `${(part / whole) * 100}%`;

/**
 * The ramp for a family of robots, in the colour asked for.
 * @param {AccessoryFamily} family - The robot's family
 * @param {RobotColor} [color] - The ramp's colour
 * @returns {Ramp} The drawing and the photo's place in it
 */
export const resolveRamp = (
  family: AccessoryFamily,
  color: RobotColor = CONFIG_DEFAULTS.color,
): Ramp => {
  const art = RAMP_ART[family];
  const [x, y, width, height] = art.viewBox;
  return {
    src: art[color],
    photo: {
      left: percent(-x, width),
      top: percent(-y, height),
      width: percent(PHOTO_WIDTH, width),
    },
  };
};

/** What the cleaning illustration is drawn from. */
export interface GlobeMotion {
  clip: string;
  mask: string;
}

/**
 * The cleaning illustration for a robot, which exists only for a model known
 * to have its clip. Any other robot, or one that cannot be told apart, has
 * none and keeps its photo.
 */
export const resolveGlobeMotion = (
  model: string | null | undefined,
  serial: string | null | undefined,
  color: RobotColor = CONFIG_DEFAULTS.color,
  artwork?: ModelKey,
): GlobeMotion | undefined => {
  if (!hasGlobeMotion(model, serial, artwork)) return undefined;
  const clip = GLOBE_CLIPS[`${pictureModel(model, serial, artwork)!}-${color}`];
  return clip ? { clip, mask: GLOBE_OPENING } : undefined;
};

/**
 * Resolves the robot image URL for a device's model/serial and the configured
 * color, falling back to {@link DEFAULT_MODEL} and white. A model chosen in
 * the config is drawn in place of the device's own.
 */
export const resolveRobotImage = (
  model: string | null | undefined,
  serial: string | null | undefined,
  color: RobotColor = CONFIG_DEFAULTS.color,
  withHopper = false,
  artwork?: ModelKey,
): string => {
  const known = pictureModel(model, serial, artwork);
  const key = `${known ?? DEFAULT_MODEL}-${color}` as const;
  return (
    (withHopper && known ? FITTED_IMAGES[key] : undefined) ??
    ROBOT_IMAGES[key] ??
    ROBOT_IMAGES[`${DEFAULT_MODEL}-${CONFIG_DEFAULTS.color}`]
  );
};
