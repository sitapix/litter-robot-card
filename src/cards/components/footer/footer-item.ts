import type { FooterItem } from '@/types/config';
import { viewerLanguage } from '@common/frontend-hass';
import { plausibleLevel } from '@common/level-severity';
import { litterRobotPlainLabel } from '@common/litterrobot-status';
import { localize, type TranslationKey } from '@common/localize';
import type { FooterSlot } from '@common/resolve-footer-items';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { computeTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { stateDisplay } from '@hass/render/state-display';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { footerItemStyles as styles } from './footer-item-styles';

/**
 * Caption for each footer stat. A bare "2 hours ago" says little, so every
 * stat names what it measures.
 */
const FOOTER_LABELS: Record<FooterItem, TranslationKey> = {
  last_seen: 'footer.last_seen',
  status_changed: 'footer.status_changed',
  pet_weight: 'footer.pet_weight',
  total_cycles: 'footer.total_cycles',
  scoops_saved: 'footer.scoops_saved',
  litter_level: 'footer.litter_level',
  waste_drawer: 'footer.waste_drawer',
  status: 'footer.status',
  hopper_status: 'footer.hopper_status',
  hopper_connected: 'footer.hopper_connected',
};

/**
 * One labelled stat in the card footer: a caption beside the live value.
 * Tapping it opens the entity's more-info dialog.
 */
@customElement('litter-robot-card-footer-item')
export class LitterRobotCardFooterItem extends SubscribeEntityStateMixin(
  HassConfigMixin(LitElement),
) {
  static override readonly styles = styles;

  @property({ attribute: false })
  item!: FooterSlot;

  /**
   * Subscribes to the slot's entity so the value stays live.
   */
  override connectedCallback(): void {
    if (this.item) {
      this.entity = this.item.entity;
    }
    super.connectedCallback();
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.item || !this.state) {
      return nothing;
    }

    const label = localize(FOOTER_LABELS[this.item.key]);
    // the status reads the same here as at the top of the card
    const plain =
      this.item.key === 'status' && !this.item.content
        ? litterRobotPlainLabel(this.state.state, viewerLanguage(this.hass))
        : undefined;

    return html`
      <button
        type="button"
        class="footer-item-content"
        title=${computeTooltip(this.hass, {
          entity: this.item.entity,
          tap_action: { action: 'more-info' },
          hold_action: { action: 'none' },
        })}
        @click=${this._openMoreInfo}
      >
        <span class="footer-item-label">${label}</span>
        <span class="footer-item-state"
          >${plain ?? stateDisplay(this.hass, plausibleLevel(this.state), this.item.content)}</span
        >
      </button>
    `;
  }

  private _openMoreInfo(): void {
    moreInfo(this, this.item.entity);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-card-footer-item': LitterRobotCardFooterItem;
  }
}
