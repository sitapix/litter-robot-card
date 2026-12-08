import {
  buttonReset,
  disclosureChevron,
  focusRing,
  pressDim,
  pressDimActive,
} from '@cards/components/button-styles';
import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
  }

  /**
   * The card is its own query container, so the hero adapts to the column it
   * is placed in (a phone-width stack column or a full-width panel) rather
   * than to the viewport.
   */
  ha-card {
    --litter-robot-controls-top: 6px;
    position: relative;
    container-type: inline-size;
  }

  /*
   * The controls take the card's place, so a short card (wide, or mini) grows
   * to show a useful run of settings rather than three rows in a slot.
   */
  ha-card[data-controls-open] {
    min-block-size: min(21rem, 70dvh);
  }

  /*
   * The face and the controls panel swap in place. Whichever one arrives
   * fades in; the one leaving goes at once, so nothing is ever stacked.
   */
  .card-face {
    transition: opacity var(--litter-robot-arrive) ease-out;
  }
  .card-face[inert] {
    visibility: hidden;
    opacity: 0;
    transition: none;
  }

  ha-card > litter-robot-controls-entity[panel] {
    position: absolute;
    inset: 0;
    /* The card slots this panel. Use its radius directly across the slot. */
    border-radius: var(--ha-card-border-radius, 24px);
    corner-shape: squircle;
    overflow: hidden;
    transition: opacity var(--litter-robot-arrive) ease-out;
    /* its close button takes the place of the button that opened it, which
       sits as far from the card's side as from its top */
    --litter-robot-controls-end: var(--litter-robot-controls-top);
  }
  @starting-style {
    ha-card > litter-robot-controls-entity[panel] {
      opacity: 0;
    }
  }

  .device-alert svg {
    color: var(--litter-robot-warning);
    flex: none;
  }
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'heading' 'levels' 'actions';
    align-items: center;
    column-gap: 13px;
    row-gap: 12px;
    --litter-robot-heading-inset: 18px;
    --litter-robot-side-inset: 20px;
    padding: var(--litter-robot-heading-inset) var(--litter-robot-side-inset)
      20px;
  }
  .hero:has(.robot-image-stack) {
    grid-template-columns: 56px minmax(0, 1fr);
    grid-template-areas: 'art heading' 'levels levels' 'actions actions';
  }
  .hero-heading,
  .mini-header {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .hero-heading {
    grid-area: heading;
  }
  .card-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .card-title {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  /*
   * Each thing said about the robot has a line of its own, on the full card
   * and the mini one: the robot's status, then its hopper, then a cleaning
   * reminder. Side by side they read as one run-on phrase ("Cleaning
   * LitterHopper ready").
   */
  .card-title-status {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
  }
  /* the next step for a status that needs the owner: its own line under the
     status, a size down, so it reads as the status's caption */
  .status-advice {
    display: grid;
    justify-items: start;
    gap: 2px;
    margin: 2px 0 0;
    font-size: 0.8125rem;
    line-height: 1.38;
  }
  .status-advice p {
    margin: 0;
    color: var(--litter-robot-label-secondary);
    text-wrap: pretty;
  }
  /*
   * More help is a link of its own under the advice, as the system writes
   * one under a setting's explanation ("Learn more…"): the advice's size and
   * weight, in the tint, on its own line. The advice reads whole, and the way
   * out to the support article is one clear target.
   */
  .help {
    position: relative;
    color: var(--litter-robot-tint);
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  /* a finger's worth of target around one line of small text */
  .help::after {
    content: '';
    position: absolute;
    inset: -13px -8px;
  }
  .help:active {
    opacity: 0.5;
  }
  .help:focus-visible {
    ${focusRing}
    border-radius: 4px;
  }
  @media (forced-colors: active) {
    .help {
      text-decoration: underline;
    }
  }
  /* the plain mini card is read from across a room: status only */
  .mini-header .status-advice {
    display: none;
  }
  .hero-heading:has(litter-robot-controls-entity) {
    align-self: stretch;
  }
  :is(.hero-heading, .mini-header):has(litter-robot-controls-entity) {
    /*
     * The name and status sit together in the middle, with the button beside
     * them. Only these two rows: the button must not add height of its own,
     * or a card with a button is spaced differently from one without. The
     * spare height beside a tall photo goes above and below them in rows the
     * button spans, so it starts at the heading's top, where its corner
     * offsets are measured from, and not at the name's.
     */
    grid-template:
      '. controls' 1fr
      'name controls' auto
      'status controls' auto
      '. controls' 1fr / minmax(0, 1fr) auto;
    row-gap: 0;
  }
  :is(.hero-heading, .mini-header):has(litter-robot-controls-entity)
    .card-title-row {
    display: contents;
  }
  :is(.hero-heading, .mini-header):has(litter-robot-controls-entity)
    .card-title {
    grid-area: name;
  }
  :is(.hero-heading, .mini-header):has(litter-robot-controls-entity)
    .card-title-status {
    grid-area: status;
    margin-block-start: 3px;
  }
  :is(.hero-heading, .mini-header) litter-robot-controls-entity {
    grid-area: controls;
    /* drawn at its own size, counted as no taller than the text beside it */
    height: 0;
  }
  :is(.hero-heading, .mini-header) litter-robot-controls-entity {
    align-self: start;
    position: relative;
    inset-block-start: calc(
      var(--litter-robot-controls-top) - var(--litter-robot-heading-inset)
    );
    /* as far from the card's side as from its top, so it sits in the corner */
    inset-inline-end: calc(
      var(--litter-robot-controls-top) - var(--litter-robot-side-inset)
    );
  }
  .hero litter-robot-robot-levels,
  .mini-body litter-robot-robot-levels {
    grid-area: levels;
    min-width: 0;
  }
  .hero litter-robot-status-panel,
  .mini litter-robot-status-panel {
    grid-area: actions;
    min-width: 0;
  }
  /* the buttons stand a little clear of the gauges above and the rule below */
  .hero litter-robot-status-panel {
    margin-block-start: 4px;
  }
  .robot-image-stack {
    grid-area: art;
    min-width: 0;
    /* the cleaning illustration is placed over the photo */
    position: relative;
  }
  /* The foreground uses a 720 × 900 canvas. The original 560 × 700 photo
     and its globe share one frame, four units from the left and 45 down. */
  .ramped-photo {
    display: block;
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 5;
  }
  .ramp-robot {
    position: absolute;
    left: calc(100% * 4 / 720);
    top: 5%;
    width: calc(100% * 560 / 720);
  }
  .ramped-photo > .ramp {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .robot-image-stack img,
  .mini-image img {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 5;
    object-fit: contain;
  }

  /*
   * Wide enough for two halves: the robot, its name and its actions on the
   * leading side, the two levels on the trailing side, and the controls
   * button in the card's top corner.
   */
  @container (min-width: 680px) {
    .hero {
      --litter-robot-heading-inset: 20px;
      --litter-robot-side-inset: 24px;
      column-gap: 22px;
      row-gap: 0;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
      grid-template-areas:
        'name levels controls'
        'status levels controls'
        'actions levels controls';
    }
    .hero:has(.robot-image-stack) {
      grid-template-columns: 70px minmax(0, 1fr) minmax(0, 1fr) auto;
      grid-template-areas:
        'art name levels controls'
        'art status levels controls'
        'actions actions levels controls';
    }
    .hero .hero-heading {
      display: contents;
    }
    .hero .card-title-row {
      display: contents;
    }
    .hero .card-title {
      grid-area: name;
      align-self: end;
    }
    .hero .card-title-status {
      grid-area: status;
      align-self: start;
      margin-block-start: 3px;
    }
    .hero litter-robot-status-panel {
      margin-block-start: 16px;
    }
  }
  @container (max-width: 335px) {
    .hero {
      --litter-robot-side-inset: 15px;
    }
    /* a narrow card gives the status the width under the button as well */
    .hero-heading:has(litter-robot-controls-entity) {
      grid-template:
        '. controls' 1fr
        'name controls' auto
        'status status' auto
        '. .' 1fr / minmax(0, 1fr) auto;
    }
  }

  .details {
    border-top: 0.5px solid var(--litter-robot-hairline);
  }

  .details-heading {
    margin: 0;
    font: inherit;
  }

  .details-toggle {
    ${buttonReset}
    display: flex;
    box-sizing: border-box;
    width: 100%;
    min-height: 48px;
    padding: 4px 8px;
    color: var(--primary-text-color);
    font-size: 1.0625rem;
    font-weight: var(--litter-robot-headline-weight);
    text-align: start;
  }

  /* The keyboard focus highlight sits inside the full-width hit target. */
  .details-row {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    padding: 0 8px;
    border-radius: 8px;
    ${pressDim}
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
    outline: none;
    color: var(--litter-robot-on-prominent);
  }
  .details-toggle:focus-visible .details-row {
    background: var(--litter-robot-prominent);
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
    color: var(--litter-robot-label-tertiary);
  }

  ${disclosureChevron('.details-toggle svg', ".details-toggle[aria-expanded='true'] svg")}

  .details-body {
    --litter-robot-trend-heading-weight: 500;
    padding-block-end: 4px;
    transition: opacity var(--litter-robot-arrive) ease-out;
  }
  @starting-style {
    .details-body {
      opacity: 0;
    }
  }

  .details-body > * + * {
    border-block-start: 0.5px solid var(--litter-robot-hairline);
  }

  /* a list section header: small, quiet, sentence case */
  .section-title {
    margin: 0;
    padding: 16px 16px 4px;
    color: var(--litter-robot-label-secondary);
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.3;
  }

  /** Graph sections sit side by side once each has room for a chart. */
  .graphs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  }

  .graphs litter-robot-pet-graph {
    min-width: 0;
  }

  ha-card.mini {
    --litter-robot-status-size: 0.875rem;
  }
  .mini-header {
    --litter-robot-heading-inset: 13px;
    --litter-robot-side-inset: 16px;
    padding: var(--litter-robot-heading-inset) var(--litter-robot-side-inset)
      8px;
  }
  ha-card.mini .card-title-row,
  ha-card.mini .card-title {
    font-size: 1.0625rem;
  }
  ha-card.mini litter-robot-robot-levels {
    display: block;
    --litter-robot-levels-padding: 0 16px 12px;
  }
  ha-card.mini.with-image > .card-face {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    grid-template-areas: 'art heading' 'levels levels' 'actions actions';
    align-items: center;
    gap: 10px;
    --litter-robot-heading-inset: 14px;
    --litter-robot-side-inset: 16px;
    padding: var(--litter-robot-heading-inset) var(--litter-robot-side-inset);
  }
  ha-card.mini.with-image > .card-face:not(:has(litter-robot-status-panel)) {
    grid-template-areas: 'art heading' 'levels levels';
  }
  .mini-image {
    grid-area: art;
  }
  .mini-body {
    display: contents;
  }
  ha-card.mini litter-robot-status-panel {
    padding: 0 16px 16px;
  }
  ha-card.mini.with-image litter-robot-status-panel {
    padding: 0;
  }
  @container (min-width: 640px) {
    .details-body {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .details-body > :not(.pets),
    .details-body > .pets:only-of-type {
      grid-column: 1 / -1;
    }
    /* side by side, the second list is not "below" the first: no line above it */
    .details-body > .pets + .pets {
      border-block-start: 0;
    }
  }
`;
