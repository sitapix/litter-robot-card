import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { inlineSign } from '@cards/components/control-symbol';
import { css } from 'lit';

export const gaugeStyles = css`
  :host {
    display: block;
    position: relative;
    inline-size: 100%;
    box-sizing: border-box;
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--_lr-space-pair);
  }

  /* The sign and number share the severity colour. Caution needs a
     separate fill to keep the small text readable. */
  .meter {
    --level-color: var(--_lr-green);
    --level-fill: var(--level-color);
  }

  .meter[data-severity='caution'] {
    --level-color: var(--_lr-caution);
    --level-fill: var(--_lr-caution-fill);
  }
  .meter[data-severity='warning'] {
    --level-color: var(--_lr-warning);
  }
  .meter[data-severity='error'] {
    --level-color: var(--_lr-error);
  }
  /* the last level of a robot that is out of reach */
  .meter[data-severity='stale'] {
    --level-color: var(--_lr-label-tertiary);
  }

  .cue {
    align-self: flex-start;
    flex: none;
    inline-size: var(--_lr-cue);
    block-size: 1lh;
    color: var(--level-color);
  }

  .cue svg {
    /* metric: the warning square reserved beside a label or percentage */
    --_lr-sign-size: var(--_lr-cue);
    ${inlineSign}
  }

  .bar {
    grid-area: rail;
    position: relative;
    inline-size: 100%;
    /* thick enough to read from across a room on a wall tablet */
    block-size: 8px;
    background: var(--_lr-fill);
    border-radius: 4px;
    overflow: clip;
  }

  .bar::after {
    content: '';
    position: absolute;
    inset: 0;
    /* a full-length fill slid into place, so a change animates off the layout path */
    transform: translateX(calc(var(--fill, 0%) - 100%));
    border-radius: inherit;
    background-color: var(--level-fill);
  }

  /* on a right-to-left page the level grows from the right, as the text does */
  .bars .bar:dir(rtl)::after {
    transform: translateX(calc(100% - var(--fill, 0%)));
  }

  .meter {
    ${buttonReset}
    ${pressDim}
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'label' 'reading' 'rail';
    /* Keep the reading and rail together at the top. Any extra height
       for the tap target goes below the rail. */
    align-content: start;
    align-items: baseline;
    row-gap: var(--_lr-space-hair);
    min-block-size: 58px;
    inline-size: 100%;
    padding: var(--_lr-space-hair) 0;
    border-radius: 5px;
    color: inherit;
    text-align: start;
  }
  .meter .label {
    grid-area: label;
    font-size: var(--_lr-type-footnote);
    line-height: var(--_lr-leading-text);
    color: var(--_lr-label-secondary);
  }
  /*
   * A reading is always the same lines at the same heights, whatever it says:
   * a warning sign, a long word or a missing value changes what is written,
   * never where the label, the number or the rail sit.
   */
  .meter .pct {
    grid-area: reading;
    color: var(--primary-text-color);
    font-variant-numeric: tabular-nums;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--_lr-space-pair);
    /*
     * A reading holds the width of the longest thing it comes to say (a
     * sign, "100%" and the longest word after a number), so whether two
     * gauges share a line is settled by the card's width and never by what
     * the robot reports: a gauge does not move when its number changes.
     */
    min-inline-size: var(
      --_lr-reading-reserve,
      min(
        100cqi,
        var(--_lr-cue) + 4.75ch + 2 * var(--_lr-space-pair) +
          4.8 * var(--_lr-type-footnote)
      )
    );
    min-block-size: 1lh;
    font-size: var(--_lr-type-display);
    font-weight: var(--_lr-weight-medium);
    letter-spacing: -0.01em;
    line-height: var(--_lr-leading-title);
  }
  .figure {
    display: inline-flex;
    flex: none;
    min-inline-size: 0;
    align-items: baseline;
    gap: var(--_lr-space-pair);
    white-space: nowrap;
  }
  /* "46% full" is one English phrase: it keeps its order, at the reading end */
  .meter:dir(rtl) .pct {
    direction: ltr;
    justify-content: flex-end;
  }

  .meter .pct small {
    min-inline-size: 0;
    overflow-wrap: break-word;
    line-height: var(--_lr-leading-title);
    font-size: var(--_lr-type-footnote);
    font-weight: var(--_lr-weight-regular);
    letter-spacing: 0;
    color: var(--_lr-label-secondary);
  }
  /*
   * Where height is short (beside a large picture, or on the compact card) a
   * level is one line over its rail: the label at the start, the reading at
   * the end, so two levels read as a table.
   */
  :host([inline]) .bars {
    grid-template: var(
      --_lr-inline-grid,
      'label reading' auto 'rail rail' auto / minmax(0, 1fr) auto
    );
    column-gap: var(--_lr-space-part);
    min-block-size: var(--_lr-target);
  }
  :host([inline]) .bars .label {
    font-size: var(
      --_lr-inline-label-size,
      clamp(var(--_lr-type-footnote), 6.8cqi, var(--_lr-type-subhead))
    );
  }
  :host([inline]) .bars .pct {
    justify-content: var(--_lr-inline-align, flex-end);
    font-size: var(
      --_lr-inline-reading-size,
      clamp(var(--_lr-type-body), 9cqi, var(--_lr-type-title))
    );
    font-weight: var(--_lr-weight-semibold);
  }
  /* Stacked bars use the whole column. If the name and reading cannot
     share it, the reading gets a line above the rail. Leave room for the
     warning and three digits even while the level is low. */
  :host([stacked]) .meter {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
  }
  :host([stacked]) .meter .bar {
    order: 1;
    flex: none;
  }
  :host([stacked]) .meter .label {
    max-inline-size: 100%;
    overflow-wrap: break-word;
  }
  :host([stacked]) .meter .pct {
    margin-inline-start: auto;
    max-inline-size: 100%;
    /* The digit width follows the reading. The word stays a footnote. */
    min-inline-size: min(
      100%,
      var(--_lr-cue) + var(--_lr-space-pair) + 4.4ch +
        var(--_lr-word, 3.3) * var(--_lr-type-footnote)
    );
  }
  :host([stacked][kind='waste']) .pct {
    --_lr-word: 1.8;
  }
  /* the word after the number is the first thing a short card goes without */
  :host([inline]) .bars .pct small {
    display: var(--_lr-inline-qualifier, block);
  }
  /*
   * The tank style draws each level as the Whisker app does: the drawer as a
   * bin that fills from the bottom, the litter as a globe that is full when
   * it reaches the dashed fill line across its middle.
   */
  .tanks {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas: 'label label' 'rail reading' 'word word';
    align-content: end;
    align-items: center;
    gap: var(--_lr-space-pair) var(--_lr-space-part);
  }
  /* Compact keeps the warning by the label so the tank ends at the same inset
     as a bar. Leave the sign its width even when the level is fine. */
  :host([inline]) .tanks {
    grid-template-areas: 'label label' 'rail reading';
  }
  :host([inline]) .tanks .label:not(:has(.cue))::after {
    content: '';
    inline-size: var(--_lr-cue);
  }
  /*
   * The number beside its tank, and its word on a line of their own under
   * both, with the warning sign beside the word. The word has the gauge's
   * whole width there, so a gauge is no wider than its tank and "100%", and
   * two of them share a line beside a picture.
   */
  .tanks .pct {
    display: contents;
    /* the card sets a smaller number where a picture takes a side of it */
    font-size: var(--_lr-tank-reading-size, var(--_lr-type-display));
  }
  /* Reserve room for a bold 100% or Unknown. A width in ch changes
     with the warning's font weight and can push the other tank down. */
  .tanks .figure {
    grid-area: reading;
    min-inline-size: var(--_lr-tank-figure, 4.25rem);
  }
  .tanks .pct small {
    grid-area: word;
    display: flex;
    align-items: center;
    gap: var(--_lr-space-pair);
    min-inline-size: calc(16px + 5.4 * var(--_lr-type-caption));
    /* a size down from the label */
    font-size: var(--_lr-type-caption);
    min-block-size: 1.4em;
    line-height: var(--_lr-leading-text);
  }
  .meter.tanks:dir(rtl) .pct small {
    justify-content: flex-end;
  }
  .tanks .pct small .cue svg {
    /* metric: a smaller sign beside the tank caption */
    --_lr-sign-size: var(--_lr-type-footnote);
  }
  .tanks .bar {
    /* the empty part is a shape of its own here, so it is a step darker than a rail */
    background: color-mix(in srgb, var(--primary-text-color) 15%, transparent);
    inline-size: 36px;
    block-size: 32px;
    border-radius: 8px;
  }
  /* the bin stands in a row as tall as the globe, so both numbers sit level */
  .tanks .bar:not(.litter) {
    margin-block: var(--_lr-space-hair);
  }
  .tanks .bar.litter {
    block-size: 36px;
    border-radius: 50%;
  }
  .tanks .bar::after {
    border-radius: 0;
    transform: translateY(calc(100% - var(--fill, 0%)));
  }
  .tanks .bar.litter::after {
    transform: translateY(calc(100% - var(--fill, 0%) / 2));
  }
  /* round-ended dashes, cut from the card's own colour so they follow the theme */
  .tanks .bar.litter::before {
    content: '';
    position: absolute;
    z-index: 1;
    inset-inline: 0;
    inset-block-start: calc(50% - 1.5px);
    block-size: 3px;
    background: var(--_lr-surface);
    --dashes: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='3'%3E%3Crect x='1.5' width='6' height='3' rx='1.5'/%3E%3C/svg%3E");
    -webkit-mask: var(--dashes) center / 9px 3px repeat-x;
    mask: var(--dashes) center / 9px 3px repeat-x;
  }
  /* A drawer alert in the status line can replace the sign. The fill
     still follows the severity, but the number only changes with a sign. */
  .meter:has(.cue) .pct {
    color: var(--level-color);
    font-weight: var(--_lr-weight-semibold);
  }

  .meter[data-severity='stale'] .pct {
    color: var(--_lr-label-secondary);
  }

  /* A tank stays visible with no reading. Only an empty rail disappears. */
  .bars[data-unreported] .bar {
    visibility: hidden;
  }
  /* words in place of a number, set smaller in the number's own line */
  .meter[data-unreported] .pct {
    align-items: center;
  }
  .meter[data-unreported] .figure {
    max-inline-size: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
    font-size: var(--_lr-type-subhead);
    font-weight: var(--_lr-weight-regular);
    letter-spacing: 0;
    /* metric: the height of the number's line, so words in its place keep the gauge still */
    line-height: calc(var(--_lr-type-display) * var(--_lr-leading-title));
    color: var(--_lr-label-secondary);
  }
  .tanks[data-unreported] .figure {
    font-size: var(--_lr-type-footnote);
  }
  /*
   * Words in place of the number keep the line the number had: an empty
   * character at the number's size holds its height and its baseline, which
   * the label beside it is set on.
   */
  :host([inline]) .bars[data-unreported] .pct {
    align-items: baseline;
    gap: 0;
  }
  :host([inline]) .bars[data-unreported] .pct::before {
    content: '\\200b';
  }
  :host([inline]) .bars[data-unreported] .figure {
    line-height: var(--_lr-leading-solid);
  }
  ${pressStates(['.meter'])}
  @media (prefers-reduced-motion: no-preference) {
    .bar::after {
      transition: transform 0.4s var(--_lr-ease);
    }
  }
`;
