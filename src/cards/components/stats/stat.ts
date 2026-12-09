import { HassElement } from '@cards/components/hass-element';
import { viewerLanguage } from '@common/frontend-hass';
import { plausibleLevel } from '@common/level-severity';
import { litterRobotPlainLabel } from '@common/litterrobot-status';
import { localize } from '@common/localize';
import type { StatSlot } from '@common/stat-slots';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { stateDisplay } from '@hass/render/state-display';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { statStyles as styles } from './stat-styles';

/**
 * One labelled stat: a caption beside the live value. A bare "2 hours ago"
 * says little, so every stat names what it measures. Tapping it opens the
 * entity's more-info dialog.
 */
@customElement('litter-robot-stat')
export class LitterRobotStat extends HassElement {
  static override readonly styles = styles;

  /** The stat to show. (`slot` is every element's own, for slotting.) */
  @property({ attribute: false })
  stat!: StatSlot;

  protected override get watched() {
    return [this.stat?.entity];
  }

  override render(): TemplateResult | typeof nothing {
    const slot = this.stat;
    const state = this.stateOf(slot?.entity);
    if (!slot || !state) return nothing;

    // the status reads the same here as at the top of the card
    const plain =
      slot.key === 'status' && !slot.content
        ? litterRobotPlainLabel(state.state, viewerLanguage(this.hass))
        : undefined;

    return html`
      <button
        type="button"
        class="stat"
        title=${moreInfoTooltip(this.hass, slot.entity)}
        @click=${() => moreInfo(this, slot.entity)}
      >
        <span class="stat-label">${localize(`stats.${slot.key}`)}</span>
        <span class="stat-value"
          >${plain ?? stateDisplay(this.hass, plausibleLevel(state), slot.content)}</span
        >
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-stat': LitterRobotStat;
  }
}
