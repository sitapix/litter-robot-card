import { watchTranslations } from '@common/localize';
import { LitElement } from 'lit';
import { state } from 'lit/decorators.js';

/** A translation can arrive without a change to hass, even in a nested view. */
export class LocalizedElement extends LitElement {
  // A distinct change keeps HassElement from skipping this update when
  // an unrelated entity happens to change at the same time.
  @state() private _revision = 0;
  private _stop?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = watchTranslations(() => this._revision++);
    // The words may have arrived while the dashboard was out of view.
    if (this.hasUpdated) this._revision++;
  }

  override disconnectedCallback(): void {
    this._stop?.();
    super.disconnectedCallback();
  }
}
