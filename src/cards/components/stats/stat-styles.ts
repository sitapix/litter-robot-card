import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';

export const statStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }

  .stat {
    ${buttonReset}
    ${pressDim}
    display: flex;
    align-items: center;
    justify-content: space-between;
    /* the value drops under its caption only when the two do not fit on a line */
    flex-wrap: wrap;
    gap: 0 var(--_lr-space-item);
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--_lr-target);
    padding-block: var(--_lr-space-part);
    border-radius: 6px;
    color: inherit;
    text-align: start;
  }

  ${pressStates(['.stat'])}

  .stat-label {
    font-size: var(--_lr-type-subhead);
    color: var(--primary-text-color);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .stat-value {
    font-size: var(--_lr-type-subhead);
    color: var(--_lr-label-secondary);
    font-variant-numeric: tabular-nums;
    /* a value longer than the row breaks into lines; it is never cut short */
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }
`;
