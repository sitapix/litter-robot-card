import { LitterRobotPetCardEditor } from '@cards/pet/editor';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { GRAPH_DEFAULTS, type PetConfig } from '@type/config';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

/** Collects schema names, descending into nested (expandable) sections. */
const schemaNames = (schema: HaFormSchema[] = []): string[] =>
  schema.flatMap((entry) => {
    const nested = (entry as { schema?: HaFormSchema[] }).schema;
    return [entry.name, ...(nested ? schemaNames(nested) : [])];
  });

describe('pet/editor.ts', () => {
  let editor: LitterRobotPetCardEditor;
  let dispatchStub: sinon.SinonStub;

  /** Renders the editor and reads the schema off the rendered ha-form. */
  const renderedSchema = async (config: PetConfig): Promise<string[]> => {
    editor.setConfig(config);
    const el = await fixture(editor.render() as TemplateResult);
    return schemaNames((el as unknown as { schema: HaFormSchema[] }).schema);
  };

  beforeEach(() => {
    if (!customElements.get('litter-robot-pet-card-editor')) {
      customElements.define(
        'litter-robot-pet-card-editor',
        LitterRobotPetCardEditor,
      );
    }

    editor = new LitterRobotPetCardEditor();
    dispatchStub = stub(editor, 'dispatchEvent');
    editor.hass = {
      connection: { subscribeMessage: () => Promise.resolve(() => {}) },
      localize: (key: string) => key,
      states: {},
      entities: {},
      devices: {},
    } as unknown as HomeAssistant;
  });

  afterEach(() => {
    dispatchStub.restore();
  });

  describe('render', () => {
    it('should render nothing until a config is set', () => {
      expect(editor.render()).to.equal(nothing);
    });

    it('should offer each graph section\u2019s options only once it is shown', async () => {
      expect(await renderedSchema({})).to.deep.equal([
        'title',
        'pets',
        'show_pets',
        'weight',
        'presentation',
        'visits',
        'presentation',
      ]);

      const withGraphs = await renderedSchema({
        weight: { presentation: 'statistics' },
      });
      expect(withGraphs).to.include.members([
        'weight',
        'visits',
        'entities',
        'days_to_show',
      ]);
    });

    it('shows the pets list switch on until it is turned off', async () => {
      const data = async (config: PetConfig) => {
        editor.setConfig(config);
        const el = await fixture(editor.render() as TemplateResult);
        return (el as unknown as { data: PetConfig }).data;
      };
      expect((await data({})).show_pets).to.be.true;
      expect((await data({ show_pets: false })).show_pets).to.be.false;
    });
  });

  it('offers the household\u2019s pets by name, never the robots', () => {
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
    expect(editor['_petOptions']()).to.deep.equal([
      { value: 'pet-zoe', label: 'Zoe' },
      { value: 'robot-1', label: 'Litter-Robot 5 (not a pet)' },
    ]);
  });

  describe('config changes', () => {
    /** Fires a value-changed and returns the config the editor emitted. */
    const emit = (value: PetConfig): PetConfig => {
      editor['_valueChanged'](
        new CustomEvent('value-changed', { detail: { value } }),
      );
      return (dispatchStub.lastCall.args[0] as CustomEvent).detail.config;
    };

    it('should drop empty and default values', () => {
      expect(
        emit({
          title: 'The Cats',
          pets: [],
          show_pets: true,
          weight: { days_to_show: GRAPH_DEFAULTS.weight.days_to_show },
          visits: { presentation: 'off' },
        }),
      ).to.deep.equal({ title: 'The Cats' });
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
        visits: { presentation: 'trend' },
      });
    });
  });
});
