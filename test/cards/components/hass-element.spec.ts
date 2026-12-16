import { HassElement } from '@cards/components/hass-element';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { expect, it } from 'vitest';

class WatchingPart extends HassElement {
  draws = 0;
  protected override get watched() {
    return ['sensor.own'];
  }
  override render() {
    this.draws++;
    return html``;
  }
}
customElements.define('watching-part', WatchingPart);

const hassWith = (other: string) =>
  ({
    states: { 'sensor.own': { state: 'a' }, 'sensor.other': { state: other } },
  }) as unknown as HomeAssistant;

it('sits out another entity’s change, but not a draw its controller asked for', async () => {
  const part = new WatchingPart();
  const own = hassWith('1').states['sensor.own'];
  const next = (other: string) => {
    const hass = hassWith(other);
    return { ...hass, states: { ...hass.states, 'sensor.own': own } };
  };
  part.hass = next('1') as HomeAssistant;
  (await fixture('<div></div>')).append(part);
  await part.updateComplete;
  expect(part.draws).toBe(1);

  part.hass = next('2') as HomeAssistant;
  await part.updateComplete;
  expect(part.draws).toBe(1);

  // as a controller does when its own state changes: no property named
  part.hass = next('3') as HomeAssistant;
  part.requestUpdate();
  await part.updateComplete;
  expect(part.draws).toBe(2);

  part.hass = next('4') as HomeAssistant;
  await part.updateComplete;
  expect(part.draws).toBe(2);
});
