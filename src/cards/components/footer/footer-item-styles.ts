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
    gap: 12px;
    width: 100%;
    min-width: 0;
    min-height: 44px;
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
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
