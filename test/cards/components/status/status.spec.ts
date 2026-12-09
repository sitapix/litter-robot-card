import '@cards/components/status/status';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html } from 'lit';
import { stub } from 'sinon';

type LitterRobotStatus = HTMLElementTagNameMap['litter-robot-status'];

describe('status.ts (LitterRobotStatus)', () => {
  const ENTITY = 'sensor.litter_robot_status';

  const statusOf = (state: string): HassEntity =>
    ({
      entity_id: ENTITY,
      state,
      attributes: { friendly_name: 'Status' },
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    }) as unknown as HassEntity;

  /** A house whose robot reports this status code. */
  const house = (state: string, language = 'en'): HomeAssistant =>
    ({
      language,
      locale: { language },
      localize: (key: string, values?: Record<string, unknown>) => {
        if (key.endsWith('.tap')) return 'Tap:';
        if (key.endsWith('.more_info')) {
          return `Show more info: ${values?.name ?? ''}`;
        }
        return key;
      },
      states: { [ENTITY]: statusOf(state) },
    }) as unknown as HomeAssistant;

  const mount = (hass: HomeAssistant, entity: string | null = ENTITY) =>
    fixture<LitterRobotStatus>(
      html`<litter-robot-status
        .hass=${hass}
        .entity=${entity}
      ></litter-robot-status>`,
    );

  before(() => {
    if (!customElements.get('state-display')) {
      customElements.define(
        'state-display',
        class extends HTMLElement {
          hass?: HomeAssistant;
          stateObj?: HassEntity;
          content?: string | string[];
        },
      );
    }
  });

  it('renders nothing when there is no entity state', async () => {
    const el = await mount(house('rdy'), null);

    expect(el.shadowRoot?.querySelector('state-display')).to.be.null;
    expect(el.shadowRoot?.querySelector('.chip-sign')).to.be.null;
  });

  it('renders state-display and status icon from litter robot state', async () => {
    const hass = house('rdy');
    const el = await mount(hass);

    const display = el.shadowRoot?.querySelector('state-display') as
      (HTMLElement & { hass?: HomeAssistant; stateObj?: HassEntity }) | null;
    expect(display).to.exist;
    expect(display?.hass).to.equal(hass);
    expect(display?.stateObj).to.equal(hass.states[ENTITY]);

    const iconWrap = el.shadowRoot?.querySelector('.chip');
    expect(iconWrap?.getAttribute('title')).to.equal(
      'Tap:Show more info: Status',
    );

    // Ready is the resting state: words only, no sign beside them
    expect(el.shadowRoot?.querySelector('.chip-sign')).to.be.null;

    el.hass = house('ccp');
    await el.updateComplete;
    const icon = el.shadowRoot?.querySelector('.chip-sign');
    expect(icon?.querySelector('[data-symbol="cycle"]')).to.exist;
  });

  it('fires hass-more-info when the status icon is clicked', async () => {
    const el = await mount(house('rdy'));

    const iconWrap = el.shadowRoot?.querySelector('.chip') as HTMLElement;
    if (!iconWrap) {
      throw new Error('expected status icon wrapper');
    }

    const dispatchStub = stub(el, 'dispatchEvent').returns(true);
    iconWrap.click();

    expect(dispatchStub.calledOnce).to.be.true;
    const ev = dispatchStub.firstCall.args[0] as Event & {
      detail: { entityId: string };
    };
    expect(ev.type).to.equal('hass-more-info');
    expect(ev.detail).to.deep.equal({ entityId: ENTITY });

    dispatchStub.restore();
  });

  it('leaves the wording to Home Assistant in a language the card has no words in', async () => {
    const el = await mount(house('cst', 'ja'));

    const chip = el.shadowRoot!.querySelector('.chip')!;
    expect(chip.querySelector('state-display')).to.not.be.null;
    expect(chip.textContent).to.not.include('Waiting to clean');
  });

  it('sets a status that needs the owner in full ink', async () => {
    const el = await mount(house('dfs'));

    const chip = el.shadowRoot!.querySelector('.chip')!;
    expect(chip.classList.contains('attention')).to.be.true;
    for (const state of ['df1', 'df2']) {
      el.hass = house(state);
      await el.updateComplete;
      expect(chip.classList.contains('attention')).to.be.true;
      // an English viewer reads the card's plain wording for these codes
      expect(chip.querySelector('state-display')).to.be.null;
      expect(chip.textContent).to.include('Drawer almost full');
    }

    el.hass = house('rdy');
    await el.updateComplete;
    expect(
      el.shadowRoot!.querySelector('.chip')!.classList.contains('attention'),
    ).to.be.false;
  });
});
