import {
  DEFAULT_MODEL,
  identifyModelKey,
  isStandardLr5,
  type ModelKey,
} from '@common/robot-model';
import { DEFAULT_COLOR, type RobotColor } from '@type/config';

/**
 * Bundled robot artwork keyed by `${family}-${color}`.
 *
 * Each `new URL(...)` MUST take a string literal as its first argument: Parcel
 * statically detects only literal `new URL('…', import.meta.url)` calls to emit
 * and rewrite the asset. A variable path (e.g. via a helper) is left as a
 * runtime-relative URL and the image is never copied to `dist/`.
 *
 * The test build stubs this whole module (test/helpers/card-assets-stub.cjs),
 * so the CommonJS test tsconfig never evaluates `import.meta` — hence the
 * per-line `@ts-ignore` (the ESNext main build type-checks `import.meta` fine).
 */
/* eslint-disable @typescript-eslint/ban-ts-comment -- Parcel/ESNext; test tsconfig is CommonJS (card-assets-stub.cjs) */
const ROBOT_IMAGES: Record<`${ModelKey}-${RobotColor}`, string> = {
  // @ts-ignore
  'lr3-white': new URL('../../assets/lr3-white.avif', import.meta.url).href,
  // @ts-ignore
  'lr3-black': new URL('../../assets/lr3-black.avif', import.meta.url).href,
  // @ts-ignore
  'lr4-white': new URL('../../assets/lr4-white.avif', import.meta.url).href,
  // @ts-ignore
  'lr4-black': new URL('../../assets/lr4-black.avif', import.meta.url).href,
  // @ts-ignore
  'lr5-white': new URL('../../assets/lr5-white-no-hopper.webp', import.meta.url)
    .href,
  // @ts-ignore
  'lr5-black': new URL('../../assets/lr5-black-no-hopper.webp', import.meta.url)
    .href,
  'lr5-pro-white': new URL(
    '../../assets/lr5-pro-white-no-hopper.webp',
    // @ts-ignore
    import.meta.url,
  ).href,
  'lr5-pro-black': new URL(
    '../../assets/lr5-pro-black-no-hopper.webp',
    // @ts-ignore
    import.meta.url,
  ).href,
  // @ts-ignore
  'lre-white': new URL('../../assets/lre-white.avif', import.meta.url).href,
  // @ts-ignore
  'lre-black': new URL('../../assets/lre-black.avif', import.meta.url).href,
};

/** Bodies with the model-specific LitterHopper installed. */
const FITTED_IMAGES: Partial<Record<`${ModelKey}-${RobotColor}`, string>> = {
  'lr4-white': new URL(
    '../../assets/lr4-white-with-hopper.webp',
    // @ts-ignore
    import.meta.url,
  ).href,
  'lr4-black': new URL(
    '../../assets/lr4-black-with-hopper.webp',
    // @ts-ignore
    import.meta.url,
  ).href,
  // @ts-ignore
  'lr5-white': new URL('../../assets/lr5-white.avif', import.meta.url).href,
  // @ts-ignore
  'lr5-black': new URL('../../assets/lr5-black.avif', import.meta.url).href,
  // @ts-ignore
  'lr5-pro-white': new URL('../../assets/lr5-pro-white.avif', import.meta.url)
    .href,
  // @ts-ignore
  'lr5-pro-black': new URL('../../assets/lr5-pro-black.avif', import.meta.url)
    .href,
};

/** Transparent foregrounds; both LR5 models take the same ramp. */
const RAMP_IMAGES: Record<'lr4' | 'lr5', Record<RobotColor, string>> = {
  lr4: {
    // @ts-ignore
    white: new URL('../../assets/lr4-ramp-white.svg', import.meta.url).href,
    // @ts-ignore
    black: new URL('../../assets/lr4-ramp-black.svg', import.meta.url).href,
  },
  lr5: {
    // @ts-ignore
    white: new URL('../../assets/lr5-ramp-white.svg', import.meta.url).href,
    // @ts-ignore
    black: new URL('../../assets/lr5-ramp-black.svg', import.meta.url).href,
  },
};

/** The globe turning, per colour: a small silent clip of the globe alone. */
const GLOBE_CLIPS: Record<RobotColor, string> = {
  // @ts-ignore
  white: new URL('../../assets/lr5-white-globe.mp4', import.meta.url).href,
  // @ts-ignore
  black: new URL('../../assets/lr5-black-globe.mp4', import.meta.url).href,
};

/** The shape of the globe's opening, which both clips are cut to. */
// @ts-ignore
const GLOBE_OPENING = new URL('../../assets/lr5-opening.png', import.meta.url)
  .href;
/* eslint-enable @typescript-eslint/ban-ts-comment */

export const resolveRampImage = (
  family: 'lr4' | 'lr5',
  color: RobotColor = DEFAULT_COLOR,
): string => RAMP_IMAGES[family][color];

/** What the cleaning illustration is drawn from. */
export interface GlobeMotion {
  clip: string;
  mask: string;
}

/**
 * The cleaning illustration for a robot, which exists only for a device known
 * to be a standard Litter-Robot 5. Any other robot, or one that cannot be
 * told apart, has none and keeps its photo.
 */
export const resolveGlobeMotion = (
  model: string | null | undefined,
  serial: string | null | undefined,
  color: RobotColor = DEFAULT_COLOR,
): GlobeMotion | undefined =>
  isStandardLr5(model, serial)
    ? {
        clip: GLOBE_CLIPS[color] ?? GLOBE_CLIPS[DEFAULT_COLOR],
        mask: GLOBE_OPENING,
      }
    : undefined;

/**
 * Resolves the robot image URL for a device's model/serial and the configured
 * color, falling back to {@link DEFAULT_MODEL} and white.
 */
export const resolveRobotImage = (
  model: string | null | undefined,
  serial: string | null | undefined,
  color: RobotColor = DEFAULT_COLOR,
  withHopper = false,
): string => {
  const known = identifyModelKey(model, serial);
  const key = `${known ?? DEFAULT_MODEL}-${color}` as const;
  return (
    (withHopper && known ? FITTED_IMAGES[key] : undefined) ??
    ROBOT_IMAGES[key] ??
    ROBOT_IMAGES[`${DEFAULT_MODEL}-${DEFAULT_COLOR}`]
  );
};
