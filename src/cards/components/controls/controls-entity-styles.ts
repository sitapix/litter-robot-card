import {
  buttonReset,
  focusRing,
  pressRelease,
  pressReleaseActive,
} from '@cards/components/button-styles';
import { css } from 'lit';

export const controlsEntityStyles = css`
  :host {
    display: block;
  }
  /* Only the menu trigger shrinks to its button. Activity shares these
     styles and needs the full width of its sheet. */
  :host(litter-robot-controls-entity:not([panel])) {
    inline-size: fit-content;
  }
  .controls-button {
    ${buttonReset}
    box-sizing: border-box;
    display: grid;
    place-items: center;
    inline-size: var(--_lr-target);
    block-size: var(--_lr-target);
    flex: none;
    border-radius: 50%;
    color: var(--primary-text-color);
  }
  /*
   * The menu and close buttons share a translucent disc with a soft shadow.
   */
  .controls-button span {
    display: grid;
    place-items: center;
    inline-size: 40px;
    block-size: 40px;
    border-radius: 50%;
    background: var(--_lr-glass);
    /* the soft shadow alone lifts the disc off a white card */
    box-shadow:
      inset 0 0 0 0.5px
        color-mix(
          in srgb,
          var(--primary-text-color) var(--_lr-glass-edge, 4%),
          transparent
        ),
      var(--_lr-glass-rim, 0 0 transparent),
      0 1px 3px rgb(0 0 0 / 6%),
      0 4px 14px rgb(0 0 0 / 7%);
    ${pressRelease}
  }
  /* glass barely darkens under a pointer or a press; it never turns into a grey fill */
  @media (hover: hover) and (pointer: fine) {
    .controls-button:hover span {
      background: color-mix(
        in srgb,
        var(--primary-text-color) 4%,
        var(--_lr-glass)
      );
    }
  }
  .controls-button:active span {
    background: color-mix(
      in srgb,
      var(--primary-text-color) 8%,
      var(--_lr-glass)
    );
    ${pressReleaseActive}
  }
  .controls-button:focus-visible {
    ${focusRing}
  }
  .controls-view {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--_lr-controls-top) auto minmax(0, 1fr);
    block-size: 100%;
    background: var(--_lr-sheet);
  }
  /* The material covers the top inset and the heading. The rows slide underneath both. */
  .controls-view[data-scrolled]::before {
    content: '';
    grid-area: 1 / 1 / 3;
    z-index: 1;
    background: var(--_lr-sheet);
    box-shadow: inset 0 -0.5px var(--_lr-hairline);
  }
  @supports (
    (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px))
  ) {
    .controls-view[data-scrolled]::before {
      background: color-mix(in srgb, var(--_lr-sheet) 58%, transparent);
      -webkit-backdrop-filter: blur(12px) saturate(140%);
      backdrop-filter: blur(12px) saturate(140%);
    }
  }
  @media (prefers-reduced-transparency: reduce),
    (prefers-contrast: more),
    (forced-colors: active) {
    .controls-view[data-scrolled]::before {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      background: var(--_lr-sheet);
      border-block-end: 1px solid var(--_lr-hairline);
      box-shadow: none;
    }
  }
  .panel-heading {
    grid-area: 2 / 1;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--_lr-space-item);
    padding-inline: var(--_lr-space-edge)
      var(--_lr-controls-end, var(--_lr-space-group));
  }
  .panel-heading h2 {
    flex: 1;
    min-inline-size: 0;
    margin: 0;
    font: inherit;
    font-size: var(--_lr-type-title);
    font-weight: var(--_lr-weight-bold);
    letter-spacing: -0.015em;
    overflow-wrap: anywhere;
    color: var(--primary-text-color);
  }
  .panel-close {
    align-self: start;
  }
  @supports (
    (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px))
  ) {
    .controls-button span {
      background: color-mix(in srgb, var(--_lr-glass) 70%, transparent);
      -webkit-backdrop-filter: blur(14px) saturate(180%);
      backdrop-filter: blur(14px) saturate(180%);
    }
  }
  @media (prefers-reduced-transparency: reduce),
    (prefers-contrast: more),
    (forced-colors: active) {
    .controls-button span {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      background: var(--_lr-glass);
      box-shadow: inset 0 0 0 1px var(--_lr-hairline);
    }
  }
  .controls-rows {
    grid-area: 1 / 1 / -1;
    z-index: 0;
    display: grid;
    grid-template-rows: subgrid;
    min-block-size: 0;
    overflow-y: auto;
    overflow-anchor: none;
    overscroll-behavior: contain;
    scroll-padding-block-start: calc(var(--_lr-controls-top) + var(--_lr-target));
    /*
     * Rows scroll under the heading. Hide the scrollbar so it stays clear
     * of the rounded corners. The fade below the rows signals more content.
     */
    scrollbar-width: none;
  }
  .controls-rows::-webkit-scrollbar {
    display: none;
  }
  .controls-view[data-more] .controls-rows {
    -webkit-mask-image: linear-gradient(#000 calc(100% - 32px), transparent);
    mask-image: linear-gradient(#000 calc(100% - 32px), transparent);
  }
  .controls-list {
    grid-row: 3;
    align-self: start;
    display: grid;
    gap: var(--_lr-space-item);
    min-inline-size: 0;
    margin-inline: var(--_lr-space-group);
    padding-block: var(--_lr-space-part) var(--_lr-space-group);
  }
  /* On a short card a heading above the rows can cover the first action.
     Keep the close button beside the list and let the rows use the height.
     The section already carries the device controls name. */
  @container lr-panel (max-height: 8.5rem) {
    .controls-view {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: minmax(0, 1fr);
    }
    .panel-heading {
      grid-area: 1 / 2;
      padding-block-start: var(--_lr-controls-top);
      padding-inline: 0 var(--_lr-controls-end);
    }
    .panel-heading h2,
    .controls-view[data-scrolled]::before {
      display: none;
    }
    .controls-rows {
      grid-area: 1 / 1;
      scroll-padding-block-start: var(--_lr-space-part);
    }
    .controls-list {
      grid-row: 1;
      margin-inline-end: var(--_lr-space-part);
      padding-block: var(--_lr-space-item);
    }
    .controls-view[data-more] .controls-rows {
      -webkit-mask-image: linear-gradient(#000 calc(100% - 12px), transparent);
      mask-image: linear-gradient(#000 calc(100% - 12px), transparent);
    }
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
