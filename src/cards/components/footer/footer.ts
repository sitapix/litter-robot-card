import type { Config } from '@/types/config';
import type { FooterSlot } from '@common/resolve-footer-items';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import './footer-item';
import { footerStyles as styles } from './styles';

@customElement('litter-robot-card-footer')
export class LitterRobotCardFooter extends HassConfigMixin<
  typeof LitElement,
  Config
>(LitElement) {
  static override readonly styles = styles;

  /** The items to show, in order, as the card resolved them. */
  @property({ attribute: false })
  slots: FooterSlot[] = [];

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    const items = this.slots;
    if (!items.length) {
      return nothing;
    }

    return html`
      <div class="footer">
        ${repeat(
          items,
          (item) => `${item.key}:${item.entity}`,
          (item) => html`
            <litter-robot-card-footer-item
              .hass=${this.hass}
              .config=${this.config}
              .item=${item}
            ></litter-robot-card-footer-item>
          `,
        )}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-card-footer': LitterRobotCardFooter;
  }
}
