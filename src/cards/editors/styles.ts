import {
  focusRing,
  pressRelease,
  pressReleaseActive,
} from '@cards/components/button-styles';
import { haIcon } from '@cards/components/control-symbol';
import { controlsEntityRowStyles } from '@cards/components/controls/controls-entity-row-styles';
import { groupStyles } from '@cards/components/controls/group-styles';
import { designTokens } from '@cards/components/design-tokens';
import { css } from 'lit';

export const editorStyles = [
  designTokens,
  controlsEntityRowStyles,
  groupStyles,
  css`
    .editor {
      color: var(--primary-text-color);
      line-height: var(--_lr-leading-text);
      overflow-wrap: anywhere;
    }
    [data-field],
    ha-form {
      display: block;
      min-inline-size: 0;
    }
    ha-form {
      padding-block: var(--_lr-space-part);
    }
    .setting {
      cursor: pointer;
    }
    .title,
    .layout {
      cursor: auto;
      row-gap: var(--_lr-space-part);
    }
    .title .name,
    .layout .name {
      /* Keep the fields aligned, wrapping both below their labels together. */
      flex-basis: 6rem;
    }
    .title input {
      font: inherit;
      color: inherit;
      box-sizing: border-box;
      min-block-size: var(--_lr-target);
      flex: 3 1 12rem;
      min-inline-size: 0;
      padding-inline: var(--_lr-space-item);
      background: var(--_lr-fill);
      border: 0;
      border-radius: 10px;
    }
    .title input::placeholder {
      color: var(--_lr-label-secondary);
      opacity: 1;
    }
    .segments {
      display: flex;
      flex: 3 1 12rem;
      min-inline-size: 0;
      gap: var(--_lr-space-hair);
      background: var(--_lr-fill);
      border-radius: 12px;
      padding: var(--_lr-space-hair);
      box-sizing: border-box;
    }
    .segments label {
      position: relative;
      display: grid;
      flex: 1;
      min-inline-size: 0;
    }
    .segments input {
      position: absolute;
      margin: 0;
      inset: 0;
      inline-size: 100%;
      block-size: 100%;
      cursor: pointer;
      opacity: 0;
    }
    .segments span {
      display: grid;
      place-items: center;
      text-align: center;
      min-block-size: var(--_lr-target);
      padding-inline: var(--_lr-space-pair);
      border-radius: 10px;
      font-size: var(--_lr-type-subhead);
      ${pressRelease}
    }
    .segments input:checked + span {
      background: var(--_lr-surface);
      box-shadow: 0 1px 3px rgb(0 0 0 / 15%);
      font-weight: var(--_lr-weight-semibold);
    }
    .editor[data-dark] .segments input:checked + span {
      background: color-mix(
        in srgb,
        var(--primary-text-color) 24%,
        var(--_lr-surface)
      );
    }
    .segments input:active + span {
      background: var(--_lr-fill-pressed);
      ${pressReleaseActive}
    }
    .segments input:focus-visible + span {
      ${focusRing}
    }
    p {
      white-space: pre-line;
      text-wrap: pretty;
      font-size: var(--_lr-type-footnote);
      color: var(--_lr-label-secondary);
      margin: 0 0 var(--_lr-space-part);
    }
    details {
      border-block-start: var(--_lr-divider);
    }
    [data-field] + details {
      margin-block-start: var(--_lr-space-part);
    }
    [data-section='details_settings'] {
      margin-block-start: var(--_lr-space-group);
    }
    details > summary {
      min-block-size: 48px;
      gap: var(--_lr-space-item);
      font-size: var(--_lr-type-body);
      padding-block: var(--_lr-space-part);
      box-sizing: border-box;
    }
    summary > ha-icon:first-child {
      ${haIcon}
      inline-size: 22px;
      block-size: 22px;
      flex: none;
      --ha-icon-size: 22px;
      color: var(--_lr-tint);
    }
    summary > svg {
      flex: none;
    }
    .caption {
      flex: 1;
      display: flex;
      flex-wrap: wrap;
      gap: var(--_lr-space-hair) var(--_lr-space-part);
      justify-content: space-between;
      align-items: baseline;
      min-inline-size: 0;
    }
    .summary-value {
      font-size: var(--_lr-type-subhead);
    }
    details[open] .caption > :first-child {
      font-weight: var(--_lr-weight-semibold);
    }
    .fields {
      padding-inline: var(--_lr-space-item);
      padding-block: var(--_lr-space-pair);
      margin-block-end: var(--_lr-space-item);
      background: var(--_lr-group);
      border-radius: 14px;
    }
    .fields [data-field] + [data-field] {
      border-block-start: var(--_lr-divider);
    }
    .picker-row .value {
      color: var(--_lr-label-secondary);
    }
    .picker-row select {
      inline-size: 100%;
      min-inline-size: 0;
    }
    @media (hover: hover) and (pointer: fine) {
      summary:hover .caption > :first-child {
        color: var(--_lr-tint);
      }
    }
    @media (prefers-contrast: more), (forced-colors: active) {
      .segments input:checked + span,
      .title input {
        border: 1px solid currentColor;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      summary,
      .segments span {
        transition: none;
      }
    }
  `,
];
