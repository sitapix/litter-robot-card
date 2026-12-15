import { ROOMY, WIDE } from '@cards/components/breakpoints';
import { css } from 'lit';

/** Full starts with a thumbnail. Larger photos get a column when there is room. */
export const fullStyles = css`
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'heading' 'levels';
    align-items: center;
    /*
     * One inset all round, the one the details below are set on, so the card
     * has a single leading edge; and one gap between its groups (the name,
     * the levels, the buttons), wider than any gap inside a group.
     */
    --_lr-column-gap: var(--_lr-space-item);
    column-gap: var(--_lr-column-gap);
    row-gap: var(--_lr-space-group);
    --_lr-heading-inset: var(--_lr-inset);
    --_lr-side-inset: var(--_lr-inset);
    padding: var(--_lr-inset);
    /* The thumbnail gives some of its width back to the name on a narrow card. */
    --_lr-thumb: min(16cqi, 56px);
  }
  .hero:has(.robot-image-stack) {
    grid-template-columns: var(--_lr-thumb) minmax(0, 1fr);
    grid-template-areas: 'art heading' 'levels levels';
  }
  .robot-image-stack {
    grid-area: art;
  }
  .hero .heading {
    grid-area: heading;
  }
  .hero litter-robot-levels {
    grid-area: levels;
  }
  /*
   * The name is set a little smaller on a narrow card, down to the compact
   * card's size, so a word of it is not broken in two beside the button.
   */
  .hero .card-title {
    /* metric: between two steps, the name's size follows the card's width */
    font-size: clamp(
      var(--_lr-type-body),
      0.6rem + 3.4cqi,
      var(--_lr-type-title)
    );
  }

  /*
   * The buttons are a band of their own under what the card reports: as far
   * below the levels as they are from the card's sides and from the line under
   * them. The row gap is the first 16px of that. Optional advice and
   * actions span all columns in source order, so neither leaves an empty row.
   */
  .hero litter-robot-status-panel {
    grid-column: 1 / -1;
    min-inline-size: 0;
    margin-block-start: calc(var(--_lr-inset) - var(--_lr-space-group));
  }

  /* Only a thumbnail or a face without artwork splits into two halves.
     Larger pictures keep the heading together at every width. */
  @container lr-card (min-width: ${WIDE}) {
    .hero {
      --_lr-levels-flow: column;
      --_lr-column-gap: var(--_lr-space-edge);
    }
    .hero:not(.side) {
      --_lr-thumb: 70px;
      row-gap: 0;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
      grid-template-areas:
        'name levels controls'
        'status levels controls'
        'actions levels controls';
    }
    .hero:not(.side):has(.robot-image-stack) {
      grid-template-columns:
        var(--_lr-thumb) minmax(0, 1fr) minmax(0, 1fr)
        auto;
      grid-template-areas:
        'art name levels controls'
        'art status levels controls'
        'actions actions levels controls';
    }
    .hero[data-gauges='0']:not(.side) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: 'name controls' 'status controls' 'actions actions';
    }
    .hero[data-gauges='0']:not(.side):has(.robot-image-stack) {
      grid-template-columns: var(--_lr-thumb) minmax(0, 1fr) auto;
      grid-template-areas: 'art name controls' 'art status controls' 'actions actions actions';
    }
    .hero:not(.side) .heading {
      display: contents;
    }
    .hero:not(.side) .card-title {
      align-self: end;
    }
    .hero:not(.side) .card-title-status {
      align-self: start;
    }
    .hero:not(.side) litter-robot-status-panel {
      grid-area: actions;
      margin-block-start: var(--_lr-space-group);
    }
  }

  @container lr-card (min-width: ${ROOMY}) {
    .hero.medium {
      --_lr-art: min(clamp(80px, 25cqi, 104px), var(--_lr-frame) * 0.8);
    }
    .hero.large {
      position: relative;
      /* Give the name and bars up to 12.5rem before the photo grows to a
         third of the card. At larger text sizes keep the photo visible. */
      --_lr-art: min(
        clamp(21cqi, 100% - var(--_lr-column-gap) - 12.5rem, 34cqi),
        168px,
        var(--_lr-max-art)
      );
    }
    .hero.start {
      grid-template-columns: var(--_lr-art) minmax(0, 1fr);
      grid-template-areas: 'art heading' 'art levels';
    }
    .hero.end {
      grid-template-columns: minmax(0, 1fr) var(--_lr-art);
      grid-template-areas: 'heading art' 'levels art';
    }
    /* The menu sits closer to the edge than the text. Give the name
       part of that inset while leaving the tap target in the corner. */
    .hero.start .heading > litter-robot-controls-entity {
      margin-inline-start: calc(-1 * var(--_lr-space-part));
    }
    .hero.side .heading {
      align-self: start;
    }
    /*
     * Centre both sizes on the name, one status line and the gauges. Cap
     * that frame at its resting height so extra status lines can extend
     * the card without moving or enlarging the robot.
     */
    .hero.side {
      --_lr-levels-height: var(--_lr-target);
      --_lr-frame: calc(
        3rem + var(--_lr-space-group) + var(--_lr-levels-height) +
          var(--_lr-action-height, 0px)
      );
      --_lr-max-art: calc((var(--_lr-frame) + 2 * var(--_lr-space-part)) * 0.8);
    }
    .hero.side.tanks {
      --_lr-tank-figure: 3.875rem;
      --_lr-tank-reading-size: var(--_lr-type-title);
      --_lr-tank-gap: var(--_lr-space-part);
      /* A 36px tank, its spacing and two lines of text. */
      --_lr-levels-height: calc(48px + 2rem);
    }
    .hero.side[data-gauges='0'] {
      --_lr-levels-height: 0px;
    }
    .hero.side .robot-image-stack {
      container: lr-photo / size;
      position: relative;
      align-self: stretch;
      min-block-size: calc(var(--_lr-picture-top, 0px) + 50px);
    }
    /* The hopper adds a line to the column beside the photo. Centre
       the same image on that taller column, keeping its width unchanged. */
    .hero:has([data-chip='hopper']) .robot-photo-fit {
      --_lr-hopper-line: calc(
        var(--_lr-type-footnote) * var(--_lr-leading-text) +
          var(--_lr-space-hair)
      );
    }
    .hero.side .robot-photo-fit {
      position: absolute;
      inset: 0;
      min-block-size: inherit;
      max-block-size: calc(var(--_lr-frame) + var(--_lr-hopper-line, 0px));
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      padding-block-start: var(--_lr-picture-top, 0px);
    }
    .hero.side .robot-photo {
      flex: none;
      min-inline-size: 0;
      /* At most the column width, with up to 8px of inset above and below. */
      block-size: min(125cqi, 100% + 2 * var(--_lr-space-part));
      aspect-ratio: 4 / 5;
    }
    /* Leave the button's entire tap target clear of the picture. */
    .hero.end:has(litter-robot-controls-entity) {
      --_lr-controls-clearance: calc(
        var(--_lr-controls-top) + var(--_lr-target) + var(--_lr-space-part)
      );
    }
    .hero.end .robot-photo {
      inset-inline: auto var(--_lr-picture-offset);
    }
    /* out of the heading's flow, so the name has the whole of its column */
    .hero.end .heading > litter-robot-controls-entity {
      /* The advice band can add implicit grid rows below the picture. */
      grid-area: auto;
      position: absolute;
      inset-block-start: var(--_lr-controls-top);
      inset-inline-end: var(--_lr-controls-top);
      block-size: auto;
    }
  }

  /*
   * Two tanks on one line are a shorter column than two bars, and the picture
   * is drawn to that height. Its side of the card is no wider than that
   * picture comes to, which leaves the tanks the room to share the line.
   */
  @container lr-card (min-width: ${ROOMY}) and (width < ${WIDE}) {
    .hero.side {
      --_lr-column-gap: var(--_lr-space-group);
    }
    /* Keep the photo out of the smaller gap above the buttons. */
    .tanks:has(litter-robot-status-panel) .robot-photo {
      max-block-size: 100%;
    }
    /*
     * Beside a large or medium picture, the advice for a status runs across
     * the card under the levels, not under the status. The column beside the
     * picture then stays the height the picture is drawn to, so the picture
     * neither moves nor is left with a hole under it, and the advice sits
     * right over the buttons that act on it.
     */
    .hero.side .heading .status-advice {
      display: none;
    }
    .hero.side > .advice-band {
      display: grid;
      gap: var(--_lr-space-part);
      grid-column: 1 / -1;
      min-inline-size: 0;
    }
    .hero.side > .advice-band .status-advice {
      margin: 0;
    }
    /* its status's sign, then the words, set as the advice is */
    .advised {
      display: flex;
      gap: var(--_lr-space-part);
      min-inline-size: 0;
      font-size: var(--_lr-type-footnote);
      line-height: var(--_lr-leading-text);
    }
    .hero.side:not(.tanks)[data-gauges='2'] {
      --_lr-levels-height: calc(2 * var(--_lr-target) + var(--_lr-space-item));
    }
    .hero.large.tanks {
      /* Leave room for two 36px tanks, three 8px gaps and both readings. */
      --_lr-art: min(
        clamp(
          24cqi,
          100% - var(--_lr-column-gap) - 96px - 2 * var(--_lr-tank-figure),
          28cqi
        ),
        128px,
        var(--_lr-max-art)
      );
    }
    .hero.end:has(litter-robot-controls-entity) {
      --_lr-picture-top: calc(var(--_lr-controls-clearance) - var(--_lr-inset));
    }
    /* A tall column leaves room for two rows of tanks. */
    @container lr-photo (min-height: calc(120px + 7rem)) {
      .hero.tanks[data-gauges='2'] .robot-photo-fit {
        max-block-size: calc(
          var(--_lr-frame) + var(--_lr-hopper-line, 0px) +
            var(--_lr-space-item) + var(--_lr-levels-height)
        );
      }
    }
  }

  /*
   * A wide card keeps the same arrangement, with the buttons beside the
   * picture as well: one column to read down, starting at the name, and the
   * picture as tall as all of it. The two levels have room to sit side by
   * side.
   */
  @container lr-card (min-width: ${WIDE}) {
    .hero.large {
      /* Return unused width to the readings on cards without actions. */
      --_lr-art: min(148px, var(--_lr-max-art));
    }
    .hero.end:has(litter-robot-status-panel) {
      grid-template-areas: 'heading art' 'levels art' 'actions art';
    }
    .hero.start:has(litter-robot-status-panel) {
      grid-template-areas: 'art heading' 'art levels' 'art actions';
    }
    .hero.medium {
      --_lr-art: min(112px, var(--_lr-frame) * 0.8);
    }
    .hero.side:has(litter-robot-status-panel) {
      --_lr-action-height: calc(var(--_lr-space-group) + var(--_lr-target));
    }
    /* Here the corner button fits beside a full-height picture. */
    .hero.end:has(litter-robot-controls-entity) {
      padding-inline-end: var(--_lr-controls-clearance);
    }
    .hero.side litter-robot-status-panel {
      grid-area: actions;
      margin-block-start: 0;
    }
  }

  @container lr-card (width < ${WIDE}) {
    /* Tanks reserve a line for warnings. Leave 8px when actions follow. */
    .tanks litter-robot-levels + litter-robot-status-panel {
      margin-block-start: calc(var(--_lr-space-part) - var(--_lr-space-group));
    }
  }

  /* No readings yet. An unused grid row would still add its gaps. */
  .hero[data-gauges='0'] {
    row-gap: 0;
  }
  .hero[data-gauges='0'] :is(.advice-band, litter-robot-status-panel) {
    margin-block-start: var(--_lr-space-group);
  }
`;
