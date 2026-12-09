import { WIDE } from '@cards/components/breakpoints';
import { HassElement } from '@cards/components/hass-element';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './gauge';

/**
 * How the levels set their readings.
 * - `large` — each reading large above its rail
 * - `stacked` — each in its label's line, one level above the other
 * - `inline` — the number alone in its label's line, the two levels sharing
 *   a line where the card has room (the mini card's shorter style)
 */
export type LevelsLayout = 'large' | 'stacked' | 'inline';

/** The litter and waste gauges, side by side (via litter-robot-gauge). */
@customElement('litter-robot-levels')
export class LitterRobotLevels extends HassElement {
  static override readonly styles = css`
    /*
     * The gauges share a line in equal parts for as long as each has room
     * for everything it says, and go one above the other once either does
     * not. Their own content decides that, at whatever size the text is set
     * and whatever the reading is; no width is written down.
     */
    .levels {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 16px;
      padding: var(--_lr-levels-padding, 0);
      box-sizing: border-box;
    }
    litter-robot-gauge {
      flex: 1 1 0;
      min-width: fit-content;
      max-width: 100%;
    }
    /*
     * With each reading in its label's line the card's width decides, so a
     * warning sign or a longer number never moves a level: one above the
     * other, until there is room for both at their longest.
     */
    :host(:is([layout='stacked'], [layout='inline'])) .levels {
      flex-direction: column;
      flex-wrap: nowrap;
    }
    :host(:is([layout='stacked'], [layout='inline'])) litter-robot-gauge {
      flex: none;
      min-width: 0;
      /* the width decides here, so a reading holds no room in reserve */
      --_lr-reading-reserve: 0px;
    }
    /* the mini card's shorter style: the number alone, sharing a line */
    :host([layout='inline']) {
      --_lr-inline-qualifier: none;
    }
    @container (min-width: 22.5rem) {
      :host([layout='inline']) .levels {
        flex-direction: row;
      }
      :host([layout='inline']) litter-robot-gauge {
        flex: 1 1 0;
      }
    }
    /* on a wide card the stacked style has room for both side by side */
    @container (min-width: ${WIDE}) {
      :host([layout='stacked']) .levels {
        flex-direction: row;
        column-gap: 24px;
      }
      :host([layout='stacked']) litter-robot-gauge {
        flex: 1 1 0;
      }
    }
  `;

  @property({ attribute: false })
  litterEntity?: string | null;

  @property({ attribute: false })
  wasteEntity?: string | null;

  /** The litter state sensor, where the integration publishes one. */
  @property({ attribute: false })
  litterStateEntity?: string | null;

  /** Set while the card's status line already says the drawer is full. */
  @property({ attribute: false })
  wasteCueSaid = false;

  /** Draw the levels as a globe and a bin rather than bars. */
  @property({ attribute: false })
  tanks = false;

  @property({ reflect: true })
  layout: LevelsLayout = 'large';

  protected override get watched() {
    return [this.litterEntity, this.wasteEntity, this.litterStateEntity];
  }

  override render() {
    const gauge = (kind: 'litter' | 'waste', entity: string) =>
      html`<litter-robot-gauge
        kind=${kind}
        ?inline=${this.layout !== 'large'}
        .tanks=${this.tanks}
        .hass=${this.hass}
        .entity=${entity}
        .stateEntity=${kind === 'litter' ? this.litterStateEntity : null}
        .cueSaid=${kind === 'waste' && this.wasteCueSaid}
      ></litter-robot-gauge>`;

    // a Litter-Robot 3 has no litter sensor: its one gauge takes the row,
    // rather than keeping to its own half beside an empty one
    const gauges = [
      this.litterEntity ? gauge('litter', this.litterEntity) : nothing,
      this.wasteEntity ? gauge('waste', this.wasteEntity) : nothing,
    ].filter((entry) => entry !== nothing);
    if (!gauges.length) return nothing;

    return html`<div class="levels">${gauges}</div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-levels': LitterRobotLevels;
  }
}
