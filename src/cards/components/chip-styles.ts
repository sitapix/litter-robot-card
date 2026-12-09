import {
  buttonReset,
  hitPadding,
  pressDim,
  pressStates,
} from '@cards/components/button-styles';
import { css } from 'lit';

/**
 * Shared status item used by the header status, hopper and cleaning badges:
 * a state-colored icon followed by plain text, with no container of its own.
 * The icon carries the color; the text stays in the theme's text colors so
 * the line reads as a sentence rather than a row of buttons.
 */
export const chipStyles = css`
  .chip {
    ${buttonReset}
    ${pressDim}
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    /* the icon and its gap are sized in em, so they follow the text size */
    gap: 0.33em;
    max-width: 100%;
    min-width: 0;
    border-radius: 4px;
    color: var(--_lr-label-secondary);
    /* iOS Subheadline; mini sets it a step smaller */
    font-size: var(--_lr-status-size);
    line-height: 1.33;
    white-space: normal;
    text-align: start;
    /* a long status breaks into even lines, never one word on its own */
    text-wrap: balance;
  }

  .chip::before {
    ${hitPadding}
  }

  /* a touch leaves :hover stuck on the last thing tapped */
  @media (hover: hover) {
    .chip:hover {
      color: var(--primary-text-color);
    }
  }

  /* a state that needs the owner is the one line on the card set in full ink */
  .chip.attention {
    color: var(--primary-text-color);
    font-weight: 600;
  }

  ${pressStates(['.chip'])}

  .chip > :not(ha-icon) {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  /* the sign keeps its size and sits on the first line of a status that wraps */
  .chip-sign {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    flex: none;
    height: 1lh;
  }

  .chip-sign svg {
    width: 1.12em;
    height: 1.12em;
  }

  .chip ha-icon {
    flex-shrink: 0;
    --mdc-icon-size: 1.2em;
  }

  /* the sign carries the state's colour; the words beside it stay in ink */
  .chip [data-severity='none'] {
    color: var(--_lr-label-secondary);
  }

  .chip [data-severity='info'] {
    color: var(--_lr-tint);
  }

  .chip [data-severity='warning'] {
    color: var(--_lr-warning);
  }

  .chip [data-severity='error'] {
    color: var(--_lr-error);
  }
`;

/**
 * The host of an element that is one chip in the status line: it sizes to its
 * chip and shrinks with the line.
 */
export const chipHostStyles = css`
  :host {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-width: 0;
  }
`;
