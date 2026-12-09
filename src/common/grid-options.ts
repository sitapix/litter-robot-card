import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';

/** A section's full width, down to half; as tall as the card draws. */
export const DEFAULT_GRID_OPTIONS: LovelaceGridOptions = {
  columns: 12,
  min_columns: 6,
  rows: 'auto',
};
