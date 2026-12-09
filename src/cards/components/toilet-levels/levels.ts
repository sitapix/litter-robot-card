import { hasFeature } from '@/config/feature';
import { WIDE } from '@cards/components/breakpoints';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import { css, html, LitElement, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';

/** The litter and waste gauges, side by side (via litter-robot-gauge). */
@customElement('litter-robot-robot-levels')
export class LitterRobotRobotLevels extends LitElement {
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
      padding: var(--litter-robot-levels-padding, 0);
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
    :host(:is([stacked], [inline])) .levels {
      flex-direction: column;
      flex-wrap: nowrap;
    }
    :host(:is([stacked], [inline])) litter-robot-gauge {
      flex: none;
      min-width: 0;
      /* the width decides here, so a reading holds no room in reserve */
      --litter-robot-reading-reserve: 0px;
    }
    /* the mini card's shorter style: the number alone, sharing a line */
    :host([inline]) {
      --litter-robot-inline-qualifier: none;
    }
    @container (min-width: 22.5rem) {
      :host([inline]) .levels {
        flex-direction: row;
      }
      :host([inline]) litter-robot-gauge {
        flex: 1 1 0;
      }
    }
    /* on a wide card the stacked style has room for both side by side */
    @container (min-width: ${WIDE}) {
      :host([stacked]) .levels {
        flex-direction: row;
        column-gap: 24px;
      }
      :host([stacked]) litter-robot-gauge {
        flex: 1 1 0;
      }
    }
  `;

  @property({ attribute: false })
  hass?: HomeAssistant;
  @property({ attribute: false })
  config?: Config;
  @property({ attribute: false })
  litter_level: string | null = null;
  @property({ attribute: false })
  waste_drawer: string | null = null;
  /** The litter state sensor, where the integration publishes one. */
  @property({ attribute: false })
  litter_state: string | null = null;

  /** Set while the card's status line already says the drawer is full. */
  @property({ attribute: false })
  wasteCueSaid = false;

  /** The two levels sharing a line where the card is wide enough, numbers alone. */
  @property({ type: Boolean, reflect: true })
  inline = false;

  /** One level above the other, which sets each reading in its label's line. */
  @property({ type: Boolean, reflect: true })
  stacked = false;

  override render() {
    const gauge = (kind: 'litter' | 'waste', entity: string | null) =>
      keyed(
        `${entity}|${kind === 'litter' ? this.litter_state : ''}`,
        html`<litter-robot-gauge
          kind=${kind}
          ?inline=${this.stacked || this.inline}
          .hass=${this.hass}
          .config=${this.config}
          .entity=${entity}
          .stateEntity=${kind === 'litter' ? this.litter_state : null}
          .cueSaid=${kind === 'waste' && this.wasteCueSaid}
        ></litter-robot-gauge>`,
      );

    // a Litter-Robot 3 has no litter sensor: its one gauge takes the row,
    // rather than keeping to its own half beside an empty one
    const gauges = [
      this.litter_level ? gauge('litter', this.litter_level) : nothing,
      this.waste_drawer ? gauge('waste', this.waste_drawer) : nothing,
    ].filter((entry) => entry !== nothing);
    if (!gauges.length) return nothing;
    const tanks = hasFeature(this.config, 'tank_gauges');

    return html`<div
      class="levels ${tanks ? 'tanks' : ''} ${
        gauges.length === 1 ? 'single' : ''
      }"
    >
      ${gauges}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-robot-levels': LitterRobotRobotLevels;
  }
}
