import { entityIn } from '@common/duty-entities';
import { entitiesChanged, soleHassChange } from '@common/hass-changed';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { LocalizedElement } from './localized-element';

/**
 * A part of a card drawn from Home Assistant's `hass`. Home Assistant hands
 * the card a new `hass` whenever anything in the house changes, and the card
 * hands it on; a part draws again only when one of the entities it reads
 * (`watched`), or how they are worded, changed. A part names its entities
 * from its own properties, so a different entity is picked up as it arrives.
 */
export class HassElement extends LocalizedElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  /** A controller or the part itself asked to draw, naming no property. */
  private _asked = false;

  override requestUpdate(
    ...args: Parameters<LocalizedElement['requestUpdate']>
  ): void {
    if (args[0] === undefined) this._asked = true;
    super.requestUpdate(...args);
  }

  /** The entities this part draws from. */
  protected get watched(): readonly (string | null | undefined)[] {
    return [];
  }

  /**
   * An entity's current state.
   * @param {string | null | undefined} id - The entity
   * @returns {HassEntity | undefined} Its state, when Home Assistant has one
   */
  protected stateOf(id: string | null | undefined): HassEntity | undefined {
    return entityIn(this.hass?.states, id);
  }

  /**
   * Whether a new `hass`, and nothing else, gives this part something new to
   * draw. A part that reads more than states (the registries, the
   * connection) adds those here.
   * @param {HomeAssistant} previous - The `hass` before
   * @returns {boolean} True to draw again
   */
  protected hassChanged(previous: HomeAssistant): boolean {
    return entitiesChanged(previous, this.hass, this.watched);
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    // A new `hass` in the same update must not swallow that request.
    const asked = this._asked;
    this._asked = false;
    const previous = soleHassChange(changed);
    return asked || !previous || !this.hass || this.hassChanged(previous);
  }
}
