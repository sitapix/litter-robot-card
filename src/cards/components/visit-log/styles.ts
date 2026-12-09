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

  .log {
    margin: 0;
    padding: 4px var(--litter-robot-inset, 16px) 0;
    list-style: none;
  }

  .log:last-child {
    padding-bottom: 10px;
  }

  .visit {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    font-size: 0.9375rem;
  }

  .visit + .visit::before {
    ${avatarRowSeparator}
  }

  /* a robot event wears a grey disc where a pet wears its avatar */
  .event-sign {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--litter-robot-fill);
    color: var(--litter-robot-label-secondary);
  }

  .visit-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .visit-time {
    unicode-bidi: plaintext;
    flex-shrink: 0;
    color: var(--litter-robot-label-secondary);
    font-variant-numeric: tabular-nums;
  }

  /* a text button in the tint, the way an iOS list offers the rest */
  .more {
    ${buttonReset}
    ${pressDim}
    display: block;
    min-height: 44px;
    margin: 0 var(--litter-robot-inset, 16px) 4px;
    border-radius: 4px;
    color: var(--litter-robot-tint);
    font-size: 0.9375rem;
    text-align: start;
  }

  ${pressStates(['.more'])}

  .note {
    margin: 0;
    padding: 10px var(--litter-robot-inset, 16px) 14px;
    color: var(--litter-robot-label-secondary);
    font-size: 0.9375rem;
  }
`;
