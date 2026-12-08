import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';
import { settingError, settingFieldStates, settingRow } from './group-styles';

export const nightLightStyles = css`
  :host {
    display: block;
    min-width: 0;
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
    gap: 12px;
    min-width: 0;
  }
  /*
       * One slider in every browser, drawn the way the system draws its own:
       * a rail filled to the knob in the tint, under a white capsule. While
       * it is held the capsule swells and turns to glass, so the rail and its
       * fill show through, and it settles back to white on release.
       */
  input[type='range'] {
    --rail: color-mix(in srgb, var(--primary-text-color) 16%, transparent);
    --filled: calc(18px + (100% - 36px) * var(--share, 0));
    --rail-fill: linear-gradient(
      to right,
      var(--litter-robot-tint) var(--filled),
      var(--rail) var(--filled)
    );
    --knob: var(--litter-robot-knob);
    --knob-shadow: 0 0.5px 4px rgb(0 0 0 / 12%), 0 3px 8px rgb(0 0 0 / 15%);
    --knob-size: none;
    --knob-change:
      background-color 0.18s ease-out, box-shadow 0.18s ease-out,
      transform 0.32s cubic-bezier(0.3, 1.4, 0.5, 1);
    appearance: none;
    flex: 1;
    min-width: 44px;
    height: 28px;
    margin: 0;
    background: transparent;
    cursor: pointer;
    touch-action: pan-y;
    -webkit-tap-highlight-color: transparent;
  }
  input[type='range']:enabled:active {
    --knob: color-mix(in srgb, var(--litter-robot-surface) 30%, transparent);
    --knob-shadow:
      inset 0 0 0 0.5px
        color-mix(in srgb, var(--primary-text-color) 22%, transparent),
      inset 0.5px 1px 0.5px -0.5px rgb(255 255 255 / 70%),
      0 1px 3px rgb(0 0 0 / 10%), 0 6px 16px rgb(0 0 0 / 16%);
  }
  @media (prefers-reduced-motion: no-preference) {
    input[type='range']:enabled:active {
      --knob-size: scale(1.22, 1.3);
    }
  }
  input[type='range']:dir(rtl) {
    --rail-fill: linear-gradient(
      to left,
      var(--litter-robot-tint) var(--filled),
      var(--rail) var(--filled)
    );
  }
  input[type='range']::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 3px;
    background: var(--rail-fill);
  }
  input[type='range']::-moz-range-track {
    height: 6px;
    border-radius: 3px;
    background: var(--rail-fill);
  }
  input[type='range']::-webkit-slider-thumb {
    appearance: none;
    width: 36px;
    height: 24px;
    margin-top: -9px;
    border-radius: 12px;
    background: var(--knob);
    box-shadow: var(--knob-shadow);
    transform: var(--knob-size);
    transition: var(--knob-change);
  }
  input[type='range']::-moz-range-thumb {
    width: 36px;
    height: 24px;
    border: 0;
    border-radius: 12px;
    background: var(--knob);
    box-shadow: var(--knob-shadow);
    transform: var(--knob-size);
    transition: var(--knob-change);
  }
  @media (prefers-reduced-motion: reduce) {
    input[type='range'] {
      --knob-change: none;
    }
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
    width: 44px;
    height: 44px;
    margin-inline-end: -8px;
    padding: 8px;
    background: transparent;
    border: 0;
    cursor: pointer;
  }
  input[type='color']::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  input[type='color']::-webkit-color-swatch {
    border: 0.5px solid var(--litter-robot-hairline);
    border-radius: 50%;
  }
  input[type='color']::-moz-color-swatch {
    border: 0.5px solid var(--litter-robot-hairline);
    border-radius: 50%;
  }
  ${settingFieldStates}
  output {
    min-width: 4ch;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  button.setting {
    ${buttonReset}
    ${pressDim}
    width: 100%;
    border-radius: 4px;
    font-size: 1rem;
    color: var(--litter-robot-tint);
    text-align: start;
  }
  ${pressStates(['button.setting'], true)}
  .error {
    ${settingError}
  }
`;
