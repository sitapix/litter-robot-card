import { css } from 'lit';

export const footerStyles = css`
  :host {
    display: block;
    container-type: inline-size;
  }

  /**
   * Stats are a list of value rows (caption left, value right), in columns
   * once the card is wide enough that one row would stretch too far.
   */
  .footer {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 0 32px;
    padding: 4px var(--litter-robot-inset, 16px);
  }

  litter-robot-card-footer-item + litter-robot-card-footer-item {
    border-top: 0.5px solid var(--litter-robot-hairline);
  }

  /*
   * Once the stats flow into two columns (2 x 260 + the 32 gap + padding), a
   * rule would sit over the first stat of the second column only.
   */
  @container (min-width: 584px) {
    litter-robot-card-footer-item + litter-robot-card-footer-item {
      border-top: 0;
    }
  }
`;
