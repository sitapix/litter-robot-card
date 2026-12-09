import type { Config } from '@type/config';
import { choiceOf } from './choice';

/** Whether the config asks for the large picture, which it does unless told. */
export const isLargePicture = (config: Pick<Config, 'picture_size'>): boolean =>
  choiceOf(config, 'picture_size') === 'large';
