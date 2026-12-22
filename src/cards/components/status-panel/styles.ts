import {
  buttonReset,
  focusRing,
  pressRelease,
  pressReleaseActive,
  spinKeyframes,
  spinnerRing,
} from '@cards/components/button-styles';
import { continuousCornerFallback } from '@cards/components/continuous-corners';
import { haIcon } from '@cards/components/control-symbol';
import { css } from 'lit';

export const statusPanelStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }
  /*
   * The buttons share the row in equal parts for as long as each has room
   * for its longest caption on one line, and go one above the other once
   * either does not: the captions decide, at whatever size they are set.
   */
  .panel {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--_lr-space-part);
  }
  /* the buttons fill the row between them, so it ends where the gauges do */
  .panel > litter-robot-status-panel-item {
    flex: 1 1 0;
    min-inline-size: fit-content;
  }
`;

export const statusPanelItemStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
  }
  .action {
    ${buttonReset}
    box-sizing: border-box;
    position: relative;
    display: flex;
    align-items: center;
    inline-size: 100%;
    min-block-size: var(--_lr-target);
    padding: var(--_lr-space-hair) var(--_lr-space-group);
    --action-icon-size: 1.125rem;
    --action-base-gap: var(--_lr-space-part);
    --action-gap: var(--action-base-gap);
    --_lr-curve: 22px;
    --_lr-surface: var(--_lr-fill);
    --_lr-stroke: 0px;
    --_lr-surface-edge: transparent;
    border: var(--_lr-stroke) solid var(--_lr-surface-edge);
    border-radius: 13px;
    background: var(--_lr-surface);
    color: var(--primary-text-color);
    font-size: var(--_lr-type-subhead);
    font-weight: var(--_lr-weight-regular);
    line-height: var(--_lr-leading-text);
    text-align: center;
    /* a caption too long for its button wraps, and the button grows to hold it */
    overflow-wrap: anywhere;
    user-select: none;
    /* a hold opens more-info; the system callout must not open over it */
    -webkit-touch-callout: none;
    ${pressRelease}
  }
  :host([item-type='reset_waste_drawer']) .action {
    /* The play symbol leaves 10 of its 56 viewBox units clear on each side.
       The drawer fills its box, so reserve that space beside its label. */
    --action-gap: calc(var(--action-base-gap) + var(--action-icon-size) * 10 / 56);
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
    min-inline-size: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding-inline-start: calc(var(--action-icon-size) + var(--action-gap));
    font-weight: var(--_lr-weight-semibold);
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
    /* a symbol is part of its label, and takes its colour */
    color: inherit;
  }
  .action-symbol ha-icon {
    ${haIcon}
    --ha-icon-size: var(--action-icon-size);
  }
  .action-symbol > * {
    grid-area: 1 / 1;
  }
  .action-symbol :is(svg, ha-icon) {
    inline-size: var(--action-icon-size);
    block-size: var(--action-icon-size);
  }
  .action-label {
    min-inline-size: 0;
  }
  /*
   * The likeliest action is the one filled button: the accent is its
   * background, never the colour of a label or a symbol, so colour on the
   * row means one thing. The card's own default is the quieter tinted style,
   * which sets these two properties.
   */
  .action[data-primary] {
    --_lr-surface: var(--_lr-primary-fill, var(--_lr-prominent));
    color: var(--_lr-primary-label, var(--_lr-on-prominent));
    font-weight: var(--_lr-weight-semibold);
  }
  /* waiting for the tap that confirms it */
  .action[data-phase='confirm'] {
    --_lr-surface: var(--_lr-fill);
    color: var(--_lr-warning);
    font-weight: var(--_lr-weight-semibold);
  }
  .action[aria-disabled='true'] {
    color: var(--_lr-label-secondary);
    --_lr-surface: var(--_lr-disabled-fill);
    cursor: default;
  }
  .action:focus-visible {
    ${focusRing}
  }
  .action[aria-disabled='false']:active {
    filter: var(--_lr-press-filter);
    ${pressReleaseActive}
  }
  .spinner {
    display: none;
  }
  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: clip;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .request-error {
    display: block;
    contain: inline-size;
    margin: var(--_lr-space-pair) var(--_lr-space-hair) 0;
    color: var(--_lr-error);
    font-size: var(--_lr-type-footnote);
    line-height: var(--_lr-leading-text);
  }
  ${continuousCornerFallback(css`.action`)}
  @supports (corner-shape: squircle) {
    .action {
      border-radius: 22px;
      corner-shape: squircle;
    }
  }
  /*
   * Up to the width where two buttons at their full measure share the line.
   * Stopping short of it leaves a band of widths where they stack, between
   * narrower cards and wider ones that both set them side by side.
   */
  @container (max-width: 26em) {
    .action {
      padding-inline: var(--_lr-space-part);
      --action-base-gap: var(--_lr-space-pair);
      --action-icon-size: 1rem;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .busy .control-symbol {
      visibility: hidden;
    }
    .spinner {
      display: block;
      ${spinnerRing(16)}
      animation: litter-robot-spin 0.8s linear infinite;
      border: 2px solid color-mix(in srgb, currentColor 24%, transparent);
      border-block-start-color: currentColor;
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
      --_lr-stroke: 1px;
      --_lr-surface-edge: currentColor;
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
      border-block-start-color: Highlight;
    }
  }
`;
