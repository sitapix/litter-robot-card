/**
 * https://github.com/home-assistant/frontend/blob/dev/src/panels/lovelace/types.ts
 */

import type { LovelaceCardConfig } from '../../data/lovelace/config/card';
import type { HomeAssistant } from '../../types';

/** A card's size on a sections dashboard, in the grid's 12 columns. */
export interface LovelaceGridOptions {
  columns?: number | 'full';
  rows?: number | 'auto';
  max_columns?: number;
  min_columns?: number;
  min_rows?: number;
  max_rows?: number;
  fixed_rows?: boolean;
}

export interface LovelaceCard extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: LovelaceCardConfig): void;
}
