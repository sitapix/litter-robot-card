import { LitterRobotCleaning } from '@cards/components/cleaning/cleaning';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import { stub } from 'sinon';

describe('cleaning.ts (LitterRobotCleaning)', () => {
  let mockHass: HomeAssistant;

  /** The house where this entity is in this state. */
  const withState = (entityId: string, state: string): HomeAssistant =>
    ({
      ...mockHass,
      states: { [entityId]: { entity_id: entityId, state, attributes: {} } },
    }) as unknown as HomeAssistant;

  beforeEach(() => {
    mockHass = {
      localize: (key: string, values?: Record<string, unknown>) => {
        if (key.endsWith('.tap')) return 'Tap:';
        if (key.endsWith('.more_info')) {
          return `Show more info: ${values?.name ?? ''}`;
        }
        return key;
      },
      states: {},
    } as unknown as HomeAssistant;
  });

  it('renders nothing when no entity is configured', () => {
    const el = new LitterRobotCleaning();
    el.hass = mockHass;

    expect(el.render()).to.equal(nothing);
  });

  it('renders nothing when the entity is inactive (off)', async () => {
    const el = await fixture<LitterRobotCleaning>(
      html`<litter-robot-cleaning
        .hass=${mockHass}
        .entity=${'input_boolean.litter_robots_needs_cleaned'}
      ></litter-robot-cleaning>`,
    );
    el.hass = withState('input_boolean.litter_robots_needs_cleaned', 'off');
    await el.updateComplete;

    expect(el.needsCleaning).to.be.false;
    expect(el.shadowRoot?.querySelector('.chip')).to.be.null;
  });

  it('renders the badge and reflects needs-cleaning when active (on)', async () => {
    const el = await fixture<LitterRobotCleaning>(
      html`<litter-robot-cleaning
        .hass=${mockHass}
        .entity=${'input_boolean.litter_robots_needs_cleaned'}
      ></litter-robot-cleaning>`,
    );
    el.hass = withState('input_boolean.litter_robots_needs_cleaned', 'on');
    await el.updateComplete;

    expect(el.needsCleaning).to.be.true;
    expect(el.hasAttribute('needs-cleaning')).to.be.true;
    const icon = el.shadowRoot?.querySelector('.chip ha-icon');
    expect(icon?.getAttribute('icon')).to.equal('mdi:broom');
  });

  it('treats an acknowledged alert (off) as active', async () => {
    const el = await fixture<LitterRobotCleaning>(
      html`<litter-robot-cleaning
        .hass=${mockHass}
        .entity=${'alert.clean_litter_robots'}
      ></litter-robot-cleaning>`,
    );
    el.hass = withState('alert.clean_litter_robots', 'off');
    await el.updateComplete;

    expect(el.needsCleaning).to.be.true;
    expect(el.shadowRoot?.querySelector('.chip')).to.not.be.null;
  });

  it('treats an idle alert as inactive', async () => {
    const el = await fixture<LitterRobotCleaning>(
      html`<litter-robot-cleaning
        .hass=${mockHass}
        .entity=${'alert.clean_litter_robots'}
      ></litter-robot-cleaning>`,
    );
    el.hass = withState('alert.clean_litter_robots', 'idle');
    await el.updateComplete;

    expect(el.needsCleaning).to.be.false;
    expect(el.shadowRoot?.querySelector('.chip')).to.be.null;
  });

  it('fires hass-more-info when the badge is clicked', async () => {
    const el = await fixture<LitterRobotCleaning>(
      html`<litter-robot-cleaning
        .hass=${mockHass}
        .entity=${'input_boolean.litter_robots_needs_cleaned'}
      ></litter-robot-cleaning>`,
    );
    el.hass = withState('input_boolean.litter_robots_needs_cleaned', 'on');
    await el.updateComplete;

    const badge = el.shadowRoot?.querySelector('.chip') as HTMLElement;
    const dispatchStub = stub(el, 'dispatchEvent').returns(true);
    badge.click();

    expect(dispatchStub.calledOnce).to.be.true;
    const ev = dispatchStub.firstCall.args[0] as Event & {
      detail: { entityId: string };
    };
    expect(ev.type).to.equal('hass-more-info');
    expect(ev.detail).to.deep.equal({
      entityId: 'input_boolean.litter_robots_needs_cleaned',
    });
  });
});
