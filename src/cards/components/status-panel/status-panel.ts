import type { DutyReport } from '@/types/types';
import { HassElement } from '@cards/components/hass-element';
import { actionEntity, faceActions } from '@common/action-reading';
import { localize } from '@common/localize';
import { html, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import './status-panel-item';
import type { ActionRequests } from './action-requests';
import { statusPanelStyles as styles } from './styles';

/** The robot's action buttons: clean now, and reset the waste drawer. */
@customElement('litter-robot-status-panel')
export class LitterRobotStatusPanel extends HassElement {
  static override readonly styles = styles;
  @property({ attribute: false }) requests?: ActionRequests;
  /** The robot's entities: the litter box, the drawer's reset, and its status. */
  @property({ attribute: false })
  duty: Partial<
    Pick<
      DutyReport,
      'litter_box' | 'reset_waste_drawer' | 'waste_drawer' | 'status' | 'online'
    >
  > = {};

  protected override get watched() {
    const { litter_box, reset_waste_drawer, waste_drawer, status, online } =
      this.duty;
    return [litter_box, reset_waste_drawer, waste_drawer, status, online];
  }

  override render(): TemplateResult {
    return html`<div
      class="panel"
      role="group"
      aria-label=${localize('action.group')}
    >
      ${repeat(
        faceActions(this.duty),
        (type) =>
          `${type}/${actionEntity(type, this.duty)}/${this.duty.status ?? ''}`,
        (type) =>
          html`<litter-robot-status-panel-item
            item-type=${type}
            .request=${this.requests?.get(type)}
            .hass=${this.hass}
            .duty=${this.duty}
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
