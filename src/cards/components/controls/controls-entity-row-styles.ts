import {
  buttonReset,
  pressDim,
  pressStates,
  spinKeyframes,
  spinnerRing,
} from '@cards/components/button-styles';
import { css } from 'lit';
import { settingError, settingFieldStates, settingRow } from './group-styles';

export const controlsEntityRowStyles = css`
  :host {
    display: block;
    min-width: 0;
  }
  .row-host {
    display: flex;
    align-items: center;
    min-height: 48px;
  }
  .row-host > * {
    width: 100%;
    min-width: 0;
  }
  /*
   * A reading opens the entity's own dialog, where its history is. It is a
   * button stripped to a row: the reset comes first, so the row's own padding
   * and type below it still apply.
   */
  .reading {
    ${buttonReset}
    ${pressDim}
    width: 100%;
    text-align: start;
  }
  /*
   * One row for every kind of setting: its name leads, its control or value
   * trails. A name too long for its share wraps inside it.
   */
  .setting {
    ${settingRow}
    position: relative;
    box-sizing: border-box;
    padding: 8px 0;
    line-height: 1.3;
  }
  .name {
    flex: 1 1 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  /*
   * A value sits on its name's line whenever both fit there, and only drops
   * under the name when they do not: what decides is the text, not a width.
   */
  .wraps .name {
    flex-basis: auto;
  }
  .value {
    min-width: 0;
    /* the focus highlight's padding hangs outside the text's own edges */
    margin-inline: -6px;
    padding: 3px 6px;
    border-radius: 6px;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
    /* a value in another script than the page's keeps its own word order */
    unicode-bidi: plaintext;
  }
  ${pressStates(['.reading'], true)}
  .reading .value {
    color: var(--litter-robot-label-secondary);
  }
  .picker-row {
    padding-inline-end: 34px;
  }
  /* the up-and-down chevrons sit in a small grey disc, as a pop-up button's do */
  .indicator {
    position: absolute;
    inset-block-start: calc(50% - 11px);
    inset-inline-end: 0;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
    color: var(--primary-text-color);
  }
  /* while a choice is on its way to the robot, the disc turns */
  .spin {
    ${spinnerRing(11, 0.7)}
    border: 1.5px solid currentColor;
    border-inline-end-color: transparent;
  }
  ${spinKeyframes}
  .picker-row:has(select:disabled):not(:has(select[aria-busy='true']))
    .indicator {
    visibility: hidden;
  }
  input[role='switch'] {
    appearance: none;
    position: relative;
    flex: none;
    box-sizing: border-box;
    width: 51px;
    height: 31px;
    margin: 0;
    border-radius: 16px;
    background: color-mix(in srgb, var(--primary-text-color) 16%, transparent);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 0.2s ease-out;
  }
  input[role='switch']::before {
    content: '';
    position: absolute;
    inset-block-start: 2px;
    inset-inline-start: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: var(--litter-robot-knob);
    box-shadow: 0 2px 4px rgb(0 0 0 / 18%);
    transition:
      translate 0.2s var(--litter-robot-ease),
      width 0.2s var(--litter-robot-ease);
  }
  /* pressed, the knob stretches towards where it is about to go */
  input[role='switch']:enabled:active::before {
    width: 32px;
  }
  input[role='switch']:enabled:checked:active::before {
    translate: 15px 0;
  }
  input[role='switch']:dir(rtl):enabled:checked:active::before {
    translate: -15px 0;
  }
  input[role='switch']:checked {
    /* a switch that is on is green, as the system's are, whatever the tint */
    background: var(--litter-robot-green);
  }
  input[role='switch']:checked::before {
    translate: 20px 0;
  }
  input[role='switch']:dir(rtl):checked::before {
    translate: -20px 0;
  }
  input[type='time'] {
    flex: none;
    box-sizing: border-box;
    min-height: 34px;
    margin: 0;
    padding: 4px 10px;
    border: 0;
    border-radius: 8px;
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    color: inherit;
    font: inherit;
    font-size: max(16px, 1em);
    font-variant-numeric: tabular-nums;
  }
  ${settingFieldStates}
  /* an off switch is a faint track; with more contrast asked for it gets an edge */
  @media (prefers-contrast: more) {
    input[role='switch'] {
      outline: 1px solid var(--litter-robot-hairline);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    input[role='switch'],
    input[role='switch']::before {
      transition: none;
    }
    .spin {
      animation-duration: 2.4s;
    }
  }
  @media (forced-colors: active) {
    input[role='switch'] {
      appearance: auto;
      width: 1.25em;
      height: 1.25em;
    }
    input[role='switch']::before {
      display: none;
    }
    input[type='time'] {
      border: 1px solid ButtonText;
    }
  }
  select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    opacity: 0;
    cursor: pointer;
    font: inherit;
    font-size: max(16px, 1em);
  }
  select:disabled {
    cursor: default;
  }
  /*
   * Where the browser draws its own menu (desktop Safari and Firefox), the
   * menu is as wide as the select and opens over it. Stretched across the
   * row it would cover the setting's name on a wide card, so there the select
   * sits at the value's end and is only as wide as its longest option. A
   * touch browser shows its own picker, so the whole row stays the target.
   */
  @supports not ((appearance: base-select) and selector(::picker(select))) {
    @media (hover: hover) and (pointer: fine) {
      select {
        inset-inline-start: auto;
        width: auto;
        min-width: 7.5rem;
        max-width: 100%;
      }
    }
  }
  .picker-row:has(select:focus-visible) .value {
    background: var(--litter-robot-prominent);
    color: var(--litter-robot-on-prominent);
  }
  @supports (appearance: base-select) and selector(::picker(select)) {
    select,
    select::picker(select) {
      appearance: base-select;
    }
    select {
      opacity: 1;
      border: 0;
      padding: 0;
      outline: 0;
      color: transparent;
      background: transparent;
    }
    select::picker-icon {
      display: none;
    }
    select::picker(select) {
      position-area: block-end span-inline-start;
      justify-self: end;
      inset: auto;
      margin: 3px 0;
      position-try-fallbacks:
        flip-block,
        flip-inline,
        flip-block flip-inline;
      box-sizing: border-box;
      inline-size: max-content;
      min-inline-size: min(7.5rem, 100%);
      max-inline-size: min(20rem, calc(100vw - 16px));
      max-block-size: min(20rem, calc(100dvh - 16px));
      overflow: auto;
      overscroll-behavior: contain;
      padding: 4px;
      border: 0;
      border-radius: 15px;
      background: var(--litter-robot-fill);
      color: var(--primary-text-color);
      box-shadow: 0 5px 22px rgb(0 0 0 / 22%);
      font: inherit;
    }
    option {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 5px 10px;
      min-block-size: 44px;
      box-sizing: border-box;
      border-radius: 10px;
      color: inherit;
      background: transparent;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    option::checkmark {
      order: 1;
      margin-inline-start: auto;
      color: var(--litter-robot-tint);
    }
    option:disabled {
      color: var(--litter-robot-label-secondary);
    }
    option:enabled:is(:hover, :focus-visible, :active) {
      outline: none;
      background: var(--litter-robot-fill-pressed);
    }
    @media (forced-colors: active) {
      select::picker(select) {
        border: 1px solid CanvasText;
      }
      option:enabled:is(:hover, :focus-visible, :active) {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
    }
  }
  /*
   * The status region is always in the tree so a failure is announced, but it
   * takes room only while it has something to say. (:empty would not do: the
   * template's own line breaks count as content.)
   */
  .error {
    margin: 0;
    ${settingError}
  }
  .error[data-shown] {
    margin: 0 3px 8px;
  }
  @media (forced-colors: active) {
    .picker-row {
      outline: 1px solid ButtonText;
      outline-offset: -1px;
    }
    .picker-row:has(select:focus-visible) .value {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
  /* The open menu highlights the current option itself. */
  .picker-row:has(select:open) .value {
    background: transparent;
    color: inherit;
    outline: none;
  }
`;
