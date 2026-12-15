import {
  buttonReset,
  disclosureChevron,
  focusRing,
  pressDim,
  pressDimActive,
  summaryChevron,
  summaryReset,
} from '@cards/components/button-styles';
import { avatarRowSeparator } from '@cards/components/pet-states/avatar';
import { css } from 'lit';

export const petTrendStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
    container-type: inline-size;
    padding: var(--_lr-space-hair) var(--_lr-inset) var(--_lr-space-item);
    box-sizing: border-box;
    color: var(--primary-text-color);
    /* its rows are list rows, the size of the pets and the visits above them */
    font-size: var(--_lr-type-subhead);
  }
  .heading,
  .retry {
    ${buttonReset}
    color: inherit;
  }
  .heading {
    display: flex;
    inline-size: 100%;
    min-block-size: var(--_lr-target);
    align-items: center;
    justify-content: space-between;
    gap: var(--_lr-space-part);
    text-align: start;
    font-weight: var(--_lr-weight-semibold);
    /* under other sections it is one more section title, in their colour */
    color: var(--_lr-trend-heading-color, inherit);
  }
  .heading svg,
  summary > svg {
    color: var(--_lr-label-secondary);
    flex: none;
  }
  ${disclosureChevron('.heading svg', ".heading[aria-expanded='true'] svg")}
  ${summaryChevron}
  .heading,
  .retry,
  summary {
    ${pressDim}
  }
  :is(.heading, .retry, summary):active {
    ${pressDimActive}
  }
  .period,
  .empty {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--_lr-space-pair) var(--_lr-space-item);
  }
  .period,
  small,
  p,
  dt,
  .empty > :last-child {
    color: var(--_lr-label-secondary);
    font-size: var(--_lr-type-footnote);
  }
  .period {
    margin-block-end: var(--_lr-space-pair);
  }
  /* a number and its unit keep their own order on a right-to-left page */
  .period > span,
  .reading,
  dd {
    unicode-bidi: plaintext;
  }
  summary,
  .empty {
    min-block-size: 48px;
    align-items: center;
  }
  summary {
    display: grid;
    /* the name gets the larger share; the plot gives way before it does */
    grid-template-columns:
      minmax(8em, 1.4fr) minmax(2.8em, 1fr) minmax(4em, 5.4em)
      11px;
    gap: var(--_lr-space-part);
    ${summaryReset}
  }
  .pet,
  .empty {
    position: relative;
  }
  .empty {
    padding-block: var(--_lr-space-part);
    box-sizing: border-box;
  }
  /* separator between rows, inset to where the names start */
  :is(.pet, .empty) + :is(.pet, .empty)::before {
    ${avatarRowSeparator}
  }
  .name {
    display: flex;
    align-items: center;
    gap: var(--_lr-space-item);
    min-inline-size: 0;
  }
  .name > span:last-child {
    min-inline-size: 0;
    overflow-wrap: break-word;
  }
  .empty > span {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }
  .plot {
    justify-self: end;
    inline-size: 100%;
    max-inline-size: 6.2em;
  }
  /* The avatar and name, plot and reading use 8 + 2.8 + 5.4em.
     Below that plus the chevron and three gaps, keep the days in details. */
  @container (width < calc(16.2em + 35px)) {
    summary {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      row-gap: var(--_lr-space-pair);
      /* metric: leave the chevron clear even on a two-line row */
      padding-inline-end: calc(11px + var(--_lr-space-part));
    }
    summary > svg {
      position: absolute;
      inset-inline-end: 0;
    }
    summary .name {
      flex: 1 1 min-content;
    }
    .reading {
      margin-inline-start: auto;
      max-inline-size: 100%;
    }
    .plot {
      display: none;
    }
  }
  .plot svg {
    display: block;
    inline-size: 100%;
    block-size: auto;
    color: var(--_lr-tint);
    fill: currentColor;
  }
  .plot .slot {
    fill: var(--_lr-fill);
  }
  /* a row's trailing value, as every list in the card sets one */
  .reading {
    overflow-wrap: anywhere;
    color: var(--_lr-label-secondary);
  }
  .reading,
  dd {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  small {
    display: block;
  }
  /*
       * Date, number, unit: the numbers share a right edge and the units a
       * left one, so "1 visit" and "2 visits" line up down the column.
       */
  dl {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-auto-rows: minmax(24px, auto);
    align-items: baseline;
    column-gap: 0.25em;
    margin: 0 0 var(--_lr-space-part);
  }
  dl > div,
  dd {
    display: contents;
  }
  dd {
    margin: 0;
    font-size: var(--_lr-type-subhead);
  }
  dd > span:last-child {
    text-align: start;
  }
  /* a day without data gets a quiet dash, so it can't pass for "0 visits" */
  dd > .none {
    color: var(--_lr-label-tertiary);
  }
  .retry {
    display: block;
    min-inline-size: var(--_lr-target);
    color: var(--_lr-tint);
    text-decoration: underline;
    min-block-size: var(--_lr-target);
  }
  :is(button, summary):focus-visible {
    ${focusRing}
    outline-offset: -2px;
  }
  @media (forced-colors: active) {
    .plot svg {
      color: CanvasText;
    }
  }
`;
