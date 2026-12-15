import {
  buttonReset,
  disclosureChevron,
  pressDim,
  pressDimActive,
} from '@cards/components/button-styles';
import { css } from 'lit';

/** The disclosure row and the activity, pets and charts below it. */
export const detailsStyles = css`
  .details {
    border-block-start: var(--_lr-divider);
  }

  .details-heading {
    margin: 0;
    font: inherit;
  }

  .details-toggle {
    ${buttonReset}
    display: flex;
    box-sizing: border-box;
    inline-size: 100%;
    /*
     * The card's last row while closed: its words stand as far from the
     * card's bottom edge as from its side, clear of the round corners.
     */
    min-block-size: max(48px, var(--_lr-inset) * 2 + 8px);
    /* its highlight reaches 8px past the words, which sit on the card's inset */
    padding: var(--_lr-space-pair)
      calc(var(--_lr-inset) - var(--_lr-space-part));
    color: var(--primary-text-color);
    font-size: var(--_lr-type-body);
    font-weight: var(--_lr-weight-bold);
    text-align: start;
  }

  /* The keyboard focus highlight sits inside the full-width hit target. */
  .details-row {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    gap: var(--_lr-space-item);
    min-inline-size: 0;
    padding: 0 var(--_lr-space-part);
    border-radius: 8px;
    ${pressDim}
  }

  .details-row > span {
    min-inline-size: 0;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  .details-row svg {
    flex: none;
  }
  /*
   * A disclosure row opens in place, so it dims like the card's other
   * disclosure rows. A fill is for rows that act or navigate.
   */
  .details-toggle:active .details-row {
    ${pressDimActive}
  }

  .details-toggle:focus-visible {
    outline: 2px solid transparent;
    outline-offset: -2px;
    color: var(--_lr-on-prominent);
  }
  .details-toggle:focus-visible .details-row {
    background: var(--_lr-prominent);
  }
  .details-toggle:focus-visible svg {
    color: inherit;
  }

  @media (forced-colors: active) {
    .details-toggle:focus-visible .details-row {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }

  /* a disclosure chevron: points right when closed, turns down when open */
  .details-toggle svg {
    color: var(--_lr-label-tertiary);
  }

  ${disclosureChevron('.details-toggle svg', ".details-toggle:not([aria-haspopup])[aria-expanded='true'] svg")}

  .details-body {
    --_lr-trend-heading-color: var(--_lr-label-secondary);
    padding-block-end: var(--_lr-space-pair);
    transition: opacity var(--_lr-arrive) ease-out;
  }
  @starting-style {
    .details-body {
      opacity: 0;
    }
  }

  .details-body > * + * {
    border-block-start: var(--_lr-divider);
  }

  /* a list section header: small, quiet, sentence case */
  .section-title {
    margin: 0;
    padding: var(--_lr-space-group) var(--_lr-inset) var(--_lr-space-pair);
    color: var(--_lr-label-secondary);
    font-size: var(--_lr-type-subhead);
    font-weight: var(--_lr-weight-semibold);
    line-height: var(--_lr-leading-text);
  }

  /** Graph sections sit side by side once each has room for a chart. */
  .graphs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  }

  .graphs litter-robot-pet-graph {
    min-inline-size: 0;
  }

  @container (min-width: 640px) {
    .details-body {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .details-body > * {
      grid-column: 1 / -1;
    }
    .details-body > .activity:has(+ .pets),
    .details-body > .activity + .pets {
      grid-column: auto;
    }
    .details-body > .activity + .pets {
      border-block-start: 0;
    }
  }
`;
