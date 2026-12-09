import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import { viewerLanguage } from '@common/frontend-hass';
import {
  litterRobotPlainLabel,
  litterRobotStatusPresentation,
  needsAttention,
} from '@common/litterrobot-status';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { stateDisplay } from '@hass/render/state-display';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { chipHostStyles, chipStyles } from '../chip-styles';

/** The robot's status, as a chip in the card's status line. */
@customElement('litter-robot-status')
export class LitterRobotStatus extends HassElement {
  static override readonly styles = [chipStyles, chipHostStyles];

  /** The status code sensor. */
  @property({ attribute: false }) entity?: string | null;

  protected override get watched() {
    return [this.entity];
  }

  override render(): TemplateResult | typeof nothing {
    const entityId = this.entity;
    const state = this.stateOf(entityId);
    if (!entityId || !state) return nothing;

    const { icon, severity, sign } = litterRobotStatusPresentation(state.state);
    // a status that needs the owner reads in full ink; a calm one stays quiet.
    // Ready is where the robot sits nearly all day, so it is plain grey words
    // with no sign: the card only raises its voice when something changes.
    const attention = needsAttention(severity) ? 'attention' : '';

    return html`
      <button
        type="button"
        class="chip ${attention}"
        title=${moreInfoTooltip(this.hass, entityId)}
        @click=${() => moreInfo(this, entityId)}
      >
        ${
          sign === 'none'
            ? nothing
            : html`<span
                class="chip-sign"
                aria-hidden="true"
                data-severity=${severity}
              >
                ${sign ? controlSymbol(sign) : html`<ha-icon icon=${icon}></ha-icon>`}
              </span>`
        }
        ${
          litterRobotPlainLabel(state.state, viewerLanguage(this.hass)) ??
          stateDisplay(this.hass, state)
        }
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-status': LitterRobotStatus;
  }
}
