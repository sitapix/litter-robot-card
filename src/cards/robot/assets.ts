import type { ModelKey } from '@common/robot-model';
import type { RobotColor } from '@type/config';

/** Keep one literal URL per picture so Vite can hash and bundle each file. */
export const ROBOT_IMAGES: Record<`${ModelKey}-${RobotColor}`, string> = {
  'lr3-white': new URL('../../assets/lr3-white.avif', import.meta.url).href,
  'lr3-black': new URL('../../assets/lr3-black.avif', import.meta.url).href,
  'lr4-white': new URL('../../assets/lr4-white.avif', import.meta.url).href,
  'lr4-black': new URL('../../assets/lr4-black.avif', import.meta.url).href,
  'lr5-white': new URL('../../assets/lr5-white-no-hopper.avif', import.meta.url)
    .href,
  'lr5-black': new URL('../../assets/lr5-black-no-hopper.avif', import.meta.url)
    .href,
  'lr5-pro-white': new URL(
    '../../assets/lr5-pro-white-no-hopper.avif',
    import.meta.url,
  ).href,
  'lr5-pro-black': new URL(
    '../../assets/lr5-pro-black-no-hopper.avif',
    import.meta.url,
  ).href,
  'lre-white': new URL('../../assets/lre-white.avif', import.meta.url).href,
  'lre-black': new URL('../../assets/lre-black.avif', import.meta.url).href,
};

/** Bodies with the model-specific LitterHopper installed. */
export const FITTED_IMAGES: Partial<
  Record<`${ModelKey}-${RobotColor}`, string>
> = {
  'lr4-white': new URL(
    '../../assets/lr4-white-with-hopper.avif',
    import.meta.url,
  ).href,
  'lr4-black': new URL(
    '../../assets/lr4-black-with-hopper.avif',
    import.meta.url,
  ).href,
  'lr5-white': new URL('../../assets/lr5-white.avif', import.meta.url).href,
  'lr5-black': new URL('../../assets/lr5-black.avif', import.meta.url).href,
  'lr5-pro-white': new URL('../../assets/lr5-pro-white.avif', import.meta.url)
    .href,
  'lr5-pro-black': new URL('../../assets/lr5-pro-black.avif', import.meta.url)
    .href,
};
