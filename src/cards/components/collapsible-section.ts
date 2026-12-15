import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import {
  html,
  type nothing,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';

/** A graph heading keeps the viewer's choice until its starting state changes. */
export abstract class CollapsibleSection extends HassElement {
  @property({ type: Boolean }) collapsed = false;
  @state() private _expanded: boolean | undefined;

  protected get open(): boolean {
    return this._expanded ?? !this.collapsed;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('collapsed')) this._expanded = undefined;
  }

  protected renderSection(
    heading: string,
    body: TemplateResult | typeof nothing,
  ) {
    return html`<button
        class="heading"
        type="button"
        aria-controls="content"
        aria-expanded=${this.open}
        @click=${() => {
          this._expanded = !this.open;
        }}
      >
        ${heading}${controlSymbol('chevron', 13)}
      </button>
      <div id="content" ?hidden=${!this.open}>${body}</div>`;
  }
}
