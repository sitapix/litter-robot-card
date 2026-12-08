import { hasFeature } from '@/config/feature';
import type { Config } from '@/types/config';
import { controlSymbol } from '@cards/components/control-symbol';
import { hopperStatusPresentation } from '@common/hopper-status';
import { needsAttention } from '@common/litterrobot-status';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { computeTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement } from 'lit/decorators.js';
import { chipStyles } from '../chip-styles';
import { hopperStyles } from './styles';

/**
 * Header line for a LitterHopper that needs the owner: a refill, a jam, a
 * fault. A hopper that is ready, off or removed says nothing, unless the
 * `hopper_status` feature asks for its state at all times; then it is a
 * quiet line beside the robot's own status.
 */
@customElement('litter-robot-hopper')
export class LitterRobotHopper extends SubscribeEntityStateMixin(
  HassConfigMixin<typeof LitElement, Config>(LitElement),
) {
  static override readonly styles = [chipStyles, hopperStyles];

  /** Hopper status sensor entity id (`translation_key` hopper_status). */
  statusEntity?: string;

  /** Hopper connected binary sensor entity id (`translation_key` hopper_connected). */
  connectedEntity?: string;

  override connectedCallback(): void {
    this.entities = [this.statusEntity, this.connectedEntity].filter(
      (id): id is string => !!id,
    );
    super.connectedCallback();
  }

  private _openMoreInfo(): void {
    moreInfo(this, this.statusEntity ?? this.connectedEntity ?? undefined);
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || (!this.statusEntity && !this.connectedEntity)) {
      return nothing;
    }

    const status = this.statusEntity
      ? this.states[this.statusEntity]
      : undefined;
    const connected = this.connectedEntity
      ? this.states[this.connectedEntity]
      : undefined;
    if (!status && !connected) return nothing;
    const { label, severity } = hopperStatusPresentation(
      status?.state,
      connected?.state,
    );
    const attention = needsAttention(severity);
    const always = hasFeature(this.config, 'hopper_status');
    if (!attention && !always) return nothing;
    // the same two signs the rest of the card uses: a triangle to act on, an
    // octagon for something broken
    const fault = severity === 'error';
    const tooltipEntity = this.statusEntity ?? this.connectedEntity;

    const tooltip = computeTooltip(this.hass, {
      entity: tooltipEntity,
      tap_action: { action: 'more-info' },
      hold_action: { action: 'none' },
    });

    return html`
      <button
        type="button"
        class="chip ${attention ? 'attention' : ''}"
        title=${tooltip}
        @click=${this._openMoreInfo}
      >
        ${
          attention
            ? html`<span class="chip-sign" data-severity=${severity}
                >${controlSymbol(fault ? 'fault' : 'warning')}</span
              >`
            : nothing
        }
        <span>${label}</span>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-hopper': LitterRobotHopper;
  }
}
