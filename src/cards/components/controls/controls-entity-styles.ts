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
  :host(:not([panel])) {
    inline-size: fit-content;
  }
  .controls-button {
    ${buttonReset} box-sizing:border-box;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
    border-radius: 50%;
    color: var(--primary-text-color);
  }
  /*
   * The "more" button and the panel's close button are discs of glass, the
   * shape iOS gives both: translucent, with a lit rim and a soft shadow
   * instead of a flat fill.
   */
  .controls-button span {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--litter-robot-glass);
    /* no drawn edge: a soft shadow is what lifts the disc off a white card */
    box-shadow:
      inset 0 0 0 0.5px
        color-mix(
          in srgb,
          var(--primary-text-color) var(--litter-robot-glass-edge, 4%),
          transparent
        ),
      var(--litter-robot-glass-rim, 0 0 transparent),
      0 1px 3px rgb(0 0 0 / 7%),
      0 5px 18px rgb(0 0 0 / 10%);
    ${pressRelease}
  }
  /* glass barely darkens under a pointer or a press; it never turns into a grey fill */
  @media (hover: hover) {
    .controls-button:hover span {
      background: color-mix(
        in srgb,
        var(--primary-text-color) 4%,
        var(--litter-robot-glass)
      );
    }
  }
  .controls-button:active span {
    background: color-mix(
      in srgb,
      var(--primary-text-color) 8%,
      var(--litter-robot-glass)
    );
    ${pressReleaseActive}
  }
  .controls-button:focus-visible {
    ${focusRing}
  }
  .controls-view {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--litter-robot-controls-top) auto minmax(0, 1fr);
    block-size: 100%;
    background: var(--litter-robot-sheet);
  }
  /* The material covers the top inset and the heading. The rows slide underneath both. */
  .controls-view[data-scrolled]::before {
    content: '';
    grid-area: 1 / 1 / 3;
    z-index: 1;
    background: var(--litter-robot-sheet);
    box-shadow: inset 0 -0.5px var(--litter-robot-hairline);
  }
  @supports (
    (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px))
  ) {
    .controls-view[data-scrolled]::before {
      background: color-mix(
        in srgb,
        var(--litter-robot-sheet) 58%,
        transparent
      );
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
      background: var(--litter-robot-sheet);
      border-block-end: 1px solid var(--litter-robot-hairline);
      box-shadow: none;
    }
  }
  .panel-heading {
    grid-area: 2 / 1;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-inline: 20px var(--litter-robot-controls-end, 20px);
  }
  .panel-heading h2 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font: inherit;
    font-size: 1.1875rem;
    font-weight: var(--litter-robot-headline-weight);
    letter-spacing: -0.015em;
    color: var(--primary-text-color);
  }
  .panel-close {
    align-self: start;
  }
  @supports (
    (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px))
  ) {
    .controls-button span {
      background: color-mix(
        in srgb,
        var(--litter-robot-glass) 70%,
        transparent
      );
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
      background: var(--litter-robot-glass);
      box-shadow: inset 0 0 0 1px var(--litter-robot-hairline);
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
    scroll-padding-block-start: calc(var(--litter-robot-controls-top) + 44px);
    /*
     * The rows scroll under the heading, so the scroller is as tall as the card
     * and any scrollbar runs behind the heading and into the round corners. Like
     * an iOS list, it shows none; the row cut off at the bottom says there is more.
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
    gap: 12px;
    min-width: 0;
    margin-inline: 16px;
    padding-block: 6px 16px;
  }
  /* one rounded group of rows, with hairlines only between its rows */
  .group {
    display: grid;
    min-width: 0;
    padding-inline: 14px;
    border-radius: 14px;
    background: var(--litter-robot-group);
  }
  .group > * + * {
    border-block-start: 0.5px solid var(--litter-robot-hairline);
  }
  @media (forced-colors: active), (prefers-contrast: more) {
    .group {
      border: 1px solid var(--litter-robot-hairline);
    }
  }
  /* an action on the sheet itself is filled like the groups beside it */
  .controls-list > litter-robot-status-panel-item,
  .paired > litter-robot-status-panel-item {
    --litter-robot-fill: var(--litter-robot-group);
  }
  /* a group and the action that belongs to it, closer than two groups are */
  .paired {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  .controls-list > p {
    margin: 8px 4px;
    color: var(--litter-robot-label-secondary);
  }
  .day + .day {
    border-block-start: 0.5px solid var(--litter-robot-hairline);
  }
  .day h3 {
    margin: 12px 0 0;
    font: inherit;
    font-weight: 600;
  }
`;
