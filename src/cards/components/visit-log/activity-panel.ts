import { ROOMY } from '@cards/components/breakpoints';
import type { SheetContent } from '@cards/components/controls/controls-sheet';
import {
  PanelFrame,
  panelFrameStyles,
} from '@cards/components/controls/panel-frame';
import { LocalizedElement } from '@cards/components/localized-element';
import { localize } from '@common/localize';
import { css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/** The same sections as inline details, with a fixed heading above the list. */
@customElement('litter-robot-activity-panel')
export class LitterRobotActivityPanel
  extends LocalizedElement
  implements SheetContent
{
  static override readonly styles = [
    panelFrameStyles,
    css`
      :host {
        --_lr-inset: var(--_lr-space-edge);
        container-type: inline-size;
      }
      .controls-list {
        margin: 0;
        padding-block: 0 var(--_lr-space-item);
      }
      @container (width < ${ROOMY}) {
        .panel-heading {
          padding-inline-start: var(--_lr-space-group);
        }
        .controls-list {
          --_lr-inset: var(--_lr-space-group);
        }
      }
    `,
  ];

  @property({ attribute: false })
  heading = '';

  /** The panel's heading, close button and scrolling list. */
  readonly frame = new PanelFrame(this);

  override render() {
    return this.frame.render({
      heading: this.heading,
      closeLabel: localize('card.close_panel', { heading: this.heading }),
      rows: html`<slot></slot>`,
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-activity-panel': LitterRobotActivityPanel;
  }
}
