import { css } from 'lit';

export const statsStyles = css`
  :host {
    display: block;
    container-type: inline-size;
    box-sizing: border-box;
    padding-inline: var(--_lr-inset);
  }

  /**
   * Stats are a list of value rows (caption left, value right), in columns
   * once the card is wide enough that one row would stretch too far.
   */
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 0 var(--_lr-space-gutter);
    padding-block: var(--_lr-space-pair);
  }

  litter-robot-stat + litter-robot-stat {
    border-block-start: var(--_lr-divider);
  }

  /*
   * Once the stats flow into two columns (2 x 260 + the 32 gap), a
   * rule would sit over the first stat of the second column only.
   */
  @container (min-width: 552px) {
    litter-robot-stat + litter-robot-stat {
      border-block-start: 0;
    }
  }
`;
