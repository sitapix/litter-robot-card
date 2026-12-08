import { controlSymbol } from '@cards/components/control-symbol';
import { viewerLanguage } from '@common/frontend-hass';
import {
  litterRobotPlainLabel,
  litterRobotStatusPresentation,
  needsAttention,
} from '@common/litterrobot-status';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { computeTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { stateDisplay } from '@hass/render/state-display';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement } from 'lit/decorators.js';
import { chipStyles } from '../chip-styles';
import { statusStyles } from './styles';

@customElement('litter-robot-litter-status')
export class LitterRobotLitterStatus extends SubscribeEntityStateMixin(
  HassConfigMixin(LitElement),
) {
  static override readonly styles = [chipStyles, statusStyles];

  private _onIconClick(): void {
    const entityId = this.entity;
    if (typeof entityId === 'string') {
      moreInfo(this, entityId);
    }
  }

  override render(): TemplateResult | typeof nothing {
    const entityId = this.entity;
    if (!this.state || typeof entityId !== 'string') {
      return nothing;
    }

    const { icon, severity, sign } = litterRobotStatusPresentation(
      this.state.state,
    );
    // a status that needs the owner reads in full ink; a calm one stays quiet.
    // Ready is where the robot sits nearly all day, so it is plain grey words
    // with no sign: the card only raises its voice when something changes.
    const attention = needsAttention(severity) ? 'attention' : '';
    const tooltip = computeTooltip(this.hass, {
      entity: entityId,
      tap_action: { action: 'more-info' },
      hold_action: { action: 'none' },
    });

    return html`
      <button
        type="button"
        class="chip ${attention}"
        title=${tooltip}
        @click=${this._onIconClick}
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
          litterRobotPlainLabel(this.state.state, viewerLanguage(this.hass)) ??
          stateDisplay(this.hass, this.state)
        }
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-litter-status': LitterRobotLitterStatus;
  }
}
