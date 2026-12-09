/**
 * https://github.com/home-assistant/frontend/blob/dev/src/panels/lovelace/common/compute-tooltip.ts
 *
 * Only the case the card uses: an element whose tap opens an entity's
 * more-info dialog and whose hold does nothing.
 */

import { computeStateName } from '../../../common/entity/compute_state_name';
import type { HomeAssistant } from '../../../types';

/**
 * The tooltip Home Assistant gives an element that opens an entity's
 * more-info dialog when tapped: "Tap: Show more info: <name>".
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string} entity - The entity the tap opens
 * @returns {string} The tooltip
 */
export const moreInfoTooltip = (
  hass: HomeAssistant,
  entity: string,
): string => {
  const stateObj = hass.states[entity];
  const name = stateObj ? computeStateName(stateObj) : entity;
  return (
    hass.localize('ui.panel.lovelace.cards.picture-elements.tap') +
    hass.localize('ui.panel.lovelace.cards.picture-elements.more_info', {
      name,
    })
  );
};
