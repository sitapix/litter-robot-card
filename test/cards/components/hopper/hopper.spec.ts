import { LitterRobotHopper } from '@cards/components/hopper/hopper';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html, nothing } from 'lit';

describe('hopper.ts (LitterRobotHopper)', () => {
  /** A house whose hopper reports these two states. */
  const house = (status: string, connected: string): HomeAssistant =>
    ({
      localize: (key: string, values?: Record<string, unknown>) => {
        if (key.endsWith('.tap')) return 'Tap:';
        if (key.endsWith('.more_info')) {
          return `Show more info: ${values?.name ?? ''}`;
        }
        return key;
      },
      states: {
        'sensor.hopper_status': {
          entity_id: 'sensor.hopper_status',
          state: status,
          attributes: { friendly_name: 'Hopper status' },
        },
        'binary_sensor.hopper_connected': {
          entity_id: 'binary_sensor.hopper_connected',
          state: connected,
          attributes: { friendly_name: 'Hopper connected' },
        },
      },
    }) as unknown as HomeAssistant;

  const mount = (hass: HomeAssistant, always = false) =>
    fixture<LitterRobotHopper>(
      html`<litter-robot-hopper
        .hass=${hass}
        .always=${always}
        .statusEntity=${'sensor.hopper_status'}
        .connectedEntity=${'binary_sensor.hopper_connected'}
      ></litter-robot-hopper>`,
    );

  it('renders nothing when both entities are missing', () => {
    const el = new LitterRobotHopper();
    el.hass = house('Enabled', 'on');

    expect(el.render()).to.equal(nothing);
  });

  it('says nothing when the hopper is ready or not connected', async () => {
    const el = await mount(house('Ready', 'on'));
    expect(el.shadowRoot?.querySelector('.chip')).to.be.null;

    el.hass = house('Ready', 'off');
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.chip')).to.be.null;
  });

  it('names a ready hopper quietly when asked to always show it', async () => {
    const el = await mount(house('Ready', 'on'), true);

    const badge = el.shadowRoot?.querySelector('.chip');
    expect(badge?.textContent).to.include('LitterHopper ready');
    expect(badge?.classList.contains('attention')).to.be.false;
    expect(badge?.querySelector('.chip-sign')).to.be.null;
  });

  it('asks for a refill when connected and status is empty', async () => {
    const el = await mount(house('Ready', 'on'));
    el.hass = house('Empty', 'on');
    await el.updateComplete;

    expect(
      el.shadowRoot
        ?.querySelector('.chip .chip-sign svg')
        ?.getAttribute('data-symbol'),
    ).to.equal('warning');
    // the sign takes the colour of how serious the state is
    expect(
      el.shadowRoot?.querySelector('.chip-sign')?.getAttribute('data-severity'),
    ).to.equal('warning');
    expect(
      el.shadowRoot?.querySelector('.chip.attention')?.textContent,
    ).to.include('Refill LitterHopper');
    expect(
      (el.shadowRoot?.querySelector('.chip') as HTMLElement).title,
    ).to.equal('Tap:Show more info: Hopper status');
  });
});
