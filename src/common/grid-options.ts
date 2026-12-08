/** A card's size on a sections dashboard, in the grid's 12 columns. */
export interface LovelaceGridOptions {
  columns: number | 'full';
  min_columns?: number;
  rows: number | 'auto';
  min_rows?: number;
}

/** The same before Home Assistant 2024.11, whose grid had 4 columns. */
export interface LovelaceLayoutOptions {
  grid_columns: number | 'full';
  grid_min_columns?: number;
  grid_rows?: number;
  grid_min_rows?: number;
}

/** A section's full width, down to half; as tall as the card draws. */
export const DEFAULT_GRID_OPTIONS: LovelaceGridOptions = {
  columns: 12,
  min_columns: 6,
  rows: 'auto',
};

/** How many of today's grid columns one of the older grid's columns spans. */
const OLD_GRID_COLUMN = 3;

/**
 * A card's grid size for sections dashboards older than Home Assistant
 * 2024.11. A height left to the card is left out.
 * @param {LovelaceGridOptions} options - What `getGridOptions` returns
 * @returns {LovelaceLayoutOptions} The size `getLayoutOptions` returns
 */
export const legacyLayoutOptions = ({
  columns,
  min_columns,
  rows,
  min_rows,
}: LovelaceGridOptions): LovelaceLayoutOptions => ({
  grid_columns:
    columns === 'full' ? columns : Math.ceil(columns / OLD_GRID_COLUMN),
  ...(min_columns === undefined
    ? {}
    : { grid_min_columns: Math.ceil(min_columns / OLD_GRID_COLUMN) }),
  ...(rows === 'auto' ? {} : { grid_rows: rows }),
  ...(min_rows === undefined ? {} : { grid_min_rows: min_rows }),
});
