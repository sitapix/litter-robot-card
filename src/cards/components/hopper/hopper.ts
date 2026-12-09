import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import { hopperStatusPresentation } from '@common/hopper-status';
import { needsAttention } from '@common/litterrobot-status';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { chipHostStyles, chipStyles } from '../chip-styles';
import { hopperStyles } from './styles';

/**
 * Header line for a LitterHopper that needs the owner: a refill, a jam, a
 * fault. A hopper that is ready, off or removed says nothing, unless `always`
 * asks for its state at all times; then it is a quiet line beside the
 * robot's own status.
 */
@customElement('litter-robot-hopper')
export class LitterRobotHopper extends HassElement {
  static override readonly styles = [chipStyles, chipHostStyles, hopperStyles];

  /** Hopper status sensor entity id (`translation_key` hopper_status). */
  @property({ attribute: false }) statusEntity?: string | null;

  /** Hopper connected binary sensor entity id (`translation_key` hopper_connected). */
  @property({ attribute: false }) connectedEntity?: string | null;

  /** Show the hopper's state whatever it is, not only when it needs attention. */
  @property({ attribute: false }) always = false;

  protected override get watched() {
    return [this.statusEntity, this.connectedEntity];
  }

  override render(): TemplateResult | typeof nothing {
    const entity = this.statusEntity ?? this.connectedEntity;
    const status = this.stateOf(this.statusEntity);
    const connected = this.stateOf(this.connectedEntity);
    if (!entity || (!status && !connected)) return nothing;
    const { label, severity } = hopperStatusPresentation(
      status?.state,
      connected?.state,
    );
    const attention = needsAttention(severity);
    if (!attention && !this.always) return nothing;
    // the same two signs the rest of the card uses: a triangle to act on, an
    // octagon for something broken
    const fault = severity === 'error';

    return html`
      <button
        type="button"
        class="chip ${attention ? 'attention' : ''}"
        title=${moreInfoTooltip(this.hass, entity)}
        @click=${() => moreInfo(this, entity)}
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
