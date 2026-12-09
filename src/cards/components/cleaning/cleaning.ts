import { HassElement } from '@cards/components/hass-element';
import { localize } from '@common/localize';
import { stateActive } from '@hass/common/entity/state_active';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { chipHostStyles, chipStyles } from '../chip-styles';

/** Badge icon for the "needs cleaning" reminder. */
const CLEANING_ICON = 'mdi:broom';

/**
 * Header badge shown when a user-configured entity (input_boolean / alert /
 * binary_sensor / switch) is active, signalling the unit needs cleaning.
 */
@customElement('litter-robot-cleaning')
export class LitterRobotCleaning extends HassElement {
  /**
   * The host stays out of layout until the badge renders, so an inactive
   * reminder leaves no gap in the chip row.
   */
  static override readonly styles = [
    chipStyles,
    chipHostStyles,
    css`
      :host(:not([needs-cleaning])) {
        display: none;
      }
    `,
  ];

  /** The entity whose active state means the unit needs cleaning. */
  @property({ attribute: false }) entity?: string;

  /** Reflected while the configured entity is active. */
  @property({ type: Boolean, reflect: true, attribute: 'needs-cleaning' })
  needsCleaning = false;

  protected override get watched() {
    return [this.entity];
  }

  protected override willUpdate(): void {
    const state = this.stateOf(this.entity);
    this.needsCleaning = state ? stateActive(state) : false;
  }

  override render(): TemplateResult | typeof nothing {
    const entity = this.entity;
    if (!entity || !this.needsCleaning) return nothing;

    return html`
      <button
        type="button"
        class="chip attention"
        title=${moreInfoTooltip(this.hass, entity)}
        @click=${() => moreInfo(this, entity)}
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
