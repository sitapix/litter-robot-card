import { css } from 'lit';

export const hopperStyles = css`
  :host {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
  }
  /*
   * A hopper with nothing to report is a note under the robot's status, at
   * the size of the advice line, so the card's two lines of grey are not two
   * equal statuses. One that needs the owner keeps the status's size.
   */
  .chip:not(.attention) {
    font-size: 0.8125rem;
    line-height: 1.38;
  }
`;
