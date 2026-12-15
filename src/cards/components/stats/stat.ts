import { HassElement } from '@cards/components/hass-element';
import {
  formatDate,
  parseTimestamp,
  viewerLanguage,
} from '@common/frontend-hass';
import { formatLevelPercent } from '@common/level-reading';
import { litterRobotPlainLabel } from '@common/litterrobot-status';
import { localize } from '@common/localize';
import type { StatSlot } from '@common/stat-slots';
import { isUnavailableState, UNKNOWN } from '@hass/data/entity/entity';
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

    let reading = state;
    let plain = formatLevelPercent(state, viewerLanguage(this.hass));
    if (slot.key === 'next_filter_replacement') {
      const date = parseTimestamp(state.state);
      if (Number.isFinite(date)) plain = formatDate(this.hass, date);
      else if (!isUnavailableState(state.state))
        reading = { ...state, state: UNKNOWN };
    } else if (slot.key === 'status' && !slot.content) {
      plain = litterRobotPlainLabel(state.state, viewerLanguage(this.hass));
    }

    return html`
      <button
        type="button"
        class="stat"
        title=${moreInfoTooltip(this.hass, slot.entity)}
        @click=${() => moreInfo(this, slot.entity)}
      >
        <span class="stat-label">${localize(`stats.${slot.key}`)}</span>
        <span class="stat-value"
          >${plain ?? stateDisplay(this.hass, reading, slot.content)}</span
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
