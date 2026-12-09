/** A card's size on a sections dashboard, in the grid's 12 columns. */
export interface LovelaceGridOptions {
  columns: number | 'full';
  min_columns?: number;
  rows: number | 'auto';
  min_rows?: number;
}

/** A section's full width, down to half; as tall as the card draws. */
export const DEFAULT_GRID_OPTIONS: LovelaceGridOptions = {
  columns: 12,
  min_columns: 6,
  rows: 'auto',
};
