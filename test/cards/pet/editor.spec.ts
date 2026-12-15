import { LitterRobotPetCardEditor } from '@cards/pet/editor';
import type { ConfigChangedEvent } from '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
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

    it('lets the list be hidden only with a graph', () => {
      const data = (config: PetConfig) => {
        editor.setConfig(config);
        return editor['_form']().data;
      };
      expect(data({}).show_pets).to.be.true;
      expect(data({ show_pets: false, weight: off, visits: off }).show_pets).to
        .be.true;
      expect(data({ show_pets: false }).show_pets).to.be.false;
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
    /** Fires a value-changed and returns the config the editor emitted. */
    const emit = (value: PetConfig): PetConfig => {
      editor['_save'](value);
      return savedConfig();
    };

    it('should drop empty and default values', () => {
      expect(
        emit({
          title: 'The Cats',
          pets: [],
          show_pets: true,
          weight: { days_to_show: GRAPH_DEFAULTS.weight.days_to_show },
          visits: { presentation: 'trend' },
        }),
      ).to.deep.equal({ title: 'The Cats' });
    });

    it('restores the pet list when the last graph is switched off', () => {
      expect(
        emit({ show_pets: false, weight: off, visits: off }),
      ).to.deep.equal({ weight: off, visits: off });
    });

    it('should keep meaningful values', () => {
      expect(
        emit({
          pets: ['pet-1'],
          show_pets: false,
          visits: { presentation: 'trend' },
        }),
      ).to.deep.equal({
        pets: ['pet-1'],
        show_pets: false,
      });
    });
  });
});
