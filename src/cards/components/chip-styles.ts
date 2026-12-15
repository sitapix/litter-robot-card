import {
  buttonReset,
  hitPadding,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { inlineSign } from '@cards/components/control-symbol';
import { css } from 'lit';

/**
 * The chips of the card's status line: a state-colored sign followed by
 * plain text, with no container of its own.
 * The icon carries the color; the text stays in the theme's text colors so
 * the line reads as a sentence.
 */
export const chipStyles = css`
  .chip {
    ${buttonReset}
    ${pressDim}
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--_lr-space-hair);
    max-inline-size: 100%;
    min-inline-size: 0;
    border-radius: 4px;
    color: var(--_lr-label-secondary);
    font-size: var(--_lr-status-size);
    line-height: var(--_lr-leading-text);
    white-space: normal;
    text-align: start;
  }

  .chip::before {
    ${hitPadding}
    z-index: -1;
  }

  /*
   * A status that says only that all is well is where the robot sits nearly
   * all day. It carries no news, so it stands back from the labels; the card
   * raises its voice when something changes.
   */
  .chip.quiet {
    color: var(--_lr-label-quiet);
  }

  /* a touch leaves :hover stuck on the last thing tapped */
  @media (hover: hover) and (pointer: fine) {
    .chip:hover {
      color: var(--primary-text-color);
    }
  }

  /* a state that needs the owner is the one line on the card set in full ink */
  .chip.attention {
    color: var(--primary-text-color);
    font-weight: var(--_lr-weight-semibold);
  }

  /*
   * A note, such as a hopper with nothing to report, sits under the robot's
   * status at the size of the advice line, so the card's two lines of grey
   * are not two equal statuses.
   */
  .chip.note {
    font-size: var(--_lr-type-footnote);
    line-height: var(--_lr-leading-text);
  }

  ${pressStates(['.chip'])}

  .chip-label,
  .chip-detail {
    max-inline-size: 100%;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  /* The sign stays with the status. Its reading always starts underneath,
     flush with the name and the advice. */
  .chip-label {
    display: flex;
    gap: 0.33em;
  }

  .chip-label:has(ha-icon) {
    gap: var(--_lr-space-part);
  }

  /* Distinguish the status from its reading even at the compact card's one size. */
  .chip-label:has(+ .chip-detail) {
    font-weight: var(--_lr-weight-semibold);
  }

  .chip-detail {
    font-size: var(--_lr-type-footnote);
  }

  /* The countdown sits under the warning, aligned with its words. */
  .chip-label .chip-detail {
    display: block;
    margin-block-start: var(--_lr-space-hair);
    color: var(--_lr-label-secondary);
    font-weight: var(--_lr-weight-regular);
  }

  /* Keep the time together. The samples share its cell so "now" and
     "59 minutes ago" take the same space, even on a second line. */
  .chip-time {
    display: inline-grid;
    grid-template-columns: minmax(0, 1fr);
    inline-size: max-content;
    max-inline-size: 100%;
    vertical-align: top;
    font-variant-numeric: tabular-nums;
  }
  .chip-time > * {
    grid-area: 1 / 1;
  }
  .chip-time > [aria-hidden] {
    visibility: hidden;
  }

  /* Keep the sign on the first line of a wrapping status. */
  .chip-sign {
    align-self: flex-start;
    flex: none;
    block-size: 1lh;
  }

  .chip-sign :is(svg, ha-icon) {
    /* metric: the square around the card's own symbol */
    --_lr-sign-size: 1.12em;
    ${inlineSign}
  }

  .chip-sign ha-icon {
    /* metric: Home Assistant icons have more space inside their square */
    --_lr-sign-size: 1.2em;
    --ha-icon-size: var(--_lr-sign-size);
    --mdc-icon-size: var(--_lr-sign-size);
  }

  /* the sign carries the state's colour; the words beside it stay in ink */
  .chip-sign[data-severity='none'] {
    color: var(--_lr-label-secondary);
  }

  .chip-sign[data-severity='info'] {
    color: var(--_lr-tint);
  }

  .chip-sign[data-severity='warning'] {
    color: var(--_lr-warning);
  }

  .chip-sign[data-severity='error'] {
    color: var(--_lr-error);
  }
`;
