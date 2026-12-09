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
    min-width: 0;
    container-type: inline-size;
    padding: 2px var(--litter-robot-inset, 16px) 10px;
    box-sizing: border-box;
    color: var(--primary-text-color);
  }
  .heading,
  .retry {
    ${buttonReset} color: inherit;
  }
  .heading {
    display: flex;
    width: 100%;
    min-height: 44px;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    text-align: start;
    font-weight: var(--litter-robot-trend-heading-weight, 600);
  }
  .heading svg,
  summary > svg {
    color: var(--litter-robot-label-secondary);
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
    gap: 3px 10px;
  }
  .period,
  small,
  p,
  dt,
  .empty > :last-child {
    color: var(--litter-robot-label-secondary);
    font-size: 0.8125rem;
  }
  .period {
    margin-bottom: 5px;
  }
  /* a number and its unit keep their own order on a right-to-left page */
  .period > span,
  .reading,
  dd {
    unicode-bidi: plaintext;
  }
  summary,
  .empty {
    min-height: 48px;
    align-items: center;
  }
  summary {
    display: grid;
    /* the name gets the larger share; the plot gives way before it does */
    grid-template-columns:
      minmax(0, 1.4fr) minmax(2.8em, 1fr) minmax(4em, 5.4em)
      11px;
    gap: 8px;
    ${summaryReset}
  }
  .pet,
  .empty {
    position: relative;
  }
  /* separator between rows, inset to where the names start */
  :is(.pet, .empty) + :is(.pet, .empty)::before {
    ${avatarRowSeparator}
  }
  .name {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  /* one line, cut short like the same name in the pet list above */
  .name > span:last-child {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .empty > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .plot {
    justify-self: end;
    width: 100%;
    max-width: 6.2em;
  }
  /* too narrow for a name and a plot: the name stays, the days are in the row's details */
  @container (max-width: 15rem) {
    summary {
      grid-template-columns: minmax(0, 1fr) auto 11px;
    }
    .plot {
      display: none;
    }
  }
  .plot svg {
    display: block;
    width: 100%;
    height: auto;
    color: var(--litter-robot-tint);
    fill: currentColor;
  }
  .plot .slot {
    fill: var(--litter-robot-fill);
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
    margin: 0 0 8px;
  }
  dl > div,
  dd {
    display: contents;
  }
  dd {
    margin: 0;
    font-size: 0.875rem;
  }
  dd > span:last-child {
    text-align: start;
  }
  /* a day with no data is a quiet dash, not a count: it is not "0 visits" */
  dd > .none {
    color: var(--litter-robot-label-tertiary);
  }
  .retry {
    color: var(--litter-robot-tint);
    text-decoration: underline;
    min-height: 44px;
  }
  :is(button, summary):focus-visible {
    ${focusRing} outline-offset:-2px;
  }
  @media (forced-colors: active) {
    .plot svg {
      color: CanvasText;
    }
  }
`;
