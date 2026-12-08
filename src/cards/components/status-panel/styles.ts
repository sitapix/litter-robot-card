import {
  buttonReset,
  focusRing,
  pressRelease,
  pressReleaseActive,
  spinKeyframes,
  spinnerRing,
} from '@cards/components/button-styles';
import { continuousCornerFallback } from '@cards/components/continuous-corners';
import { css } from 'lit';

export const statusPanelStyles = css`
  :host {
    display: block;
    min-width: 0;
  }
  .panel {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  /* the buttons fill the row between them, so it ends where the gauges do */
  .panel > litter-robot-status-panel-item {
    flex: 1 1 13rem;
  }
  /*
   * When the row is short of room, the cycle button gives up more of it: its
   * captions are short, and the drawer button's is the first that would wrap.
   */
  .panel > [item-type='vacuum'] {
    flex: 1 2 10rem;
  }
  /* below this the two captions would both wrap side by side, so the buttons stack */
  @container (max-width: 22rem) {
    .panel {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;

export const statusPanelItemStyles = css`
  :host {
    display: block;
    min-width: 0;
    max-width: 100%;
  }
  .action {
    ${buttonReset}
    box-sizing: border-box;
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 44px;
    padding: 2px 15px;
    --action-icon-size: 18px;
    --action-gap: 8px;
    --litter-robot-curve: 22px;
    --litter-robot-surface: var(--litter-robot-fill);
    --litter-robot-stroke: 0px;
    --litter-robot-surface-edge: transparent;
    border: var(--litter-robot-stroke) solid var(--litter-robot-surface-edge);
    border-radius: 13px;
    background: var(--litter-robot-surface);
    color: var(--primary-text-color);
    font-size: 0.9375rem;
    font-weight: 400;
    line-height: 1.3;
    text-align: center;
    /* a caption too long for its button wraps, and the button grows to hold it */
    overflow-wrap: anywhere;
    user-select: none;
    /* a hold opens more-info; the system callout must not open over it */
    -webkit-touch-callout: none;
    ${pressRelease}
  }
  .action-content {
    position: absolute;
    inset: 0;
    padding: inherit;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--action-gap);
  }
  /* Overlap every caption so its width and wrapped height are reserved from the first render. */
  .action-size {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding-inline-start: calc(var(--action-icon-size) + var(--action-gap));
    font-weight: 600;
    visibility: hidden;
  }
  .action-size > span {
    grid-area: 1 / 1;
  }
  .action-symbol {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: var(--action-icon-size);
    block-size: var(--action-icon-size);
    color: var(--litter-robot-tint);
  }
  .action-symbol ha-icon {
    --mdc-icon-size: var(--action-icon-size);
  }
  .action-symbol > * {
    grid-area: 1 / 1;
  }
  .action-symbol svg {
    width: var(--action-icon-size);
    height: var(--action-icon-size);
  }
  .action-label {
    min-width: 0;
  }
  .action[data-primary] {
    color: var(--litter-robot-tint);
    font-weight: 600;
  }
  .action[aria-disabled='true'] {
    color: var(--litter-robot-label-secondary);
    --litter-robot-surface: var(--litter-robot-disabled-fill);
    cursor: default;
  }
  .action[aria-disabled='true'] .action-symbol {
    color: inherit;
  }
  .action:focus-visible {
    ${focusRing}
  }
  .action[aria-disabled='false']:active {
    filter: var(--litter-robot-press-filter);
    ${pressReleaseActive}
  }
  .spinner {
    display: none;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .request-error {
    display: block;
    contain: inline-size;
    margin: 5px 2px 0;
    color: var(--litter-robot-error);
    font-size: 0.8125rem;
    line-height: 1.4;
  }
  ${continuousCornerFallback(css`.action`)}
  @supports (corner-shape: squircle) {
    .action {
      border-radius: 22px;
      corner-shape: squircle;
    }
  }
  @container (max-width: 24em) {
    .action {
      padding-inline: 10px;
      --action-gap: 6px;
      --action-icon-size: 16px;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .busy .control-symbol {
      visibility: hidden;
    }
    .spinner {
      display: block;
      ${spinnerRing(16, 0.8)}
      border: 2px solid color-mix(in srgb, currentColor 24%, transparent);
      border-top-color: currentColor;
    }
    [data-phase='sending'] .spinner {
      animation:
        litter-robot-spin 0.8s linear infinite,
        litter-robot-appear 0.001s step-end 0.25s backwards;
    }
  }
  ${spinKeyframes}
  @keyframes litter-robot-appear {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-contrast: more) {
    .action {
      --litter-robot-stroke: 1px;
      --litter-robot-surface-edge: currentColor;
    }
  }
  @media (forced-colors: active) {
    .action {
      border: 1px solid ButtonText;
    }
    .action[aria-disabled='true'] {
      border-color: GrayText;
      color: GrayText;
    }
    .spinner {
      border-color: GrayText;
      border-top-color: Highlight;
    }
  }
`;
