import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';

export const footerItemStyles = css`
  :host {
    display: block;
    min-width: 0;
  }

  .footer-item-content {
    ${buttonReset}
    ${pressDim}
    display: flex;
    align-items: center;
    justify-content: space-between;
    /* the value drops under its caption only when the two do not fit on a line */
    flex-wrap: wrap;
    gap: 0 12px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    padding-block: 6px;
    border-radius: 6px;
    color: inherit;
    text-align: start;
  }

  ${pressStates(['.footer-item-content'])}

  .footer-item-label {
    font-size: 0.9375rem;
    color: var(--primary-text-color);
    white-space: nowrap;
  }

  .footer-item-state {
    font-size: 0.9375rem;
    color: var(--litter-robot-label-secondary);
    font-variant-numeric: tabular-nums;
    /* a value longer than the row breaks into lines; it is never cut short */
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;
