import {
  focusRing,
  pressDim,
  pressDimActive,
  summaryChevron,
  summaryReset,
} from '@cards/components/button-styles';
import { css } from 'lit';

/**
 * Declarations for one setting's row: its name leads, its control or value
 * trails, and whichever does not fit drops under the other.
 */
export const settingRow = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--_lr-space-item);
  min-block-size: 48px;
  font-size: var(--_lr-type-callout);
  color: var(--primary-text-color);
`;

/** How every field in a setting's row looks when it is off, and when it has focus. */
export const settingFieldStates = css`
  input:disabled {
    opacity: 0.45;
    cursor: default;
  }
  input:focus-visible {
    ${focusRing}
  }
`;

/** Declarations for the line that says a setting could not be saved. */
export const settingError = css`
  font-size: var(--_lr-type-footnote);
  color: var(--_lr-error);
`;

export const groupStyles = css`
  details > summary {
    display: flex;
    align-items: center;
    gap: var(--_lr-space-part);
    min-block-size: 48px;
    ${summaryReset}
    color: var(--primary-text-color);
    font-size: var(--_lr-type-callout);
    ${pressDim}
  }
  details > summary:active {
    ${pressDimActive}
  }
  summary > :first-child {
    flex: 1;
  }
  .summary-value,
  summary > svg {
    color: var(--_lr-label-secondary);
  }
  ${summaryChevron}
  summary:focus-visible {
    ${focusRing}
    outline-offset: -2px;
  }
  .group-body {
    /* nested settings are indented, the way a disclosure group sets them */
    padding-inline-start: var(--_lr-space-group);
    margin-block-end: var(--_lr-space-part);
  }
`;
