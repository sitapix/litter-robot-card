import { WIDE } from '@cards/components/breakpoints';
import { css } from 'lit';

/** Compact keeps the gauges below the heading until they can share a row. */
export const compactStyles = css`
  ha-card.compact {
    --_lr-status-size: var(--_lr-type-footnote);
  }
  .compact > .card-face {
    --_lr-heading-inset: var(--_lr-space-item);
    --_lr-side-inset: var(--_lr-space-group);
    --_lr-column-gap: var(--_lr-space-part);
    /* Optional rows follow the heading in source order. Reserve columns
       only for the parts that share its line. */
    --_lr-columns: minmax(0, 1fr);
    display: grid;
    grid-template-columns: var(--_lr-columns);
    align-items: center;
    gap: var(--_lr-space-part) var(--_lr-column-gap);
    padding-block: var(--_lr-heading-inset) var(--_lr-space-group);
    padding-inline: var(--_lr-side-inset);
  }
  .compact.with-image > .card-face {
    --_lr-thumb: min(16cqi, 40px);
    grid-template-columns: var(--_lr-thumb) var(--_lr-columns);
  }

  .compact .heading {
    flex: 1 1 9.5rem;
  }
  .compact .card-title {
    font-size: var(--_lr-type-body);
  }
  .compact litter-robot-levels {
    display: block;
    --_lr-inline-label-size: var(--_lr-type-footnote);
    --_lr-inline-reading-size: var(--_lr-type-body);
  }
  .compact litter-robot-status-panel {
    min-inline-size: 0;
    grid-column: 1 / -1;
    flex-basis: 100%;
    margin-block-start: var(--_lr-space-part);
  }
  @container lr-card (width < ${WIDE}) {
    .compact litter-robot-levels {
      grid-column: 1 / -1;
    }
    /* Tanks can share a line with the name when neither the photo nor
       the menu needs space. Let the text decide when they fit. */
    .compact > .card-face:has(litter-robot-levels[tanks]):not(
      :has(.compact-image, litter-robot-controls-entity)
    ) {
      display: flex;
      flex-wrap: wrap;
      column-gap: var(--_lr-space-group);
    }
  }

  @container lr-card (min-width: ${WIDE}) {
    /* One row for the name, status and both gauges. Optional actions
       keep the whole row immediately below them. */
    .compact > .card-face {
      --_lr-column-gap: var(--_lr-space-group);
      --_lr-tank-spacing: space-around;
      padding-block: var(--_lr-space-group);
    }
    .compact > .card-face:has(litter-robot-levels) {
      --_lr-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    }
    .compact .heading > litter-robot-controls-entity {
      position: absolute;
      grid-area: auto;
      inset-block-start: var(--_lr-controls-top);
      inset-inline-end: var(--_lr-controls-top);
      block-size: auto;
    }
    /* The last column leaves room for the corner button. */
    .compact:has(.heading litter-robot-controls-entity)
      litter-robot-levels,
    .compact .card-face:not(:has(litter-robot-levels))
      .heading:has(litter-robot-controls-entity) {
      padding-inline-end: var(--_lr-target);
    }
  }
`;
