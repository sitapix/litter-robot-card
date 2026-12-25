import { LitterRobotCardEditor } from '@cards/robot/editor';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { Config, SingleConfig } from '@type/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { entityOf, house, type Model, ROBOT } from '../../../demo/house';

describe('robot editor field help', () => {
  let editor: LitterRobotCardEditor;
  const root = () => editor.shadowRoot!;
  const hint = (name: keyof Config) => {
    const field = root().querySelector(`[data-field="${name}"]`);
    const help = field?.querySelector('p');
    const control = field?.querySelector('select, ha-form');
    if (control)
      expect(control.getAttribute('aria-describedby')).to.equal(
        help?.id ?? null,
      );
    return help?.textContent;
  };

  const show = async (model: Model, config: Partial<SingleConfig> = {}) => {
    editor.hass = house({ model, hopper: true }) as unknown as HomeAssistant;
    editor.setConfig({ device_id: ROBOT, ...config });
    await editor.updateComplete;
  };

  const choose = async (name: keyof Config, value: string) => {
    const select = root().querySelector<HTMLSelectElement>(
      `[data-field="${name}"] select`,
    )!;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await editor.updateComplete;
  };

  beforeEach(async () => {
    if (!customElements.get('litter-robot-card-editor')) {
      customElements.define('litter-robot-card-editor', LitterRobotCardEditor);
    }
    editor = await fixture(
      '<litter-robot-card-editor></litter-robot-card-editor>',
    );
  });

  it('keeps the LR4 drawer explanation when only the picture changes', async () => {
    await show('lr4');
    const automatic = hint('device_id');
    expect(automatic).to.match(
      /LR4 checks the drawer automatically.*no “Mark drawer empty” button/,
    );
    expect(hint('artwork')).to.include('Only the picture changes');
    await choose('artwork', 'lr5');
    expect(hint('device_id')).to.equal(
      automatic +
        '\nThe card shows a Litter-Robot 5 with controls for a Litter-Robot 4.',
    );
    await choose('picture', 'none');
    expect(hint('device_id')).to.equal(automatic);
    expect(hint('artwork')).to.be.undefined;
  });

  it('lists the actions for the selected robot even when its picture changes', async () => {
    await show('lr4', { device_id: '' });
    expect(hint('device_id')).to.be.undefined;
    await show('lr3', { artwork: 'lr5' });
    expect(hint('device_id')).to.include(
      '“Start cycle” and “Mark drawer empty”',
    );
    const entities = { ...editor.hass.entities };
    delete entities[entityOf('reset_waste_drawer')];
    editor.hass = { ...editor.hass, entities };
    await editor.updateComplete;
    expect(hint('device_id')).to.include('offers “Start cycle” for this robot');

    for (const model of ['lr5', 'lr5-pro'] as const) {
      await show(model, { artwork: 'lr3' });
      expect(hint('device_id')).to.include(
        'offers “Start cycle” for this robot',
      );
    }
  });

  it('shows the alert conditions only for automatic status and saves only overrides', async () => {
    await show('lr4');
    const saved: Config[] = [];
    editor.addEventListener('config-changed', (event) => {
      saved.push((event as CustomEvent<{ config: Config }>).detail.config);
    });
    const automatic = hint('hopper_status');
    expect(automatic).to.match(/refill.*jams.*motor fault.*offline/);
    await choose('hopper_status', 'always');
    expect(hint('hopper_status')).to.be.undefined;
    await choose('hopper_status', 'attention');
    expect(hint('hopper_status')).to.equal(automatic);
    expect(saved).to.deep.equal([
      { device_id: ROBOT, hopper_status: 'always' },
      { device_id: ROBOT },
    ]);
    await show('lr3');
    expect(hint('hopper_status')).to.be.undefined;
  });

  it('does not promise hopper alerts from a connection sensor alone', async () => {
    const home = house({
      model: 'lr4',
      hopper: true,
      states: { hopper_connected: 'on' },
    });
    delete home.entities[entityOf('hopper_status')];
    editor.hass = home as unknown as HomeAssistant;
    editor.setConfig({ device_id: ROBOT });
    await editor.updateComplete;
    expect(hint('hopper_status')).to.include(
      'only the connection. Choose “Always”',
    );
    await choose('hopper_status', 'always');
    expect(hint('hopper_status')).to.be.undefined;
  });

  it('follows the viewer’s language for the help and the button names', async () => {
    await show('lr5');
    editor.hass = { ...editor.hass, language: 'de' };
    await editor.updateComplete;
    await vi.dynamicImportSettled();
    await editor.updateComplete;
    const german = [hint('device_id'), hint('hopper_status')];
    await show('lr5');
    expect(hint('device_id')).to.include('“Start cycle”');
    expect(german[0]).to.include('„Zyklus starten“');
    expect(german[0]).not.to.include('Schublade');
    expect(german[1]).to.include('Motorfehler');
  });
});
