import { LitterRobotPetCardEditor } from '@cards/pet/editor';
import type { ConfigChangedEvent } from '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { mountEditor } from '@test/helpers/editor';
import { household } from '@test/helpers/registries';
import { GRAPH_DEFAULTS, type PetConfig } from '@type/config';
import { nothing, type TemplateResult } from 'lit';
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';

describe('pet/editor.ts', () => {
  let editor: LitterRobotPetCardEditor;
  let dispatchStub: MockInstance<HTMLElement['dispatchEvent']>;
  const off = { presentation: 'off' } as const;
  const savedConfig = () =>
    (
      dispatchStub.mock.lastCall![0] as CustomEvent<
        ConfigChangedEvent<PetConfig>
      >
    ).detail.config;

  const renderedSchema = async (config: PetConfig): Promise<string[]> => {
    editor.setConfig(config);
    const el = await fixture(editor.render() as TemplateResult);
    return Array.from(
      el.querySelectorAll<HTMLElement>('[data-field], [data-section]'),
      (node) => (node.dataset['field'] ?? node.dataset['section'])!,
    );
  };

  beforeEach(() => {
    if (!customElements.get('litter-robot-pet-card-editor')) {
      customElements.define(
        'litter-robot-pet-card-editor',
        LitterRobotPetCardEditor,
      );
    }

    editor = new LitterRobotPetCardEditor();
    dispatchStub = vi.spyOn(editor, 'dispatchEvent').mockReturnValue(true);
    editor.hass = {
      connection: { subscribeMessage: () => Promise.resolve(() => {}) },
      localize: (key: string) => key,
      states: {},
      entities: {},
      devices: {},
    } as unknown as HomeAssistant;
  });

  describe('render', () => {
    it('should render nothing until a config is set', () => {
      expect(editor.render()).to.equal(nothing);
    });

    it('should offer each graph section\u2019s options only once it is shown', async () => {
      editor.hass = {
        ...editor.hass,
        ...household({}, [{ id: 'zoe', name: 'Zoe', weight: 'sensor.scale' }]),
      };
      expect(await renderedSchema({ weight: off, visits: off })).to.deep.equal([
        'title',
        'pets',
        'weight',
        'presentation',
        'visits',
        'presentation',
      ]);

      expect(await renderedSchema({})).to.deep.equal([
        'title',
        'pets',
        'show_pets',
        'weight',
        'presentation',
        'entities',
        'collapsed',
        'visits',
        'presentation',
        'entities',
        'collapsed',
      ]);

      const withGraphs = await renderedSchema({
        weight: { presentation: 'statistics' },
      });
      expect(withGraphs).to.include.members([
        'show_pets',
        'weight',
        'visits',
        'entities',
        'days_to_show',
      ]);
    });

    it('offers every pet’s sensors but follows the selected pets by default', async () => {
      editor.hass = {
        ...editor.hass,
        ...household({}, [
          {
            id: 'bo',
            name: 'Bo',
            weight: 'sensor.bo_weight',
            visits: 'sensor.bo_visits',
          },
          {
            id: 'ada',
            name: 'Ada',
            weight: 'sensor.ada_weight',
            visits: 'sensor.ada_visits',
          },
        ]),
      };
      editor.setConfig({
        pets: ['ada'],
        weight: { presentation: 'trend' },
        visits: { presentation: 'history' },
      });
      const el = await fixture(editor.render() as TemplateResult);
      for (const metric of ['weight', 'visits']) {
        const field = el.querySelector(
          `[data-section="${metric}"] [data-field="entities"]`,
        )!;
        expect(field.querySelector('ha-form')).toHaveProperty(
          'schema.0.selector.entity.include_entities',
          [`sensor.ada_${metric}`, `sensor.bo_${metric}`],
        );
        expect(field.textContent).toContain('Leave empty to follow Ada.');
      }
    });

    it('only offers to hide the list when the selected pets can supply a graph', async () => {
      editor.hass = {
        ...editor.hass,
        ...household({}, [
          { id: 'ada', name: 'Ada', weight: 'sensor.ada_weight' },
          { id: 'bo', name: 'Bo', visits: 'sensor.bo_visits' },
        ]),
      };
      const visits = { presentation: 'trend' } as const;
      expect(
        await renderedSchema({ pets: ['ada'], weight: off, visits }),
      ).not.to.include('show_pets');
      expect(
        await renderedSchema({ pets: ['bo'], weight: off, visits }),
      ).to.include('show_pets');
      expect(
        await renderedSchema({
          pets: ['ada'],
          weight: off,
          visits: { ...visits, entities: ['sensor.other'] },
        }),
      ).to.include('show_pets');
    });
  });

  it('offers the household\u2019s pets by name, never the robots', async () => {
    editor.hass = {
      ...editor.hass,
      entities: {
        'sensor.zoe_visits': {
          entity_id: 'sensor.zoe_visits',
          device_id: 'pet-zoe',
          platform: 'litterrobot',
          translation_key: 'visits_today',
        },
        'vacuum.lr': {
          entity_id: 'vacuum.lr',
          device_id: 'robot-1',
          platform: 'litterrobot',
          translation_key: 'litter_box',
        },
      },
      devices: {
        'pet-zoe': { id: 'pet-zoe', name: 'Zoe' },
        'robot-1': { id: 'robot-1', name: 'Litter-Robot 5' },
      },
    } as unknown as HomeAssistant;
    // a robot chosen with the old device picker can still be unticked
    editor.setConfig({ pets: ['robot-1'] });
    const el = await fixture(editor.render() as TemplateResult);
    expect(el.querySelector('[data-field="pets"] ha-form')).toHaveProperty(
      'schema.0.selector.select.options',
      [
        { value: 'pet-zoe', label: 'Zoe' },
        { value: 'robot-1', label: 'Litter-Robot 5 (not a pet)' },
      ],
    );
  });

  describe('config changes', () => {
    it('clears a pet selection and drops the display defaults', async () => {
      editor.setConfig({
        title: 'The Cats',
        pets: ['pet-1'],
        show_pets: true,
        weight: { days_to_show: GRAPH_DEFAULTS.weight.days_to_show },
        visits: { presentation: 'trend' },
      });
      const change = await mountEditor(editor);
      await change('pets', []);
      expect(savedConfig()).to.deep.equal({ title: 'The Cats' });
      await change('pets', ['pet-1']);
      expect(savedConfig()).to.deep.equal({
        title: 'The Cats',
        pets: ['pet-1'],
      });
    });

    it('keeps the list preference while the last graph is off', async () => {
      editor.hass = {
        ...editor.hass,
        ...household({}, [
          { id: 'ada', name: 'Ada', weight: 'sensor.ada_weight' },
        ]),
      };
      const config = { pets: ['ada'], visits: off };
      editor.setConfig(config);
      const change = await mountEditor(editor);
      const toggle = () =>
        editor.shadowRoot!.querySelector<HTMLInputElement>(
          '[data-field="show_pets"] input',
        );
      expect(toggle()?.checked).to.be.true;
      await change('show_pets', false);
      expect(savedConfig()).to.deep.equal({ ...config, show_pets: false });
      expect(toggle()?.checked).to.be.false;
      await change('presentation', 'off', 'weight');
      expect(savedConfig()).to.deep.equal({
        ...config,
        show_pets: false,
        weight: off,
      });
      expect(toggle()).to.be.null;
      editor.setConfig(savedConfig());
      await change('presentation', 'trend', 'weight');
      expect(toggle()?.checked).to.be.false;
      expect(savedConfig()).to.deep.equal({ ...config, show_pets: false });
    });

    it('changes only the selected graph and leaves the original sensors in order', async () => {
      const weight = Object.freeze({ entities: ['sensor.bo', 'sensor.ada'] });
      const config = {
        weight,
        visits: { collapsed: true },
        grid_options: { columns: 9 },
      };
      editor.setConfig(config);
      const change = await mountEditor(editor);
      await change('collapsed', true, 'weight');
      expect(savedConfig()).to.deep.equal({
        ...config,
        weight: { ...weight, collapsed: true },
      });
      await change('entities', undefined, 'weight');
      expect(savedConfig()).to.deep.equal({
        ...config,
        weight: { collapsed: true },
      });
      expect(weight.entities).to.deep.equal(['sensor.bo', 'sensor.ada']);
    });
  });
});
