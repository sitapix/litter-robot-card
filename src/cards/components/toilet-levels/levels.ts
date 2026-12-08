import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import { css, html, LitElement, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import type { GaugeLayout } from './gauge';

/** The litter and waste gauges, side by side (via litter-robot-gauge). */
@customElement('litter-robot-robot-levels')
export class LitterRobotRobotLevels extends LitElement {
  static override readonly styles = css`
    .levels {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      padding: var(--litter-robot-levels-padding, 0);
      box-sizing: border-box;
    }
    .levels.meter {
      padding: 0;
    }
    .levels.single {
      grid-template-columns: minmax(0, 1fr);
    }
    litter-robot-gauge {
      min-width: 0;
    }
    @container (max-width: 240px) {
      .levels {
        grid-template-columns: minmax(0, 1fr);
        gap: 5px;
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

  /** Full meters show the reading large; compact bars show it beside the label. */
  @property({ attribute: false })
  layout: GaugeLayout = 'bar';

  override render() {
    const gauge = (kind: 'litter' | 'waste', entity: string | null) =>
      keyed(
        `${entity}|${kind === 'litter' ? this.litter_state : ''}`,
        html`<litter-robot-gauge
          kind=${kind}
          .layout=${this.layout}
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

    return html`<div
      class="levels ${this.layout} ${gauges.length === 1 ? 'single' : ''}"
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
