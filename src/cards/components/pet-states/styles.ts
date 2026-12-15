import {
  buttonReset,
  inlineHitPadding,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { avatarRowSeparator } from '@cards/components/pet-states/avatar';
import { css } from 'lit';

export const petStatesStyles = css`
  :host {
    display: block;
    container-type: inline-size;
    box-sizing: border-box;
    padding-inline: var(--_lr-inset);
  }

  /**
   * One row per pet. Rows sit directly on the card (no tile of their own) so
   * weights line up in a column to compare; wide cards flow into columns.
   */
  .pets {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: 0 var(--_lr-space-gutter);
    padding-block: var(--_lr-space-pair) var(--_lr-space-item);
  }

  /**
   * With room for several columns, stop stretching them: a weight pushed to
   * the far edge of a very wide column loses its name.
   */
  @container (min-width: 528px) {
    .pets {
      grid-template-columns: repeat(auto-fill, 248px);
    }
  }

  .pet {
    --pet-inset: var(--_lr-space-pair);
    --name-basis: min-content;
    display: flex;
    align-items: center;
    position: relative;
    gap: var(--_lr-space-item);
    min-inline-size: 0;
    min-block-size: 52px;
    padding-block: var(--pet-inset);
    box-sizing: border-box;
  }

  /* Give unavailable captions a whole line before wrapping their words. */
  .pet:has([data-missing]) {
    --pet-inset: var(--_lr-space-item);
    --name-basis: max-content;
  }

  .pet + .pet::before {
    ${avatarRowSeparator}
  }

  /*
   * In columns a rule would sit over the first pet of every column but the
   * first; the rows are told apart by their spacing instead.
   */
  @container (min-width: 472px) {
    .pet + .pet::before {
      content: none;
    }
  }

  /* Move the weight below the visits before breaking a name in two.
     Both lines start past the avatar and keep their own tap targets. */
  .pet-readings {
    flex: 1;
    min-inline-size: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--_lr-space-item);
  }
  .pet-text {
    flex: 1 1 var(--name-basis);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-inline-size: 0;
  }

  .pet-name {
    font-weight: var(--_lr-weight-regular);
  }

  .pet-stat {
    unicode-bidi: plaintext;
    ${buttonReset}
    ${pressDim}
    position: relative;
    border-radius: 4px;
    color: var(--_lr-label-secondary);
    text-align: start;
  }

  .pet-name,
  .pet-stat {
    max-inline-size: 100%;
    font-size: var(--_lr-type-subhead);
    line-height: var(--_lr-leading-text);
    overflow-wrap: break-word;
  }

  /* Extend visits up and weight down so taps never cross the line
     between them, even when both readings start at the same edge. */
  .pet-stat::before {
    ${inlineHitPadding}
    --reach: min(0px, 100% - var(--_lr-target));
  }

  .pet-visits::before {
    inset-block: var(--reach) 0;
  }

  .pet-weight::before {
    inset-block: 0 var(--reach);
  }

  @media (hover: hover) and (pointer: fine) {
    .pet-stat:hover {
      color: var(--primary-text-color);
    }
  }

  ${pressStates(['.pet-stat'])}

  .pet-visits,
  .pet-weight[data-missing] {
    font-size: var(--_lr-type-footnote);
  }

  /* The bottom inset finishes the weight's tap target. */
  .pet-weight {
    flex-shrink: 0;
    min-inline-size: min(100%, 3.75rem);
    text-align: end;
    min-block-size: calc(var(--_lr-target) - var(--pet-inset));
    font-variant-numeric: tabular-nums;
  }

  /* The auto margin collapses when the weight gets its own line,
     keeping the extra tap space below the text. */
  .pet:has([data-missing]) .pet-weight {
    min-inline-size: 0;
    text-align: start;
    margin-block-start: auto;
    padding-block-end: var(--_lr-space-part);
  }
`;
