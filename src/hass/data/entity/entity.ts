/**
 * https://github.com/home-assistant/frontend/blob/dev/src/data/entity/entity.ts
 */

import { arrayLiteralIncludes } from '../../common/array/literal-includes';

export const UNAVAILABLE = 'unavailable';
export const UNKNOWN = 'unknown';
export const OFF = 'off';

const UNAVAILABLE_STATES = [UNAVAILABLE, UNKNOWN] as const;

export const isUnavailableState = arrayLiteralIncludes(UNAVAILABLE_STATES);
