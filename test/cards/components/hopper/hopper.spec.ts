import { LitterRobotHopper } from '@cards/components/hopper/hopper';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { EntityState } from '@type/entity';
import type { CardHelpers } from '@type/lovelace';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import { stub, useFakeTimers } from 'sinon';

const RESUBSCRIBE_DEBOUNCE_MS = 50;

describe('hopper.ts (LitterRobotHopper)', () => {
  let mockHass: HomeAssistant;
  let capturedSubscribeCallback: ((ev: unknown) => void) | null;

  const deliverState = (entityId: string, state: string) => {
    capturedSubscribeCallback?.({
      a: {
        [entityId]: {
          s: state,
          a: {},
          c: '',
          lc: 0,
          lu: 0,
        },
      },
      c: {},
    });
  };

  beforeEach(() => {
    const helpers: CardHelpers = {
      createCardElement: stub(),
      createRowElement: stub(),
      createHuiElement: stub().returns(document.createElement('div')),
    };
    globalThis.litterRobotCardHelpers = helpers;

    capturedSubscribeCallback = null;
    mockHass = {
      connection: {
        subscribeMessage: (callback: (ev: unknown) => void) => {
          capturedSubscribeCallback = callback;
          return Promise.resolve(() => {});
        },
      },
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
          state: 'Enabled',
          attributes: { friendly_name: 'Hopper status' },
          last_changed: '2024-06-01T10:00:00+00:00',
        } as EntityState,
        'binary_sensor.hopper_connected': {
          entity_id: 'binary_sensor.hopper_connected',
          state: 'on',
          attributes: { friendly_name: 'Hopper connected' },
          last_changed: '2024-06-01T10:00:00+00:00',
        } as EntityState,
      },
    } as unknown as HomeAssistant;
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');
  });

  it('renders nothing when both entities are missing', () => {
    const el = new LitterRobotHopper();
    el.hass = mockHass;

    expect(el.render()).to.equal(nothing);
  });

  it('says nothing when the hopper is ready or not connected', async () => {
    const clock = useFakeTimers();
    try {
      const el = await fixture<LitterRobotHopper>(
        html`<litter-robot-hopper
          .hass=${mockHass}
          .statusEntity=${'sensor.hopper_status'}
          .connectedEntity=${'binary_sensor.hopper_connected'}
        ></litter-robot-hopper>`,
      );
      clock.tick(RESUBSCRIBE_DEBOUNCE_MS);
      deliverState('sensor.hopper_status', 'Ready');
      deliverState('binary_sensor.hopper_connected', 'on');
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('.chip')).to.be.null;

      deliverState('binary_sensor.hopper_connected', 'off');
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('.chip')).to.be.null;
    } finally {
      clock.restore();
    }
  });

  it('names a ready hopper quietly when asked to always show it', async () => {
    const clock = useFakeTimers();
    try {
      const el = await fixture<LitterRobotHopper>(
        html`<litter-robot-hopper
          .hass=${mockHass}
          .config=${{ device_id: 'x', features: ['hopper_status'] }}
          .statusEntity=${'sensor.hopper_status'}
          .connectedEntity=${'binary_sensor.hopper_connected'}
        ></litter-robot-hopper>`,
      );
      clock.tick(RESUBSCRIBE_DEBOUNCE_MS);
      deliverState('sensor.hopper_status', 'Ready');
      deliverState('binary_sensor.hopper_connected', 'on');
      await el.updateComplete;

      const badge = el.shadowRoot?.querySelector('.chip');
      expect(badge?.textContent).to.include('LitterHopper ready');
      expect(badge?.classList.contains('attention')).to.be.false;
      expect(badge?.querySelector('.chip-sign')).to.be.null;
    } finally {
      clock.restore();
    }
  });

  it('asks for a refill when connected and status is empty', async () => {
    const clock = useFakeTimers();
    try {
      const el = await fixture<LitterRobotHopper>(
        html`<litter-robot-hopper
          .hass=${mockHass}
          .statusEntity=${'sensor.hopper_status'}
          .connectedEntity=${'binary_sensor.hopper_connected'}
        ></litter-robot-hopper>`,
      );
      clock.tick(RESUBSCRIBE_DEBOUNCE_MS);
      deliverState('sensor.hopper_status', 'Empty');
      deliverState('binary_sensor.hopper_connected', 'on');
      await el.updateComplete;

      expect(
        el.shadowRoot
          ?.querySelector('.chip .chip-sign svg')
          ?.getAttribute('data-symbol'),
      ).to.equal('warning');
      // the sign takes the colour of how serious the state is
      expect(
        el.shadowRoot
          ?.querySelector('.chip-sign')
          ?.getAttribute('data-severity'),
      ).to.equal('warning');
      expect(
        el.shadowRoot?.querySelector('.chip.attention')?.textContent,
      ).to.include('Refill LitterHopper');
    } finally {
      clock.restore();
    }
  });
});
