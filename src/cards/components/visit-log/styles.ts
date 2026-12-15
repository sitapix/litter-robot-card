import {
  buttonReset,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { avatarRowSeparator } from '@cards/components/pet-states/avatar';
import { css } from 'lit';

export const visitLogStyles = css`
  :host {
    display: block;
  }

  h4 {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0 var(--_lr-space-part);
    margin: 0;
    padding: var(--_lr-space-group) var(--_lr-inset) var(--_lr-space-pair);
    font-size: var(--_lr-type-subhead);
    font-weight: var(--_lr-weight-semibold);
    line-height: var(--_lr-leading-text);
    color: var(--_lr-label-secondary);
  }

  h4 span {
    font-size: var(--_lr-type-footnote);
    font-weight: var(--_lr-weight-regular);
  }

  .log {
    margin: 0;
    padding: var(--_lr-space-pair) var(--_lr-inset) 0;
    list-style: none;
  }

  .log:last-child {
    padding-block-end: var(--_lr-space-item);
  }

  .visit {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--_lr-space-item);
    min-block-size: var(--_lr-target);
    font-size: var(--_lr-type-subhead);
  }

  .visit + .visit::before {
    ${avatarRowSeparator}
  }

  /* a robot event wears a grey disc where a pet wears its avatar */
  .event-sign {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    inline-size: 28px;
    block-size: 28px;
    border-radius: 50%;
    background: var(--_lr-fill);
    color: var(--_lr-label-secondary);
  }

  .visit-entry {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--_lr-space-hair) var(--_lr-space-part);
    flex: 1;
    min-inline-size: 0;
    padding-block: var(--_lr-space-part);
  }

  .visit-name {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .visit-time {
    unicode-bidi: plaintext;
    flex-shrink: 0;
    font-size: var(--_lr-type-footnote);
    color: var(--_lr-label-secondary);
    font-variant-numeric: tabular-nums;
  }

  .more {
    ${buttonReset}
    ${pressDim}
    display: block;
    min-block-size: var(--_lr-target);
    margin: 0 var(--_lr-inset) var(--_lr-space-pair);
    border-radius: 4px;
    color: var(--_lr-tint);
    font-size: var(--_lr-type-subhead);
    text-align: start;
  }

  ${pressStates(['.more'])}

  .note {
    margin: 0;
    padding: var(--_lr-space-part) var(--_lr-inset) var(--_lr-space-item);
    color: var(--_lr-label-secondary);
    font-size: var(--_lr-type-subhead);
  }
  .note .more {
    margin: 0;
  }
`;
