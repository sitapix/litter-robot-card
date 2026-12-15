import { LitterRobotStat } from '@cards/components/stats/stat';
import type { StatSlot } from '@common/stat-slots';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import { fixture } from '@open-wc/testing-helpers';
import { html, nothing } from 'lit';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

describe('stat.ts (LitterRobotStat)', () => {
  const labelSlot: StatSlot = {
    key: 'total_cycles',
    entity: 'sensor.total_cycles',
  };

  const statusChangedSlot: StatSlot = {
    key: 'status_changed',
    entity: 'sensor.status',
    content: 'last_changed',
  };

  const lastSeenSlot: StatSlot = {
    key: 'last_seen',
    entity: 'sensor.last_seen',
  };

  const statusState = {
    entity_id: 'sensor.status',
    state: 'rdy',
    attributes: { friendly_name: 'Status' },
    last_changed: '2024-06-01T10:00:00+00:00',
  } as unknown as HassEntity;

  let hass: HomeAssistant;

  const mount = (slot: StatSlot, house = hass) =>
    fixture<LitterRobotStat>(
      html`<litter-robot-stat
        .hass=${house}
        .stat=${slot}
      ></litter-robot-stat>`,
    );

  beforeAll(() => {
    if (!customElements.get('state-display')) {
      customElements.define(
        'state-display',
        class extends HTMLElement {
          hass?: unknown;
          stateObj?: HassEntity;
          content?: string;
        },
      );
    }
  });

  beforeEach(() => {
    hass = {
      localize: (key: string, values?: Record<string, unknown>) => {
        if (key.endsWith('.tap')) return 'Tap:';
        if (key.endsWith('.more_info'))
          return `Show more info: ${values?.['name'] ?? ''}`;
        return key;
      },
      states: {
        'sensor.total_cycles': {
          entity_id: 'sensor.total_cycles',
          state: '1234',
          attributes: {},
        },
        'sensor.status': statusState,
        'sensor.last_seen': {
          entity_id: 'sensor.last_seen',
          state: '2024-06-01T12:00:00+00:00',
          attributes: { friendly_name: 'Last seen' },
        },
      },
    } as unknown as HomeAssistant;
  });

  it('renders a labelled stat with caption and live value', async () => {
    const el = await mount(labelSlot);

    const root = el.shadowRoot!;
    expect(root.querySelector('.stat-label')?.textContent).to.equal('Cycles');
    const display = root.querySelector('.stat-value state-display') as {
      content?: string;
      stateObj?: HassEntity;
    } | null;
    expect(display).to.exist;
    expect(display?.content).to.be.undefined;
    expect(display?.stateObj?.state).to.equal('1234');
  });

  it('shows the litter level as a whole percentage in the stats', async () => {
    const slot = { key: 'litter_level', entity: 'sensor.litter' } as const;
    const el = await mount(slot, {
      ...hass,
      language: 'en',
      states: {
        [slot.entity]: {
          ...statusState,
          entity_id: slot.entity,
          state: '95.35',
          attributes: { unit_of_measurement: '%' },
        },
      },
    });
    expect(el.shadowRoot!.querySelector('.stat-value')?.textContent).to.equal(
      '95%',
    );
  });

  it('shows the filter date at home even across midnight UTC', async () => {
    const slot = {
      key: 'next_filter_replacement',
      entity: 'sensor.filter',
    } as const;
    const home = (state: string) =>
      ({
        ...hass,
        language: 'en-US',
        config: { time_zone: 'America/Chicago' },
        states: {
          [slot.entity]: { ...statusState, entity_id: slot.entity, state },
        },
      }) as HomeAssistant;
    const el = await mount(slot, home('2026-12-15T01:00:00Z'));
    expect(el.shadowRoot!.querySelector('.stat-value')?.textContent).to.equal(
      'Dec 14, 2026',
    );
    for (const state of ['7', 'unavailable', 'unknown']) {
      el.hass = home(state);
      await el.updateComplete;
      const display = el.shadowRoot!.querySelector('state-display') as {
        stateObj?: HassEntity;
      } | null;
      expect(display?.stateObj?.state).to.equal(
        state === '7' ? 'unknown' : state,
      );
    }
  });

  it('shows when the status last changed for status_changed', async () => {
    const el = await mount(statusChangedSlot);

    const display = el.shadowRoot?.querySelector('state-display') as {
      content?: string;
      stateObj?: HassEntity;
    } | null;
    expect(display?.content).to.equal('last_changed');
    expect(display?.stateObj).to.equal(statusState);
    expect(el.shadowRoot?.querySelector('.stat-label')?.textContent).to.equal(
      'Status changed',
    );
    const button = el.shadowRoot?.querySelector('.stat') as HTMLElement;
    expect(button.title).to.equal('Tap:Show more info: Status');
  });

  it('draws again when its own entity changes, and only then', async () => {
    const el = await mount(labelSlot);
    const display = () =>
      el.shadowRoot?.querySelector('state-display') as {
        stateObj?: HassEntity;
      } | null;

    el.hass = {
      ...hass,
      states: {
        ...hass.states,
        'sensor.last_seen': { ...hass.states['sensor.last_seen']! },
      },
    } as HomeAssistant;
    expect(await el.updateComplete).to.be.true;
    expect(display()?.stateObj?.state).to.equal('1234');

    const updated = {
      entity_id: 'sensor.total_cycles',
      state: '1235',
      attributes: {},
    } as unknown as HassEntity;
    el.hass = {
      ...hass,
      states: { ...hass.states, 'sensor.total_cycles': updated },
    } as HomeAssistant;
    await el.updateComplete;
    expect(display()?.stateObj?.state).to.equal('1235');
  });

  it('fires hass-more-info when a stat is clicked', async () => {
    const el = await mount(lastSeenSlot);

    const button = el.shadowRoot?.querySelector('.stat') as HTMLElement;
    const dispatchStub = vi.spyOn(el, 'dispatchEvent').mockReturnValue(true);
    button.click();

    expect(dispatchStub).toHaveBeenCalledOnce();
    const ev = dispatchStub.mock.calls[0]![0] as Event & {
      detail: { entityId: string };
    };
    expect(ev.type).to.equal('hass-more-info');
    expect(ev.detail).to.deep.equal({ entityId: 'sensor.last_seen' });
  });

  it('renders nothing while Home Assistant has no state for it', () => {
    const el = new LitterRobotStat();
    el.hass = { ...hass, states: {} } as HomeAssistant;
    el.stat = statusChangedSlot;

    expect(el.render()).to.equal(nothing);
  });
});
