import { LitterRobotLitterStatus } from '@cards/components/status/status';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html } from 'lit';
import { stub } from 'sinon';

describe('status.ts (LitterRobotLitterStatus)', () => {
  const mockHass = {
    language: 'en',
    localize: (key: string, values?: Record<string, unknown>) => {
      if (key.endsWith('.tap')) {
        return 'Tap:';
      }
      if (key.endsWith('.more_info')) {
        return `Show more info: ${values?.name ?? ''}`;
      }
      return key;
    },
    connection: {
      subscribeMessage: () => Promise.resolve(() => {}),
    },
    states: {
      'sensor.litter_robot_status': {
        entity_id: 'sensor.litter_robot_status',
        state: 'rdy',
        attributes: { friendly_name: 'Status' },
      },
    },
  } as unknown as HomeAssistant;

  beforeEach(() => {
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
    const el = await fixture<LitterRobotLitterStatus>(
      html`<litter-robot-litter-status
        .hass=${mockHass}
      ></litter-robot-litter-status>`,
    );

    expect(el.shadowRoot?.querySelector('state-display')).to.be.null;
    expect(el.shadowRoot?.querySelector('.chip-sign')).to.be.null;
  });

  it('renders state-display and status icon from litter robot state', async () => {
    const el = await fixture<LitterRobotLitterStatus>(
      html`<litter-robot-litter-status
        .hass=${mockHass}
        .entity=${'sensor.litter_robot_status'}
      ></litter-robot-litter-status>`,
    );

    const stateObj = {
      entity_id: 'sensor.litter_robot_status',
      state: 'rdy',
      attributes: {},
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    };
    el['states'] = {
      'sensor.litter_robot_status': stateObj,
    };
    await el.updateComplete;

    const display = el.shadowRoot?.querySelector('state-display') as
      (HTMLElement & { hass?: HomeAssistant; stateObj?: HassEntity }) | null;
    expect(display).to.exist;
    expect(display?.hass).to.equal(mockHass);
    expect(display?.stateObj).to.deep.equal(stateObj);

    const iconWrap = el.shadowRoot?.querySelector('.chip');
    expect(iconWrap?.getAttribute('title')).to.equal(
      'Tap:Show more info: Status',
    );

    // Ready is the resting state: words only, no sign beside them
    expect(el.shadowRoot?.querySelector('.chip-sign')).to.be.null;

    el['states'] = {
      'sensor.litter_robot_status': { ...stateObj, state: 'ccp' },
    };
    await el.updateComplete;
    const icon = el.shadowRoot?.querySelector('.chip-sign');
    expect(icon?.querySelector('[data-symbol="cycle"]')).to.exist;
  });

  it('fires hass-more-info when the status icon is clicked', async () => {
    const el = await fixture<LitterRobotLitterStatus>(
      html`<litter-robot-litter-status
        .hass=${mockHass}
        .entity=${'sensor.litter_robot_status'}
      ></litter-robot-litter-status>`,
    );

    el['states'] = {
      'sensor.litter_robot_status': {
        entity_id: 'sensor.litter_robot_status',
        state: 'rdy',
        attributes: {},
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      },
    };
    await el.updateComplete;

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
    expect(ev.detail).to.deep.equal({
      entityId: 'sensor.litter_robot_status',
    });

    dispatchStub.restore();
  });

  it('leaves the wording to Home Assistant in a language the card has no words in', async () => {
    const el = await fixture<LitterRobotLitterStatus>(
      html`<litter-robot-litter-status
        .hass=${{ ...mockHass, language: 'ja', locale: { language: 'ja' } }}
        .entity=${'sensor.litter_robot_status'}
      ></litter-robot-litter-status>`,
    );
    el['states'] = {
      'sensor.litter_robot_status': {
        entity_id: 'sensor.litter_robot_status',
        state: 'cst',
        attributes: {},
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      },
    };
    await el.updateComplete;

    const chip = el.shadowRoot!.querySelector('.chip')!;
    expect(chip.querySelector('state-display')).to.not.be.null;
    expect(chip.textContent).to.not.include('Waiting to clean');
  });

  it('sets a status that needs the owner in full ink', async () => {
    const el = await fixture<LitterRobotLitterStatus>(
      html`<litter-robot-litter-status
        .hass=${mockHass}
        .entity=${'sensor.litter_robot_status'}
      ></litter-robot-litter-status>`,
    );

    el['states'] = {
      'sensor.litter_robot_status': {
        entity_id: 'sensor.litter_robot_status',
        state: 'dfs',
        attributes: {},
        last_changed: '1970-01-01T00:00:00.000Z',
        last_updated: '1970-01-01T00:00:00.000Z',
      },
    };
    await el.updateComplete;

    const chip = el.shadowRoot!.querySelector('.chip')!;
    expect(chip.classList.contains('attention')).to.be.true;
    for (const state of ['df1', 'df2']) {
      el['states'] = {
        'sensor.litter_robot_status': {
          ...el['states']['sensor.litter_robot_status']!,
          state,
        },
      };
      await el.updateComplete;
      expect(chip.classList.contains('attention')).to.be.true;
      // an English viewer reads the card's plain wording for these codes
      expect(chip.querySelector('state-display')).to.be.null;
      expect(chip.textContent).to.include('Drawer almost full');
    }

    el['states'] = {
      'sensor.litter_robot_status': {
        ...el['states']['sensor.litter_robot_status']!,
        state: 'rdy',
      },
    };
    await el.updateComplete;
    expect(
      el.shadowRoot!.querySelector('.chip')!.classList.contains('attention'),
    ).to.be.false;
  });
});
