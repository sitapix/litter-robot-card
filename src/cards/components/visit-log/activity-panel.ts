import { ROOMY } from '@cards/components/breakpoints';
import { controlSymbol } from '@cards/components/control-symbol';
import { controlsEntityStyles } from '@cards/components/controls/controls-entity-styles';
import type { SheetContent } from '@cards/components/controls/controls-sheet';
import { LocalizedElement } from '@cards/components/localized-element';
import { localize } from '@common/localize';
import { fireEvent } from '@hass/common/dom/fire_event';
import { css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/** The same sections as inline details, with a fixed heading above the list. */
@customElement('litter-robot-activity-panel')
export class LitterRobotActivityPanel
  extends LocalizedElement
  implements SheetContent
{
  static override readonly styles = [
    controlsEntityStyles,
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

  protected override firstUpdated(): void {
    this.renderRoot
      .querySelector<HTMLButtonElement>('.panel-close')
      ?.focus({ preventScroll: true });
  }

  get scroller(): HTMLElement | null {
    return this.renderRoot.querySelector('.controls-rows');
  }

  get list(): HTMLElement | null {
    return this.renderRoot.querySelector('.controls-list');
  }

  override render() {
    return html`<div class="controls-view">
      <header class="panel-heading">
        <h2>${this.heading}</h2>
        <button
          type="button"
          class="controls-button panel-close"
          aria-label=${localize('controls.close')}
          @click=${() => fireEvent(this, 'close-controls')}
        >
          <span>${controlSymbol('close', 17)}</span>
        </button>
      </header>
      <div class="controls-rows" @scroll=${this._scroll}>
        <div class="controls-list"><slot></slot></div>
      </div>
    </div>`;
  }

  private _scroll(event: Event): void {
    const rows = event.currentTarget as HTMLElement;
    rows.parentElement?.toggleAttribute('data-scrolled', rows.scrollTop > 0);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-activity-panel': LitterRobotActivityPanel;
  }
}
