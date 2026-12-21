import { fireEvent } from '@hass/common/dom/fire_event';

/** Strengths Home Assistant's companion apps know how to play. */
export type HapticType =
  'selection' | 'light' | 'medium' | 'success' | 'warning' | 'failure';

/**
 * Asks Home Assistant for haptic feedback. The companion apps listen for this
 * event and play it natively; in a browser nothing listens and nothing happens.
 * Fire it on the event that caused it (the action running, the hold landing).
 * @param {HapticType} type - How the feedback should feel
 */
export const haptic = (type: HapticType): void => {
  fireEvent(window, 'haptic', type);
};

declare global {
  interface HASSDomEvents {
    haptic: HapticType;
  }
}
