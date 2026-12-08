import { css } from 'lit';

/**
 * The host stays out of layout until the badge renders, so an inactive
 * reminder leaves no gap in the chip row.
 */
export const cleaningStyles = css`
  :host {
    display: none;
  }

  :host([needs-cleaning]) {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
  }
`;
