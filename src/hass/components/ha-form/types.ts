/**
 * https://github.com/home-assistant/frontend/blob/dev/src/components/ha-form/types.ts
 */

import type { Selector } from '../../data/selector';

export interface HaFormSelector<L extends string = string> {
  name: string;
  required?: boolean;
  /** Translation key passed to the card's `localize()` function. */
  label?: L;
  context?: Record<string, string>;
  selector: Selector;
}
