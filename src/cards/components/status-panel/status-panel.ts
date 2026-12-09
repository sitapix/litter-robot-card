import { localize } from '@common/localize';
import type { HomeAssistant } from '@hass/types';
import { html, LitElement, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import './status-panel-item';
import { statusPanelStyles as styles } from './styles';

@customElement('litter-robot-status-panel')
export class LitterRobotStatusPanel extends LitElement {
  static override readonly styles = styles;
  @property({ attribute: false }) litterBoxEntity: string | null = null;
  @property({ attribute: false }) resetWasteDrawerEntity: string | null = null;
  @property({ attribute: false }) statusEntity: string | null = null;
  @property({ attribute: false }) onlineEntity: string | null = null;
  @property({ attribute: false }) hass!: HomeAssistant;

  override render(): TemplateResult {
    const actions = [
      ['vacuum', this.litterBoxEntity],
      ['reset_waste_drawer', this.resetWasteDrawerEntity],
    ] as const;
    return html`<div
      class="panel"
      role="group"
      aria-label=${localize('action.group')}
    >
      ${repeat(
        actions.filter(([, entity]) => entity),
        ([type, entity]) => `${type}/${entity}/${this.statusEntity ?? ''}`,
        ([type, entity]) =>
          html`<litter-robot-status-panel-item
            item-type=${type}
            .hass=${this.hass}
            .entity=${entity}
            .statusEntity=${this.statusEntity}
            .onlineEntity=${this.onlineEntity}
          ></litter-robot-status-panel-item>`,
      )}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-status-panel': LitterRobotStatusPanel;
  }
}
