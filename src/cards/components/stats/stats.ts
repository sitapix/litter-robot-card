import type { StatSlot } from '@common/stat-slots';
import type { HomeAssistant } from '@hass/types';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import './stat';
import { statsStyles as styles } from './styles';

/** The robot's stats in the details: a list of labelled values. */
@customElement('litter-robot-stats')
export class LitterRobotStats extends LitElement {
  static override readonly styles = styles;

  @property({ attribute: false }) hass!: HomeAssistant;

  /** The stats to show, in order, as the card resolved them. */
  @property({ attribute: false })
  slots: StatSlot[] = [];

  override render(): TemplateResult | typeof nothing {
    if (!this.slots.length) return nothing;
    return html`
      <div class="stats">
        ${repeat(
          this.slots,
          (slot) => `${slot.key}:${slot.entity}`,
          (slot) =>
            html`<litter-robot-stat
              .hass=${this.hass}
              .stat=${slot}
            ></litter-robot-stat>`,
        )}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-stats': LitterRobotStats;
  }
}
