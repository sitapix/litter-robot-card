import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';
import { settingError, settingFieldStates, settingRow } from './group-styles';

// Keep vendor selectors separate. An unknown pseudo-element invalidates
// a whole selector list, but both engines can share the declarations.
const track = css`
  block-size: var(--track-height);
  border-radius: 3px;
  background: var(--rail-fill);
`;

const thumb = css`
  inline-size: var(--knob-width);
  block-size: var(--knob-height);
  border-radius: 12px;
  background: var(--knob);
  box-shadow: var(--knob-shadow);
  transform: var(--knob-size);
  transition: var(--knob-change);
`;

export const nightLightStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }
  details[open] > summary .summary-value {
    display: none;
  }
  /* too narrow for the slider beside its name, it drops under the name */
  .setting {
    ${settingRow}
  }
  .setting > span:first-child {
    flex: 1 1 auto;
  }
  /* the slider and its reading stay together, on the name's line or under it */
  .level {
    flex: 1 1 9rem;
    display: flex;
    align-items: center;
    gap: var(--_lr-space-item);
    min-inline-size: 0;
  }
  /* The knob grows translucent while held so the fill stays visible. */
  input[type='range'] {
    --rail: color-mix(in srgb, var(--primary-text-color) 16%, transparent);
    --track-height: 6px;
    --knob-height: 24px;
    --knob-width: 36px;
    --filled: calc(
      var(--knob-width) / 2 + (100% - var(--knob-width)) * var(--share, 0)
    );
    --rail-direction: to right;
    --rail-fill: linear-gradient(
      var(--rail-direction),
      var(--_lr-tint) var(--filled),
      var(--rail) var(--filled)
    );
    --knob: var(--_lr-knob);
    --knob-shadow: 0 0.5px 4px rgb(0 0 0 / 12%), 0 3px 8px rgb(0 0 0 / 15%);
    --knob-size: none;
    --knob-change: none;
    appearance: none;
    flex: 1;
    min-inline-size: var(--_lr-target);
    block-size: 28px;
    margin: 0;
    background: transparent;
    cursor: pointer;
    touch-action: pan-y;
    -webkit-tap-highlight-color: transparent;
  }
  input[type='range']:enabled:active {
    --knob: color-mix(in srgb, var(--_lr-surface) 30%, transparent);
    --knob-shadow:
      inset 0 0 0 0.5px
        color-mix(in srgb, var(--primary-text-color) 22%, transparent),
      inset 0.5px 1px 0.5px -0.5px rgb(255 255 255 / 70%),
      0 1px 3px rgb(0 0 0 / 10%), 0 6px 16px rgb(0 0 0 / 16%);
  }
  @media (prefers-reduced-motion: no-preference) {
    input[type='range'] {
      --knob-change:
        background-color 0.18s ease-out, box-shadow 0.18s ease-out,
        transform 0.32s cubic-bezier(0.3, 1.4, 0.5, 1);
    }
    input[type='range']:enabled:active {
      --knob-size: scale(1.22, 1.3);
    }
  }
  input[type='range']:dir(rtl) {
    --rail-direction: to left;
  }
  input[type='range']::-webkit-slider-runnable-track {
    ${track}
  }
  input[type='range']::-moz-range-track {
    ${track}
  }
  input[type='range']::-webkit-slider-thumb {
    ${thumb}
    appearance: none;
    margin-block-start: calc((var(--track-height) - var(--knob-height)) / 2);
  }
  input[type='range']::-moz-range-thumb {
    ${thumb}
    border: 0;
  }
  @media (forced-colors: active) {
    input[type='range'] {
      appearance: auto;
    }
  }
  /* a round colour well whose edge lines up with the values above it */
  input[type='color'] {
    appearance: none;
    flex: none;
    box-sizing: border-box;
    inline-size: var(--_lr-target);
    block-size: var(--_lr-target);
    margin-inline-end: calc(var(--_lr-space-part) * -1);
    padding: var(--_lr-space-part);
    background: transparent;
    border: 0;
    cursor: pointer;
  }
  input[type='color']::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  input[type='color']::-webkit-color-swatch {
    border: var(--_lr-divider);
    border-radius: 50%;
  }
  input[type='color']::-moz-color-swatch {
    border: var(--_lr-divider);
    border-radius: 50%;
  }
  ${settingFieldStates}
  output {
    min-inline-size: 4ch;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  button.setting {
    ${buttonReset}
    ${pressDim}
    inline-size: 100%;
    border-radius: 4px;
    font-size: var(--_lr-type-callout);
    color: var(--_lr-tint);
    text-align: start;
  }
  ${pressStates(['button.setting'], true)}
  .error {
    ${settingError}
  }
`;
