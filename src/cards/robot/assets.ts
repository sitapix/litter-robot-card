import type { AccessoryFamily, ModelKey } from '@common/robot-model';
import type { RobotColor } from '@type/config';

/**
 * The bundled artwork, as tables of URLs and nothing else: which picture a
 * robot gets is decided in `artwork.ts`, which the tests run for real against
 * stand-in tables.
 *
 * Robot artwork is keyed by `${family}-${color}`.
 *
 * Each `new URL(...)` MUST take a string literal as its first argument: Parcel
 * statically detects only literal `new URL('…', import.meta.url)` calls to emit
 * and rewrite the asset. A variable path (e.g. via a helper) is left as a
 * runtime-relative URL and the image is never copied to `dist/`.
 *
 * The test build swaps this whole module (test/helpers/card-assets-stub.cjs),
 * so the CommonJS test tsconfig never evaluates `import.meta` — hence the
 * per-line `@ts-ignore` (the ESNext main build type-checks `import.meta` fine).
 */
/* eslint-disable @typescript-eslint/ban-ts-comment -- Parcel/ESNext; test tsconfig is CommonJS (card-assets-stub.cjs) */
export const ROBOT_IMAGES: Record<`${ModelKey}-${RobotColor}`, string> = {
  // @ts-ignore
  'lr3-white': new URL('../../assets/lr3-white.svg', import.meta.url).href,
  // @ts-ignore
  'lr3-black': new URL('../../assets/lr3-black.svg', import.meta.url).href,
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
export const FITTED_IMAGES: Partial<
  Record<`${ModelKey}-${RobotColor}`, string>
> = {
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

/** A ramp drawing, and where the robot's photo sits on it. */
export interface RampArt {
  white: string;
  black: string;

  /**
   * The drawing's own `viewBox`. The robot's photo is 560 wide with its
   * corner at the drawing's origin, so a ramp redrawn on another canvas is
   * placed right by copying its new `viewBox` here.
   */
  viewBox: readonly [x: number, y: number, width: number, height: number];
}

/** Transparent foregrounds; both LR5 models take the same ramp. */
export const RAMP_ART: Record<AccessoryFamily, RampArt> = {
  lr4: {
    // @ts-ignore
    white: new URL('../../assets/lr4-ramp-white.svg', import.meta.url).href,
    // @ts-ignore
    black: new URL('../../assets/lr4-ramp-black.svg', import.meta.url).href,
    viewBox: [-8, -108, 832, 1040],
  },
  lr5: {
    // @ts-ignore
    white: new URL('../../assets/lr5-ramp-white.svg', import.meta.url).href,
    // @ts-ignore
    black: new URL('../../assets/lr5-ramp-black.svg', import.meta.url).href,
    viewBox: [-4, -45, 720, 900],
  },
};

/**
 * The globe turning, per model and colour: a small silent clip of the globe
 * alone. A model with clips says so in `MODELS` (`motion`).
 */
export const GLOBE_CLIPS: Partial<Record<`${ModelKey}-${RobotColor}`, string>> =
  {
    // @ts-ignore
    'lr5-white': new URL('../../assets/lr5-white-globe.mp4', import.meta.url)
      .href,
    // @ts-ignore
    'lr5-black': new URL('../../assets/lr5-black-globe.mp4', import.meta.url)
      .href,
  };

/** The shape of the globe's opening, which both clips are cut to. */
export const GLOBE_OPENING = new URL(
  '../../assets/lr5-opening.png',
  // @ts-ignore
  import.meta.url,
).href;
/* eslint-enable @typescript-eslint/ban-ts-comment */
