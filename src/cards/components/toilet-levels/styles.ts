import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';

export const gaugeStyles = css`
  :host {
    display: block;
    position: relative;
    width: 100%;
    box-sizing: border-box;
  }

  .label {
    font-size: 0.75rem;
    color: var(--secondary-text-color);
    line-height: 1;
  }

  .label,
  .pct {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }

  /*
   * Warning and error levels carry an icon as well as a color, so the state
   * never rests on the fill color alone. The sign is filled at both levels,
   * with its mark cut out in the card's colour; the percentage beside it
   * tells the two levels apart.
   */
  .cue {
    flex-shrink: 0;
    width: 15px;
    height: 15px;
    color: var(--litter-robot-warning);
    line-height: 1;
  }

  .cue[data-severity='caution'] {
    color: var(--litter-robot-caution);
  }

  .cue[data-severity='error'] {
    color: var(--litter-robot-error);
  }

  .pct {
    font-size: 0.8125rem;
    font-weight: 400;
    color: var(--primary-text-color);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .bar {
    position: relative;
    width: 100%;
    /* thick enough to read from across a room on a wall tablet */
    height: 6px;
    background: var(--litter-robot-fill);
    border-radius: 3px;
    overflow: hidden;
  }

  .bar::after {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    /* a full-length fill slid into place, so a change animates off the layout path */
    width: 100%;
    transform: translateX(calc(var(--fill, 0%) - 100%));
    border-radius: 3px;
    background-color: var(--litter-robot-green);
    transition: transform 0.4s var(--litter-robot-ease);
  }

  /* on a right-to-left page the level grows from the right, as the text does */
  .bar:dir(rtl)::after {
    transform: translateX(calc(100% - var(--fill, 0%)));
  }

  .bar[data-severity='caution']::after {
    background-color: var(--litter-robot-caution-fill);
  }

  .bar[data-severity='warning']::after {
    background-color: var(--litter-robot-warning);
  }

  .bar[data-severity='error']::after {
    background-color: var(--litter-robot-error);
  }

  .meter {
    ${buttonReset}
    ${pressDim}
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'label' 'reading' 'rail';
    align-content: end;
    align-items: baseline;
    gap: 4px;
    min-height: 58px;
    width: 100%;
    padding: 2px 0;
    border-radius: 5px;
    color: inherit;
    text-align: start;
  }
  .meter .label {
    grid-area: label;
    font-size: 0.8125rem;
    line-height: 1.3;
    color: var(--litter-robot-label-secondary);
  }
  /*
   * A reading is always the same lines at the same heights, whatever it says:
   * a warning sign, a long word or a missing value changes what is written,
   * never where the label, the number or the rail sit.
   */
  .meter .pct {
    grid-area: reading;
    display: flex;
    align-items: baseline;
    gap: 4px;
    /*
     * A reading holds the width of the longest thing it comes to say (a
     * sign, "100%" and the longest word after a number), so whether two
     * gauges share a line is settled by the card's width and never by what
     * the robot reports: a gauge does not move when its number changes.
     */
    min-width: var(
      --litter-robot-reading-reserve,
      calc(19px + 4.75ch + 4px + 4.8 * 0.8125rem)
    );
    min-height: 1.15em;
    font-size: 1.625rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 1.15;
  }
  .figure {
    display: inline-flex;
    flex: none;
    align-items: baseline;
    gap: 4px;
    white-space: nowrap;
  }
  /* "46% full" is one English phrase: it keeps its order, at the reading end */
  .meter:dir(rtl) .pct {
    direction: ltr;
    justify-content: flex-end;
  }

  .meter .pct small {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 0.8125rem;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--litter-robot-label-secondary);
  }
  /* a thick, fully rounded rail, the weight iOS gives a battery or storage bar */
  .meter .bar {
    grid-area: rail;
    height: 8px;
    border-radius: 4px;
  }
  .meter .bar::after {
    border-radius: 4px;
  }
  /*
   * Where height is short (beside a large picture, or on the mini card) a
   * level is one line over its rail: the label at the start, the reading at
   * the end, so two levels read as a table.
   */
  :host([inline]) .meter:not(.tanks) {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: 'label reading' 'rail rail';
    row-gap: 8px;
    column-gap: 8px;
    min-height: 44px;
  }
  :host([inline]) .meter:not(.tanks) .label {
    font-size: var(--litter-robot-inline-label-size, 0.9375rem);
  }
  :host([inline]) .meter:not(.tanks) .pct {
    justify-content: flex-end;
    font-size: var(--litter-robot-inline-reading-size, 1.25rem);
    font-weight: 600;
  }
  /* the word after the number is the first thing a short card goes without */
  :host([inline]) .meter:not(.tanks) .pct small {
    display: var(--litter-robot-inline-qualifier, block);
  }
  /*
   * The tank style draws each level as the Whisker app does: the drawer as a
   * bin that fills from the bottom, the litter as a globe that is full when
   * it reaches the dashed fill line across its middle.
   */
  .meter.tanks {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas: 'label label' 'rail reading';
    align-items: center;
    column-gap: 8px;
  }
  /* the number over its word, with the warning sign beside the word */
  .meter.tanks .pct {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    /* "100%", or the longest warning with its sign, whichever is wider */
    min-width: var(
      --litter-robot-reading-reserve,
      max(4.75ch, 16px + 5.4 * 0.75rem)
    );
  }
  .meter.tanks:dir(rtl) .pct {
    align-items: flex-end;
  }
  .meter.tanks .pct small {
    display: flex;
    align-items: center;
    gap: 3px;
    max-width: 100%;
    /* a size down from the label, so the longest warning fits beside a tank */
    font-size: 0.75rem;
    height: 1.4em;
    line-height: 1.4;
  }
  .meter.tanks .pct small .cue svg {
    width: 13px;
    height: 13px;
  }
  .meter.tanks .bar {
    /* the empty part is a shape of its own here, so it is a step darker than a rail */
    background: color-mix(in srgb, var(--primary-text-color) 15%, transparent);
    width: 36px;
    height: 32px;
    border-radius: 8px;
  }
  .meter.tanks .bar.litter {
    height: 36px;
    border-radius: 50%;
  }
  .meter.tanks .bar::after,
  .meter.tanks .bar:dir(rtl)::after {
    border-radius: 0;
    transform: translateY(calc(100% - var(--fill, 0%)));
  }
  .meter.tanks .bar.litter::after,
  .meter.tanks .bar.litter:dir(rtl)::after {
    transform: translateY(calc(100% - var(--fill, 0%) / 2));
  }
  /* round-ended dashes, cut from the card's own colour so they follow the theme */
  .meter.tanks .bar.litter::before {
    content: '';
    position: absolute;
    z-index: 1;
    inset-inline: 0;
    top: calc(50% - 1.5px);
    height: 3px;
    background: var(--litter-robot-surface);
    --dashes: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='3'%3E%3Crect x='1.5' width='6' height='3' rx='1.5'/%3E%3C/svg%3E");
    -webkit-mask: var(--dashes) center / 9px 3px repeat-x;
    mask: var(--dashes) center / 9px 3px repeat-x;
  }
  .bar.unreported {
    visibility: hidden;
  }
  /* a tank with no reading is still a tank: drawn empty, so the words keep their place beside it */
  .meter.tanks .bar.unreported {
    visibility: visible;
  }
  /* words in place of a number, set smaller in the number's own line */
  .meter:has(.unreported) .pct {
    align-items: center;
  }
  .meter.tanks:has(.unreported) .pct {
    align-items: flex-start;
  }
  .meter:has(.unreported) .figure {
    font-size: 0.9375rem;
    font-weight: 400;
    letter-spacing: 0;
    line-height: 1.991;
    color: var(--litter-robot-label-secondary);
  }
  .pct:has(.cue) {
    font-weight: 600;
  }
  .pct:has([data-severity='caution']) {
    color: var(--litter-robot-caution);
  }
  .pct:has([data-severity='warning']) {
    color: var(--litter-robot-warning);
  }
  .pct:has([data-severity='error']) {
    color: var(--litter-robot-error);
  }
  /*
   * Words in place of the number keep the line the number had: an empty
   * character at the number's size holds its height and its baseline, which
   * the label beside it is set on.
   */
  :host([inline]) .meter:not(.tanks):has(.unreported) .pct {
    align-items: baseline;
    gap: 0;
  }
  :host([inline]) .meter:not(.tanks):has(.unreported) .pct::before {
    content: '\\200b';
  }
  :host([inline]) .meter:not(.tanks):has(.unreported) .figure {
    line-height: 1;
  }
  ${pressStates(['.meter'])}
  @media (prefers-reduced-motion: reduce) {
    .bar::after {
      transition: none;
    }
  }
`;
