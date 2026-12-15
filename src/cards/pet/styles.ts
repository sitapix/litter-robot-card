import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
  }

  .card-title {
    padding: var(--_lr-space-group) var(--_lr-space-group) var(--_lr-space-pair);
  }

  litter-robot-pet-graph {
    display: block;
    padding-block-end: var(--_lr-space-part);
    border-block-start: var(--_lr-divider);
  }
`;
