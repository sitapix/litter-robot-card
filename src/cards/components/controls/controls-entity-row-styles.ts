import {
  buttonReset,
  focusRing,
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
    min-inline-size: 0;
  }
  .row-host {
    display: flex;
    align-items: center;
    min-block-size: 48px;
  }
  .row-host > * {
    inline-size: 100%;
    min-inline-size: 0;
  }
  /*
   * A reading opens the entity's own dialog, where its history is. It is a
   * button stripped to a row: the reset comes first, so the row's own padding
   * and type below it still apply.
   */
  .reading {
    ${buttonReset}
    ${pressDim}
    inline-size: 100%;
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
    padding: var(--_lr-space-part) 0;
    line-height: var(--_lr-leading-text);
  }
  .name {
    flex: 1 1 min-content;
    min-inline-size: 0;
    overflow-wrap: break-word;
  }
  /*
   * A value sits on its name's line whenever both fit there, and drops under
   * the name when they do not. The text decides, at any width.
   */
  .wraps .name {
    flex-basis: auto;
  }
  .value {
    min-inline-size: 0;
    /* the focus highlight's padding hangs outside the text's own edges */
    margin-inline: calc(var(--_lr-space-part) * -1);
    padding: var(--_lr-space-pair) var(--_lr-space-part);
    border-radius: 6px;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
    /* a value in another script than the page's keeps its own word order */
    unicode-bidi: plaintext;
  }
  ${pressStates(['.reading'], true)}
  .reading .value {
    color: var(--_lr-label-secondary);
  }
  .picker-row {
    /* metric: the room the picker's 34px chevron button takes at the row's end */
    padding-inline-end: 34px;
  }
  /* the up-and-down chevrons sit in a small grey disc, as a pop-up button's do */
  .indicator {
    position: absolute;
    inset-block: 0;
    margin-block: auto;
    inset-inline-end: 0;
    display: grid;
    place-items: center;
    inline-size: 22px;
    block-size: 22px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
    color: var(--primary-text-color);
  }
  /* while a choice is on its way to the robot, the disc turns */
  .spin {
    ${spinnerRing(11)}
    border: 1.5px solid currentColor;
    border-inline-end-color: transparent;
  }
  @media (prefers-reduced-motion: no-preference) {
    .spin {
      animation: litter-robot-spin 0.7s linear infinite;
    }
  }
  ${spinKeyframes}
  .picker-row:has(select:disabled:not([aria-busy='true'])) .indicator {
    visibility: hidden;
  }
  input[role='switch'] {
    --switch-width: 51px;
    --knob-inset: 2px;
    appearance: none;
    position: relative;
    flex: none;
    box-sizing: border-box;
    inline-size: var(--switch-width);
    block-size: 31px;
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
    inset-block: var(--knob-inset);
    inset-inline-start: var(--knob-inset);
    inline-size: 27px;
    border-radius: 50%;
    background: var(--_lr-knob);
    box-shadow: 0 2px 4px rgb(0 0 0 / 18%);
  }
  @media (prefers-reduced-motion: no-preference) {
    input[role='switch']::before {
      transition:
        translate 0.2s var(--_lr-ease),
        inline-size 0.2s var(--_lr-ease);
    }
  }
  /* pressed, the knob stretches towards where it is about to go */
  input[role='switch']:enabled:active::before {
    inline-size: 32px;
  }
  input[role='switch']:dir(rtl) {
    --switch-direction: -1;
  }
  input[role='switch']:checked {
    /* a switch that is on keeps its green fill whatever the accent */
    background: var(--_lr-green);
  }
  /* The percentage is the knob's own width, including while pressed. */
  input[role='switch']:checked::before {
    translate: calc(
      (var(--switch-width) - 2 * var(--knob-inset) - 100%) *
        var(--switch-direction, 1)
    ) 0;
  }
  input[type='time'] {
    flex: none;
    box-sizing: border-box;
    min-block-size: 34px;
    max-inline-size: 100%;
    margin: 0;
    padding: var(--_lr-space-pair) var(--_lr-space-item);
    border: 0;
    border-radius: 8px;
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    color: inherit;
    font: inherit;
    /* metric: fields below 16px can trigger automatic zoom on focus */
    font-size: max(16px, 1em);
    font-variant-numeric: tabular-nums;
  }
  ${settingFieldStates}
  /* an off switch is a faint track; with more contrast asked for it gets an edge */
  @media (prefers-contrast: more) {
    input[role='switch'] {
      outline: 1px solid var(--_lr-hairline);
    }
  }
  @media (forced-colors: active) {
    input[role='switch'] {
      appearance: auto;
      inline-size: 1.25em;
      block-size: 1.25em;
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
    inline-size: 100%;
    block-size: 100%;
    box-sizing: border-box;
    opacity: 0;
    cursor: pointer;
    font: inherit;
    /* metric: fields below 16px can trigger automatic zoom on focus */
    font-size: max(16px, 1em);
  }
  select:disabled {
    cursor: default;
  }
  /*
   * A native desktop menu can open over the full width of its select. Stretched across the
   * row it would cover the setting's name on a wide card, so there the select
   * sits at the value's end and is only as wide as its longest option. A
   * touch browser shows its own picker, so the whole row stays the target.
   */
  @supports not ((appearance: base-select) and selector(::picker(select))) {
    @media (hover: hover) and (pointer: fine) {
      select {
        inset-inline-start: auto;
        inline-size: auto;
        min-inline-size: 7.5rem;
        max-inline-size: 100%;
      }
    }
  }
  .picker-row:has(select:focus-visible) .value {
    background: var(--_lr-prominent);
    color: var(--_lr-on-prominent);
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
      outline: 2px solid transparent;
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
      margin: var(--_lr-space-pair) 0;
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
      padding: var(--_lr-space-pair);
      border: 0;
      border-radius: 15px;
      background: var(--_lr-fill);
      color: var(--primary-text-color);
      box-shadow: 0 5px 22px rgb(0 0 0 / 22%);
      font: inherit;
    }
    option {
      display: flex;
      align-items: center;
      gap: var(--_lr-space-item);
      padding: var(--_lr-space-pair) var(--_lr-space-item);
      min-block-size: var(--_lr-target);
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
      color: var(--_lr-tint);
    }
    option:disabled {
      color: var(--_lr-label-secondary);
    }
    option:enabled:is(:focus-visible, :active) {
      background: var(--_lr-fill-pressed);
    }
    option:enabled:focus-visible {
      ${focusRing}
      outline-offset: -2px;
    }
    @media (hover: hover) and (pointer: fine) {
      option:enabled:hover {
        background: var(--_lr-fill-pressed);
      }
    }
    @media (forced-colors: active) {
      select::picker(select) {
        border: 1px solid CanvasText;
      }
      option:enabled:is(:focus-visible, :active) {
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
    margin: 0 var(--_lr-space-pair) var(--_lr-space-part);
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
    outline-color: transparent;
  }
`;
