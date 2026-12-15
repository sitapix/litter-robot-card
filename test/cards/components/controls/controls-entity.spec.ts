import {
  controlsLabel,
  type LitterRobotControlsEntity,
} from '@cards/components/controls/controls-entity';
import { deviceControls } from '@common/device-controls';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it } from 'vitest';

describe('controls-entity.ts (LitterRobotControlsEntity)', () => {
  const hass = {
    connection: {
      subscribeMessage: () => Promise.resolve(() => {}),
    },
  } as unknown as HomeAssistant;

  it('waits for the controller to supply the trigger label', async () => {
    const el = await fixture<LitterRobotControlsEntity>(
      html`<litter-robot-controls-entity
        .hass=${hass}
      ></litter-robot-controls-entity>`,
    );
    await el.updateComplete;

    expect(el.shadowRoot?.querySelector('.controls-menu-trigger')).to.be.null;
  });

  it('offers the device controls from the more button', async () => {
    const el = await fixture<LitterRobotControlsEntity>(
      html`<litter-robot-controls-entity
        .label=${controlsLabel('Laundry')}
      ></litter-robot-controls-entity>`,
    );
    const trigger = el.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
    expect(trigger.getAttribute('aria-label')).to.equal(
      'Device controls for Laundry',
    );
    expect(trigger.getAttribute('aria-expanded')).to.equal('false');
    expect(el.shadowRoot!.querySelector('.controls-view')).to.be.null;
    const requested = new Promise<void>((resolve) =>
      el.addEventListener('open-controls', () => resolve(), { once: true }),
    );
    trigger.click();
    await requested;
  });

  it('renders the rows in a labelled settings view with a close button', async () => {
    const duty = {
      name: 'Laundry',
      globe_light: 'select.globe',
      globe_brightness: 'number.globe_b',
      brightness_level: 'number.panel_b',
      cycle_delay: 'number.cycle',
      panel_lockout: 'switch.panel_lockout',
    };
    const el = await fixture<LitterRobotControlsEntity>(
      html`<litter-robot-controls-entity
        panel
        .hass=${hass}
        .duty=${duty}
        .controls=${deviceControls(duty, hass.states)}
      ></litter-robot-controls-entity>`,
    );
    const section = el.shadowRoot!.querySelector('section')!;
    expect(section.getAttribute('aria-label')).to.equal(
      'Device controls for Laundry',
    );
    expect(section.querySelector('h2')?.textContent).to.equal(
      'Device controls',
    );
    expect(
      Array.from(
        section.querySelectorAll('litter-robot-controls-entity-row'),
        (row) => row.entity,
      ),
    ).to.deep.equal([
      'number.cycle',
      'select.globe',
      'number.globe_b',
      'number.panel_b',
      'switch.panel_lockout',
    ]);
    const requested = new Promise<void>((resolve) =>
      el.addEventListener('close-controls', () => resolve(), { once: true }),
    );
    section.querySelector<HTMLButtonElement>('button')!.click();
    await requested;
  });

  it('shows the header material while rows are scrolled and clears it at the top', async () => {
    const el = await fixture<LitterRobotControlsEntity>(
      html`<litter-robot-controls-entity
        panel
        .hass=${hass}
      ></litter-robot-controls-entity>`,
    );
    const view = el.shadowRoot!.querySelector('.controls-view')!;
    const rows = view.querySelector<HTMLElement>('.controls-rows')!;
    expect(view.hasAttribute('data-scrolled')).to.be.false;
    for (const offset of [24, 0, -2]) {
      rows.scrollTop = offset;
      rows.dispatchEvent(new Event('scroll'));
      expect(view.hasAttribute('data-scrolled')).to.equal(offset > 0);
    }
  });
});
