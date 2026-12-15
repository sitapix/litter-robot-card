import '@cards/components/status-panel/status-panel';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it } from 'vitest';

type LitterRobotStatusPanel =
  HTMLElementTagNameMap['litter-robot-status-panel'];

describe('status-panel.ts (LitterRobotStatusPanel)', () => {
  const hass = { states: {} } as unknown as HomeAssistant;

  it('renders .panel and passes hass and entities to both face actions', async () => {
    const el = await fixture<LitterRobotStatusPanel>(
      html`<litter-robot-status-panel
        .hass=${hass}
        .duty=${{
          litter_box: 'vacuum.r2_poop2_litter_box',
          reset_waste_drawer: 'button.lr_reset_waste_drawer',
        }}
      ></litter-robot-status-panel>`,
    );

    expect(el.shadowRoot?.querySelector('.panel')).to.not.be.null;
    const items = el.shadowRoot?.querySelectorAll(
      'litter-robot-status-panel-item',
    );
    expect(items).to.have.length(2);
    const vacuumProps = items![0] as unknown as {
      hass?: HomeAssistant;
      entity?: string | null;
    };
    const wasteDrawerProps = items![1] as unknown as {
      hass?: HomeAssistant;
      entity?: string | null;
    };
    expect(vacuumProps.hass).to.equal(hass);
    expect(vacuumProps.entity).to.equal('vacuum.r2_poop2_litter_box');
    expect(wasteDrawerProps.hass).to.equal(hass);
    expect(wasteDrawerProps.entity).to.equal('button.lr_reset_waste_drawer');
    expect(items![0]!.getAttribute('item-type')).to.equal('vacuum');
    expect(items![1]!.getAttribute('item-type')).to.equal('reset_waste_drawer');
  });

  it('renders .panel but no items when all entities are null', async () => {
    const el = await fixture<LitterRobotStatusPanel>(
      html`<litter-robot-status-panel
        .duty=${{ litter_box: null, reset_waste_drawer: null }}
      ></litter-robot-status-panel>`,
    );

    expect(el.shadowRoot?.querySelector('.panel')).to.not.be.null;
    const items = el.shadowRoot?.querySelectorAll(
      'litter-robot-status-panel-item',
    );
    expect(items).to.have.length(0);
  });
});
