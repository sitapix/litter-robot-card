import { LitterRobotCardFooter } from '@cards/components/footer/footer';
import { resolveFooterSlots } from '@common/resolve-footer-items';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { Config } from '@type/config';
import type { DutyReport } from '@type/types';
import { expect } from 'chai';
import { html, type TemplateResult } from 'lit';

describe('footer.ts (LitterRobotCardFooter)', () => {
  const config: Config = { device_id: 'd1' };
  const mockConnection = {
    subscribeMessage: () => Promise.resolve(() => {}),
  };
  const hass = {
    states: {},
    language: 'en',
    connection: mockConnection,
  } as unknown as HomeAssistant;
  const duty: DutyReport = {
    name: 'LR',
    waste_drawer: null,
    litter_level: null,
    reset: null,
    total_cycles: 'sensor.total_cycles',
    status: 'sensor.status',
    last_seen: 'sensor.last_seen',
  };

  it('renders nothing without items', async () => {
    const el = await fixture<LitterRobotCardFooter>(
      html`<litter-robot-card-footer
        .hass=${hass}
        .config=${config}
      ></litter-robot-card-footer>`,
    );
    expect(el.shadowRoot?.querySelector('.footer')).to.be.null;
  });

  it('renders default footer items via litter-robot-card-footer-item', async () => {
    expect(resolveFooterSlots(config, duty)).to.have.length(3);

    const el = await fixture<LitterRobotCardFooter>(
      html`<litter-robot-card-footer
        .hass=${hass}
        .config=${config}
        .slots=${resolveFooterSlots(config, duty)}
      ></litter-robot-card-footer>`,
    );

    expect(el.shadowRoot?.querySelector('.footer')).to.exist;
    expect(
      el.shadowRoot?.querySelectorAll('litter-robot-card-footer-item'),
    ).to.have.length(3);
  });

  it('renders only configured footer items', async () => {
    const hassWithWeight = {
      language: 'en',
      connection: mockConnection,
      states: {
        'sensor.weight': {
          entity_id: 'sensor.weight',
          state: '10.5',
          attributes: {},
        },
      },
    } as unknown as HomeAssistant;

    const el = new LitterRobotCardFooter();
    (
      el as unknown as { createRenderRoot: () => HTMLElement }
    ).createRenderRoot = () => document.createElement('div');
    el.hass = hassWithWeight;
    el.config = { device_id: 'd1', footer: ['pet_weight'] };
    el.slots = resolveFooterSlots(el.config, {
      ...duty,
      pet_weight: 'sensor.weight',
    });

    const root = await fixture(el.render() as TemplateResult);

    expect(
      root.querySelectorAll('litter-robot-card-footer-item'),
    ).to.have.length(1);
  });
});
