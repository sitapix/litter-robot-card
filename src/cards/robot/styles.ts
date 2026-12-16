import { ROOMY } from '@cards/components/breakpoints';
import {
  hitPadding,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';
import { compactStyles } from './compact-styles';
import { detailsStyles } from './details-styles';
import { fullStyles } from './full-styles';

/** A half-width section can give the name a full line below the menu. */
const stackedHeading = css`
  grid-template:
    '. controls' max(var(--_lr-target), var(--_lr-thumb, 0px) * 1.25)
    'name name' auto
    'status status' auto / minmax(0, 1fr) auto;
`;

/** Both faces share a heading, status stack, thumbnail and controls overlay. */
export const styles = css`
  :host {
    display: block;
  }

  /**
   * The card is its own query container, so the hero adapts to the column it
   * is placed in: a phone-width stack column or a full-width panel.
   */
  ha-card, .compact {
    --_lr-controls-top: 6px;
    position: relative;
    container: lr-card / inline-size;
  }

  ha-card.grouped {
    overflow: clip;
  }
  litter-robot-row + litter-robot-row {
    border-block-start: var(--_lr-divider);
  }
  .missing p {
    overflow-wrap: anywhere;
  }

  /*
   * The face keeps the card's height while the controls cover it. Their
   * rows scroll inside that space so the next card stays put.
   */
  .card-face {
    /*
     * How far the full card's content stands in from its edges, the details
     * under the fold included: far enough to sit clear of its round corners.
     */
    --_lr-inset: var(--_lr-space-edge);
    transition: opacity var(--_lr-arrive) ease-out;
  }
  .card-face[inert] {
    visibility: hidden;
    opacity: 0;
    transition: none;
  }

  ha-card > litter-robot-controls-entity[panel] {
    position: absolute;
    inset: 0;
    container: lr-panel / size;
    /* The card slots this panel. Use its radius directly across the slot. */
    border-radius: var(--ha-card-border-radius, 24px);
    corner-shape: squircle;
    overflow: clip;
    transition: opacity var(--_lr-arrive) ease-out;
    /* its close button takes the place of the button that opened it, which
       sits as far from the card's side as from its top */
    --_lr-controls-end: var(--_lr-controls-top);
  }
  @starting-style {
    ha-card > litter-robot-controls-entity[panel] {
      opacity: 0;
    }
  }

  /* tinted, as it is unless told otherwise, the primary button is a grey one with its label in the accent */
  [data-buttons='tinted'] {
    --_lr-primary-fill: var(--_lr-fill);
    --_lr-primary-label: var(--_lr-tint);
  }

  @container (width < ${ROOMY}) {
    /* a narrow card has less to give its edges */
    .card-face {
      --_lr-inset: var(--_lr-space-group);
    }
  }

  /* Full and compact use the same grid. A wide face can place the
     name and status directly in its own grid using the same areas. */
  .heading {
    display: grid;
    grid-template: 'name' auto 'status' auto / minmax(0, 1fr);
    min-inline-size: 0;
  }
  .card-title {
    grid-area: name;
    min-inline-size: 0;
  }

  /*
   * Each thing said about the robot has a line of its own, on the full card
   * and the compact one: the robot's status, then its hopper, then a cleaning
   * reminder. Side by side they read as one run-on phrase ("Cleaning
   * LitterHopper ready").
   */
  .card-title-status {
    grid-area: status;
    margin-block-start: var(--_lr-space-pair);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--_lr-space-hair);
    min-inline-size: 0;
    /* Keep the extra tap areas behind the labels and above the card. */
    isolation: isolate;
  }
  /* the next step for a status that needs the owner: its own line under the
     status, a size down, so it reads as the status's caption */
  .status-advice {
    display: grid;
    justify-items: start;
    gap: var(--_lr-space-hair);
    margin-block-start: var(--_lr-space-hair);
    font-size: var(--_lr-type-footnote);
    line-height: var(--_lr-leading-text);
  }
  .status-advice p {
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--_lr-label-secondary);
    text-wrap: pretty;
  }
  /* Give the support link a separate tap target below the advice. */
  .help {
    position: relative;
    color: var(--_lr-tint);
    text-decoration: none;
    border-radius: 4px;
    -webkit-tap-highlight-color: transparent;
    ${pressDim}
  }
  /* a finger's worth of target around one line of small text */
  .help::after {
    ${hitPadding}
  }
  ${pressStates(['.help'])}
  @media (forced-colors: active) {
    .help {
      text-decoration: underline;
    }
  }
  /* the advice again, for the arrangements that set it across the card */
  .advice-band {
    display: none;
  }
  .hero .heading:has(> litter-robot-controls-entity) {
    align-self: stretch;
  }
  .heading:has(> litter-robot-controls-entity) {
    /*
     * The button starts at the heading's top. Spare height beside a tall
     * photo goes above and below the name and status together.
     */
    grid-template:
      '. controls' 1fr
      'name controls' auto
      'status status' auto
      '. .' 1fr / minmax(0, 1fr) auto;
  }
  .heading:has(> litter-robot-controls-entity) .card-title {
    /* A long first alert can reach the corner. Clear the menu's tap target
       before the status claims the full width of the heading. */
    display: grid;
    align-content: end;
    min-block-size: calc(
      var(--_lr-controls-top) + var(--_lr-target) - var(--_lr-heading-inset) - var(--_lr-space-pair)
    );
  }
  .heading > litter-robot-controls-entity {
    grid-area: controls;
    /* drawn at its own size, counted as no taller than the text beside it */
    block-size: 0;
    align-self: start;
    position: relative;
    inset-block-start: calc(var(--_lr-controls-top) - var(--_lr-heading-inset));
    /* as far from the card's side as from its top, so it sits in the corner */
    inset-inline-end: calc(var(--_lr-controls-top) - var(--_lr-side-inset));
  }

  litter-robot-levels {
    min-inline-size: 0;
  }

  .robot-image-stack,
  .compact-image {
    min-inline-size: 0;
    /*
     * The picture starts level with the name and stays there. A status with
     * advice under it makes the column beside the picture taller; set in the
     * middle of that, the robot would slide down the card whenever it had
     * something to say.
     */
    align-self: start;
  }
  /* Thumbnails take their height from the image itself. */
  .robot-photo-fit {
    display: contents;
  }
  /* Balance the card inset and the text gap around the whole picture. */
  .robot-photo,
  .compact-image {
    --_lr-picture-offset: calc(
      (var(--_lr-column-gap) - var(--_lr-side-inset)) / 2
    );
    position: relative;
    inset-inline-start: var(--_lr-picture-offset);
    /* A long press on the robot should not open the phone's image preview. */
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  .robot-image-stack img,
  .compact-image img {
    display: block;
    inline-size: 100%;
    aspect-ratio: 4 / 5;
    object-fit: contain;
    pointer-events: none;
  }

  /* In a narrow column a stack of warnings needs the width of the photo
     too. Keep the title beside the thumbnail and start the status below it. */
  @container lr-card (14rem <= width < 16rem) and (width < ${ROOMY}) {
    :is(.hero:has(.robot-image-stack), .compact.with-image):has(.chip:not(.quiet))
      .card-title {
      min-block-size: calc(var(--_lr-thumb) * 1.25);
      display: grid;
      align-content: center;
    }
    :is(.hero:has(.robot-image-stack), .compact.with-image):has(.chip:not(.quiet))
      .card-title-status {
      margin-inline-start: calc(-1 * (var(--_lr-thumb) + var(--_lr-column-gap)));
    }
  }

  /* In a half-width section the thumbnail and menu share the top line.
     The name and status can then use the full width below them. */
  @container lr-card (width < 14rem) and (width < ${ROOMY}) {
    :is(.hero:has(.robot-image-stack), .compact.with-image) .heading {
      margin-inline-start: calc(-1 * (var(--_lr-thumb) + var(--_lr-column-gap)));
      ${stackedHeading}
    }
    :is(.hero:has(.robot-image-stack), .compact.with-image)
      .heading:has(> litter-robot-controls-entity) .card-title {
      min-block-size: 0;
    }
  }
  /* With large text even the menu alone needs its own line. */
  @container lr-card (width < 9rem) and (width < ${ROOMY}) {
    .heading:has(> litter-robot-controls-entity) {
      ${stackedHeading}
    }
    .heading:has(> litter-robot-controls-entity) .card-title {
      min-block-size: 0;
    }
  }

  ${fullStyles}
  ${compactStyles}
  ${detailsStyles}
`;
