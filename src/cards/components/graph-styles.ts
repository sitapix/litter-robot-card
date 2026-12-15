import {
  buttonReset,
  disclosureChevron,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';

/** Trends and Home Assistant graphs use the same disclosure row. */
export const graphStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
    color: var(--primary-text-color);
    font-size: var(--_lr-type-subhead);
    padding-block-start: var(--_lr-space-hair);
  }
  .heading {
    ${buttonReset}
    display: flex;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: var(--_lr-target);
    align-items: center;
    justify-content: space-between;
    gap: var(--_lr-space-part);
    text-align: start;
    font-weight: var(--_lr-weight-semibold);
    color: var(--_lr-graph-heading-color, inherit);
    ${pressDim}
  }
  .heading svg {
    color: var(--_lr-label-secondary);
    flex: none;
  }
  ${disclosureChevron('.heading svg', ".heading[aria-expanded='true'] svg")}
  ${pressStates(['.heading'], true)}
`;

/** Home Assistant's graphs supply their own inset below the heading. */
export const nativeGraphStyles = css`
  .heading {
    padding-inline: var(--_lr-inset);
  }
  hui-history-graph-card,
  hui-statistics-graph-card {
    --ha-card-background: transparent;
    --ha-card-box-shadow: none;
    --ha-card-border-width: 0;
    --ha-card-border-radius: 0;
  }
`;
