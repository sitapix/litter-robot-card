import { legacyLayoutOptions } from '@common/grid-options';
import { expect } from 'chai';

describe('grid-options.ts', () => {
  it('turns today’s twelve columns into the older grid’s four', () => {
    expect(
      legacyLayoutOptions({ columns: 12, min_columns: 6, rows: 'auto' }),
    ).to.deep.equal({ grid_columns: 4, grid_min_columns: 2 });
  });

  it('keeps a fixed height and a full width', () => {
    expect(
      legacyLayoutOptions({ columns: 'full', rows: 3, min_rows: 2 }),
    ).to.deep.equal({ grid_columns: 'full', grid_rows: 3, grid_min_rows: 2 });
  });
});
