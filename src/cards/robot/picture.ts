import { choiceOf } from '@/config/choice';
import type { PictureOptions } from '@/config/view';
import {
  DEFAULT_MODEL,
  identifyModelKey,
  MODELS,
  type ModelKey,
} from '@common/robot-model';
import { CONFIG_DEFAULTS, type Config } from '@type/config';
import { FITTED_IMAGES, ROBOT_IMAGES } from './assets';

/** A robot as the device registry describes it: enough to tell its model. */
export interface RobotDevice {
  model?: string | null;
  serial_number?: string | null;
}

/** Everything the card draws for the robot's picture. */
interface RobotPicture {
  /** The model in the selected photo, including a configured artwork override. */
  model: ModelKey;

  /** The URL of the model's bundled photo. */
  src: string;

  /** The picture settings that apply to the model shown, for the editor */
  offers: PictureOptions;
}

/**
 * The robot's picture: which photo, with or without its hopper.
 * The config decides each one: a model chosen for the
 * picture (`artwork`) is drawn in place of the device's own, in the colour
 * and hopper asked for. Left to the device, a robot
 * that cannot be told is drawn as {@link DEFAULT_MODEL}, with nothing the
 * model might not have.
 * @param {RobotDevice | undefined} device - The robot, as the registry has it
 * @param {Config | undefined} config - The card config
 * @param {boolean} [hopperFitted] - The robot reports a LitterHopper fitted (`hopperFitted()`)
 * @returns {RobotPicture} What to draw, and the settings that apply to it
 */
export const robotPicture = (
  device: RobotDevice | undefined,
  config: Config | undefined,
  hopperFitted = false,
): RobotPicture => {
  const artwork = choiceOf(config, 'artwork');
  const chosen = artwork !== 'auto';
  const shown = chosen
    ? artwork
    : identifyModelKey(device?.model, device?.serial_number);
  const color = choiceOf(config, 'color');
  const model = shown ?? DEFAULT_MODEL;
  const key = `${model}-${color}` as const;

  const offers: PictureOptions = {
    accessories: !!shown && !!MODELS[shown].accessories,
  };

  const hopper = choiceOf(config, 'hopper_artwork');
  const fitted = hopper === 'installed' || (hopper === 'auto' && hopperFitted);
  const src =
    (fitted && shown ? FITTED_IMAGES[key] : undefined) ??
    ROBOT_IMAGES[key] ??
    ROBOT_IMAGES[`${DEFAULT_MODEL}-${CONFIG_DEFAULTS.color}`];

  return { model, src, offers };
};
