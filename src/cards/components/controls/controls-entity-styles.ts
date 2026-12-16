import { css } from 'lit';

/** The device controls' own rows, inside the panel frame. */
export const controlsEntityStyles = css`
  /* Only the menu trigger shrinks to its button. The panel fills what
     holds it. */
  :host(litter-robot-controls-entity:not([panel])) {
    inline-size: fit-content;
  }
  /* one rounded group of rows, with hairlines only between its rows */
  .group {
    display: grid;
    min-inline-size: 0;
    padding-inline: var(--_lr-space-group);
    border-radius: 14px;
    background: var(--_lr-group);
  }
  .group > * + * {
    border-block-start: var(--_lr-divider);
  }
  @media (forced-colors: active), (prefers-contrast: more) {
    .group {
      border: 1px solid var(--_lr-hairline);
    }
  }
  /* an action on the sheet itself is filled like the groups beside it */
  .controls-list > litter-robot-status-panel,
  .controls-list > litter-robot-status-panel-item,
  .paired > litter-robot-status-panel-item {
    --_lr-fill: var(--_lr-group);
  }
  /* a group and the action that belongs to it, closer than two groups are */
  .paired {
    display: grid;
    gap: var(--_lr-space-part);
    min-inline-size: 0;
  }
  .controls-list > p {
    margin: var(--_lr-space-part) var(--_lr-space-pair);
    color: var(--_lr-label-secondary);
  }
  .day + .day {
    border-block-start: var(--_lr-divider);
  }
  .day h3 {
    margin: var(--_lr-space-item) 0 0;
    font: inherit;
    font-weight: var(--_lr-weight-semibold);
  }
`;
