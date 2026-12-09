import type { Config } from '@/types/config';
import { localize } from '@common/localize';
import { stateActive } from '@hass/common/entity/state_active';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { computeTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { chipStyles } from '../chip-styles';
import { cleaningStyles } from './styles';

/** Badge icon for the "needs cleaning" reminder. */
const CLEANING_ICON = 'mdi:broom';

/**
 * Header badge shown when a user-configured entity (input_boolean / alert /
 * binary_sensor / switch) is active, signalling the unit needs cleaning.
 */
@customElement('litter-robot-cleaning')
export class LitterRobotCleaning extends SubscribeEntityStateMixin(
  HassConfigMixin<typeof LitElement, Config>(LitElement),
) {
  /**
   * Returns the component's styles
   */
  static override readonly styles = [chipStyles, cleaningStyles];

  /**
   * Reflected while the configured entity is active; the host only takes
   * space in the status line while it is set.
   */
  @property({ type: Boolean, reflect: true, attribute: 'needs-cleaning' })
  needsCleaning = false;

  /**
   * updates the needs cleaning state
   * @param {PropertyValues<this>} _changedProperties - the changed properties
   */
  protected override willUpdate(
    _changedProperties: PropertyValues<this>,
  ): void {
    super.willUpdate(_changedProperties);
    this.needsCleaning = this.state ? stateActive(this.state) : false;
  }

  /**
   * opens the more info dialog
   */
  private _openMoreInfo(): void {
    if (typeof this.entity === 'string') {
      moreInfo(this, this.entity);
    }
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.state || !this.needsCleaning) {
      return nothing;
    }

    const tooltip = computeTooltip(this.hass, {
      entity: this.entity,
      tap_action: { action: 'more-info' },
      hold_action: { action: 'none' },
    });

    return html`
      <button
        type="button"
        class="chip attention"
        title=${tooltip}
        @click=${this._openMoreInfo}
      >
        <ha-icon icon=${CLEANING_ICON} data-severity="warning"></ha-icon>
        <span>${localize('cleaning.needed')}</span>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-cleaning': LitterRobotCleaning;
  }
}
