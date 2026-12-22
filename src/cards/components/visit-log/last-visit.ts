import type { PetReport } from '@/types/types';
import { HassElement } from '@cards/components/hass-element';
import { RecorderRead } from '@cards/components/recorder-read';
import { formatTime } from '@common/frontend-hass';
import { localize } from '@common/localize';
import { petName } from '@common/pet-entities';
import { LAST_VISITS } from '@delegates/utils/recorder-views';
import { lastVisit, visitSensors } from '@delegates/utils/visit-log';
import type { HomeAssistant } from '@hass/types';
import { css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * The household's latest visit today, under the heading of the row that opens
 * the activity panel. It holds its line while there is nothing to say yet, so
 * the answer never moves the card.
 */
@customElement('litter-robot-last-visit')
export class LitterRobotLastVisit extends HassElement {
  static override readonly styles = css`
    :host {
      display: block;
      color: var(--_lr-label-secondary);
      font-size: var(--_lr-type-footnote);
      font-weight: var(--_lr-weight-regular);
      line-height: var(--_lr-leading-text);
      overflow-wrap: anywhere;
    }
    :host::before {
      content: '\\200b';
    }
  `;

  /** The household's pets, in the order the card lists them. */
  @property({ attribute: false }) pets: PetReport[] = [];

  private readonly _today = new RecorderRead(this, LAST_VISITS, () => ({
    pets: this.pets,
  }));

  protected override get watched() {
    return visitSensors(this.pets);
  }

  protected override hassChanged(previous: HomeAssistant): boolean {
    return super.hassChanged(previous) || this._today.hassChanged(previous);
  }

  private _words(): string {
    const last = lastVisit(
      this.pets,
      this.hass?.states ?? {},
      this._today.value,
      this._today.error !== undefined,
    );
    if (!last) return '';
    if (last.kind === 'none') return localize('card.no_visits');
    if (last.kind === 'count')
      return localize(
        last.count === 1 ? 'pets.visits_today.one' : 'pets.visits_today.other',
        { count: last.count },
      );
    return localize('card.last_visit', {
      name: petName(last.pet),
      time: formatTime(this.hass, last.time),
    });
  }

  override render() {
    return html`${this._words()}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-last-visit': LitterRobotLastVisit;
  }
}
