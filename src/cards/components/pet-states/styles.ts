import {
  buttonReset,
  hitPadding,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { avatarRowSeparator } from '@cards/components/pet-states/avatar';
import { css } from 'lit';

export const petStatesStyles = css`
  :host {
    display: block;
    container-type: inline-size;
  }

  /**
   * One row per pet. Rows sit directly on the card (no tile of their own) so
   * weights line up in a column to compare; wide cards flow into columns.
   */
  .pets {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: 0 32px;
    padding: 4px var(--litter-robot-inset, 16px) 10px;
  }

  /**
   * With room for several columns, stop stretching them: a weight pushed to
   * the far edge of a very wide column loses its name.
   */
  @container (min-width: 560px) {
    .pets {
      grid-template-columns: repeat(auto-fill, 248px);
    }
  }

  .pet {
    display: flex;
    align-items: center;
    position: relative;
    gap: 12px;
    min-width: 0;
    min-height: 52px;
    padding: 6px 0;
    box-sizing: border-box;
  }

  .pet + .pet::before {
    ${avatarRowSeparator}
  }

  /*
   * In columns a rule would sit over the first pet of every column but the
   * first; the rows are told apart by their spacing instead.
   */
  @container (min-width: 560px) {
    .pet + .pet::before {
      content: none;
    }
  }

  /**
   * Name over visits, in every row. Letting the visits sit beside the name
   * only where they fit made rows in the same list differ.
   */
  .pet-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
  }

  .pet-name {
    max-width: 100%;
    font-size: 0.9375rem;
    font-weight: 400;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pet-stat {
    unicode-bidi: plaintext;
    ${buttonReset}
    ${pressDim}
    position: relative;
    max-width: 100%;
    border-radius: 4px;
    color: var(--litter-robot-label-secondary);
    font-size: 0.9375rem;
    line-height: 1.3;
    text-align: start;
    white-space: nowrap;
  }

  .pet-stat::before {
    ${hitPadding}
  }

  @media (hover: hover) {
    .pet-stat:hover {
      color: var(--primary-text-color);
    }
  }

  ${pressStates(['.pet-stat'])}

  /* the subtitle line: smaller than the name, and on a second line where one is too short for it */
  .pet-visits {
    font-size: 0.8125rem;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  /** The weight sits at the trailing edge, right-aligned from row to row. */
  .pet-weight {
    flex-shrink: 0;
    min-width: 3.75rem;
    color: var(--primary-text-color);
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
`;
