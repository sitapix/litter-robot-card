import { LitterRobotCardEditor } from '@cards/robot/editor';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { DEFAULT_STATS, GRAPH_DEFAULTS, type Config } from '@type/config';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

/** Collects schema names, descending into nested (expandable) sections. */
const schemaNames = (schema: HaFormSchema[] = []): string[] =>
  schema.flatMap((entry) => {
    const nested = (entry as { schema?: HaFormSchema[] }).schema;
    return [entry.name, ...(nested ? schemaNames(nested) : [])];
  });

/** A section's own fields, by the section's name. */
const sectionFields = (
  schema: HaFormSchema[],
  name: string,
): readonly HaFormSchema[] => {
  const section = schema.find((entry) => entry.name === name);
  return section && 'schema' in section ? section.schema : [];
};

/** The presentation select every graph section opens with. */
const presentationField = {
  name: 'presentation',
  label: 'Display',
  selector: {
    select: {
      options: [
        { value: 'off', label: 'Off' },
        { value: 'trend', label: '7-day trend' },
        { value: 'history', label: 'History graph' },
        { value: 'statistics', label: 'Statistics graph' },
      ],
    },
  },
};

describe('editor.ts', () => {
  let editor: LitterRobotCardEditor;
  let hass: HomeAssistant;
  let dispatchStub: sinon.SinonStub;

  /** Renders the editor for a config and reads the rendered ha-form. */
  const form = async (config: Config) => {
    editor.setConfig(config);
    return fixture<
      HTMLElement & {
        schema: HaFormSchema[];
        data: Config;
        hass: HomeAssistant;
      }
    >(editor.render() as TemplateResult);
  };

  /** Every field name the editor offers for a config. */
  const names = async (config: Config) =>
    schemaNames((await form(config)).schema);

  /** Points the editor at a robot of the given model. */
  const robotModel = (model: string) => {
    editor.hass = {
      ...hass,
      devices: { robot: { model } },
    } as unknown as HomeAssistant;
  };

  beforeEach(() => {
    hass = {
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
      localize: (key: string) => key,
      states: {},
      entities: {},
      devices: {},
    } as unknown as HomeAssistant;

    if (!customElements.get('litter-robot-card-editor')) {
      customElements.define('litter-robot-card-editor', LitterRobotCardEditor);
    }

    editor = new LitterRobotCardEditor();
    dispatchStub = stub(editor, 'dispatchEvent');
    editor.hass = hass;
  });

  afterEach(() => {
    dispatchStub.restore();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(editor).to.be.instanceOf(LitterRobotCardEditor);
    });

    it('should have hass set and config unset until setConfig', () => {
      expect(editor.hass).to.exist;
      expect(editor['_config']).to.be.undefined;
    });
  });

  describe('setConfig', () => {
    it('should set the configuration', () => {
      const testConfig: Config = { device_id: 'lr-1', title: 'My LR' };
      editor.setConfig(testConfig);
      expect(editor['_config']).to.deep.equal(testConfig);
    });
  });

  describe('render', () => {
    it('should return nothing when hass is not set', () => {
      editor.hass = undefined as unknown as HomeAssistant;
      expect(editor.render()).to.equal(nothing);
    });

    it('should return nothing when config is not set', () => {
      expect(editor.render()).to.equal(nothing);
    });

    it('should render ha-form when both hass and config are set', async () => {
      const el = await form({ device_id: 'lr-1' });
      expect(el.outerHTML).to.equal('<ha-form></ha-form>');
    });

    it('should hide the details, stats and graph options on the mini layout', async () => {
      const mini = await names({ device_id: 'lr-1', layout: 'mini' });

      expect(mini).to.not.include.members([
        'details_settings',
        'details',
        'show_pets',
        'stats',
        'weight',
        'visits',
        // tanks are too large for the mini card
        'gauges',
      ]);
      // mini has no picture unless asked, so the color has nothing to act on
      expect(mini).to.not.include('color');
      expect(mini).to.include.members([
        'device_id',
        'layout',
        'picture',
        'levels',
        'hopper_status',
        'actions',
      ]);
    });

    it('offers the ramp choices in Picture for compatible, visible artwork', async () => {
      const offersRamp = async (
        model: string,
        config: Partial<Config> = {},
      ) => {
        robotModel(model);
        const el = await form({ device_id: 'robot', ...config });
        const fields = sectionFields(el.schema, 'picture_settings');
        const ramp = fields.find((entry) => entry.name === 'ramp');
        expect(
          fields.some((entry) => entry.name === 'hopper_artwork'),
        ).to.equal(!!ramp);
        if (ramp) {
          expect(ramp)
            .to.have.nested.property('selector.select.options')
            .that.deep.equals([
              { value: 'none', label: 'Built-in step only' },
              { value: 'match', label: 'Match robot color' },
              { value: 'white', label: 'White ramp' },
              { value: 'black', label: 'Black ramp' },
            ]);
          expect(el.data.ramp).to.equal(config.ramp ?? 'none');
          expect(el.data.hopper_artwork).to.equal('auto');
        }
        return !!ramp;
      };
      for (const model of [
        'Litter-Robot 4',
        'Litter-Robot 5',
        'Litter-Robot 5 Pro',
      ]) {
        expect(await offersRamp(model)).to.be.true;
        expect(await offersRamp(model, { ramp: 'match' })).to.be.true;
      }
      expect(await offersRamp('Litter-Robot 3', { ramp: 'match' })).to.be.false;
      expect(await offersRamp('Litter-Robot Evo')).to.be.false;
      expect(await offersRamp('Whisker')).to.be.false;
      expect(await offersRamp('Litter-Robot 4', { picture: 'none' })).to.be
        .false;
      expect(await offersRamp('Litter-Robot 4', { layout: 'mini' })).to.be
        .false;
      expect(
        await offersRamp('Litter-Robot 4', {
          layout: 'mini',
          ramp: 'black',
          picture: 'small',
        }),
      ).to.be.true;
    });

    it('should hide the color option when the picture is off', async () => {
      const shown = await names({ device_id: 'lr-1', picture: 'none' });

      expect(shown).to.not.include('color');
      // full layout options are still offered
      expect(shown).to.include('stats');
    });

    it('offers the level gauges on the full card only', async () => {
      expect(await names({ device_id: 'lr-1' })).to.include('gauges');
      expect(await names({ device_id: 'lr-1', layout: 'mini' })).to.not.include(
        'gauges',
      );
    });

    it('offers the controls and main button styles only with the action buttons', async () => {
      const offered = async (config: Partial<Config>) => {
        const shown = await names({ device_id: 'lr-1', ...config });
        expect(shown).to.include('actions');
        const styles = ['controls_style', 'button_style'].filter((name) =>
          shown.includes(name),
        );
        // the two come and go together
        expect(styles.length).to.be.oneOf([0, 2]);
        return styles.length === 2;
      };
      expect(await offered({})).to.be.true;
      expect(await offered({ actions: 'hidden' })).to.be.false;
      expect(await offered({ layout: 'mini' })).to.be.false;
      expect(await offered({ layout: 'mini', actions: 'shown' })).to.be.true;
    });

    it('offers mini the thumbnail but never the large picture', async () => {
      const options = async (config: Partial<Config>) => {
        const el = await form({ device_id: 'lr-1', ...config });
        const picture = sectionFields(el.schema, 'picture_settings').find(
          (entry) => entry.name === 'picture',
        );
        return (
          picture as unknown as {
            selector: { select: { options: { value: string }[] } };
          }
        ).selector.select.options.map((option) => option.value);
      };
      expect(await options({})).to.deep.equal([
        'auto',
        'large',
        'small',
        'none',
      ]);
      expect(await options({ layout: 'mini' })).to.deep.equal([
        'auto',
        'small',
        'none',
      ]);
    });

    it('should pass correct props to ha-form', async () => {
      const testConfig: Config = { device_id: 'lr-1', title: 'T' };
      const el = await form(testConfig);
      expect(el.hass).to.deep.equal(hass);
      expect(el.data).to.deep.equal({
        ...testConfig,
        // every choice shows its default until another is chosen
        layout: 'full',
        picture: 'auto',
        picture_side: 'start',
        artwork: 'auto',
        color: 'white',
        ramp: 'none',
        hopper_artwork: 'auto',
        gauges: 'bars',
        levels: 'stacked',
        actions: 'auto',
        controls_style: 'card',
        button_style: 'tinted',
        hopper_status: 'attention',
        details: 'collapsed',
        // and so does every switch
        animate_cleaning: false,
        show_pets: true,
        // the picker shows the default stats until some are chosen
        stats: ['scoops_saved', 'total_cycles', 'status_changed', 'last_seen'],
        weight: { presentation: 'off' },
        visits: { presentation: 'off' },
      });
      expect(el.schema).to.deep.equal([
        {
          name: 'device_id',
          label: 'Litter Robot Device',
          required: true,
          selector: {
            device: {
              filter: { integration: 'litterrobot' },
              entity: { domain: 'vacuum' },
            },
          },
        },
        {
          name: 'content',
          label: 'Content',
          type: 'expandable',
          flatten: true,
          icon: 'mdi:text-short',
          schema: [
            {
              name: 'title',
              label: 'Card Title',
              required: false,
              selector: { text: {} },
            },
            {
              name: 'cleaning_entity',
              label: 'Needs-cleaning entity',
              selector: {
                entity: {
                  filter: {
                    domain: [
                      'input_boolean',
                      'alert',
                      'binary_sensor',
                      'switch',
                    ],
                  },
                },
              },
            },
            {
              name: 'layout',
              label: 'Layout',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'full', label: 'Full' },
                    { value: 'mini', label: 'Mini: name, status and levels' },
                  ],
                },
              },
            },
            {
              name: 'gauges',
              label: 'Level gauges',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'bars', label: 'Bars' },
                    { value: 'tanks', label: 'A globe and a bin' },
                  ],
                },
              },
            },
            {
              name: 'hopper_status',
              label: 'LitterHopper status',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'attention', label: 'When it needs attention' },
                    { value: 'always', label: 'Always' },
                  ],
                },
              },
            },
            {
              name: 'actions',
              label: 'Action buttons',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'auto', label: 'Automatic: hidden on mini' },
                    { value: 'shown', label: 'Shown' },
                    { value: 'hidden', label: 'Hidden' },
                  ],
                },
              },
            },
            {
              name: 'controls_style',
              label: 'Open device controls',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'card', label: 'Over the card' },
                    {
                      value: 'auto',
                      label: 'Automatic: sheet on phones, popover elsewhere',
                    },
                    { value: 'popover', label: 'Popover' },
                    { value: 'sheet', label: 'Sheet' },
                  ],
                },
              },
            },
            {
              name: 'button_style',
              label: 'Main action button',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    {
                      value: 'tinted',
                      label: 'Tinted: coloured label on grey',
                    },
                    { value: 'filled', label: 'Filled: white label on colour' },
                  ],
                },
              },
            },
          ],
        },
        {
          name: 'picture_settings',
          label: 'Robot picture',
          type: 'expandable',
          flatten: true,
          icon: 'mdi:image-outline',
          schema: [
            {
              name: 'picture',
              label: 'Robot picture',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    {
                      value: 'auto',
                      label: 'Automatic: large, or none on mini',
                    },
                    { value: 'large', label: 'Large, down the side' },
                    { value: 'small', label: 'Small, beside the name' },
                    { value: 'none', label: 'None' },
                  ],
                },
              },
            },
            {
              name: 'picture_side',
              label: 'Picture side',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'start', label: 'Left' },
                    { value: 'end', label: 'Right' },
                  ],
                },
              },
            },
            {
              name: 'artwork',
              label: 'Robot shown in the picture',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'auto', label: 'Automatic: this robot' },
                    { value: 'lr3', label: 'Litter-Robot 3' },
                    { value: 'lr4', label: 'Litter-Robot 4' },
                    { value: 'lr5', label: 'Litter-Robot 5' },
                    { value: 'lr5-pro', label: 'Litter-Robot 5 Pro' },
                    { value: 'lre', label: 'Litter-Robot Evo' },
                  ],
                },
              },
            },
            {
              name: 'color',
              label: 'Robot color',
              selector: {
                select: {
                  options: [
                    { value: 'white', label: 'White' },
                    { value: 'black', label: 'Black' },
                  ],
                },
              },
            },
          ],
        },
        {
          name: 'details_settings',
          label: 'Details',
          type: 'expandable',
          flatten: true,
          icon: 'mdi:chevron-down-circle-outline',
          schema: [
            {
              name: 'details',
              label: 'Details',
              selector: {
                select: {
                  mode: 'dropdown',
                  options: [
                    { value: 'collapsed', label: 'Start closed' },
                    { value: 'expanded', label: 'Start open' },
                  ],
                },
              },
            },
            {
              name: 'show_pets',
              label: 'Show pets',
              selector: { boolean: {} },
            },
            {
              name: 'stats',
              label: 'Stats',
              selector: {
                select: {
                  options: [
                    { value: 'scoops_saved', label: 'Scoops saved' },
                    { value: 'total_cycles', label: 'Total cycles' },
                    { value: 'status_changed', label: 'Status last changed' },
                    { value: 'last_seen', label: 'Last seen' },
                    { value: 'pet_weight', label: 'Pet weight' },
                    { value: 'status', label: 'Status' },
                    { value: 'litter_level', label: 'Litter level' },
                    { value: 'waste_drawer', label: 'Waste drawer' },
                    { value: 'hopper_status', label: 'Hopper status' },
                    { value: 'hopper_connected', label: 'Hopper connected' },
                  ],
                  multiple: true,
                },
              },
            },
          ],
        },
        {
          name: 'weight',
          label: 'Weight history',
          type: 'expandable',
          icon: 'mdi:weight',
          schema: [presentationField],
        },
        {
          name: 'visits',
          label: 'Visit history',
          type: 'expandable',
          icon: 'mdi:paw',
          schema: [presentationField],
        },
      ]);
    });
  });

  describe('graph sections', () => {
    /** The field names of one graph section for a config. */
    const graphFields = async (config: Config, metric: 'weight' | 'visits') =>
      sectionFields((await form(config)).schema, metric).map(
        (entry) => entry.name,
      );

    it('should swap in statistics fields when the weight shows statistics', async () => {
      expect(
        await graphFields(
          { device_id: 'lr-1', weight: { presentation: 'statistics' } },
          'weight',
        ),
      ).to.deep.equal([
        'presentation',
        'entities',
        'collapsed',
        'days_to_show',
        'period',
        'stat_types',
        'chart_type',
        'hide_names',
      ]);
    });

    it('should swap in history fields when the visits show history', async () => {
      expect(
        await graphFields(
          { device_id: 'lr-1', visits: { presentation: 'history' } },
          'visits',
        ),
      ).to.deep.equal([
        'presentation',
        'entities',
        'collapsed',
        'hours_to_show',
        'hide_names',
        'whole_numbers',
      ]);
    });

    it('offers the entities and collapsed choice for the trend', async () => {
      expect(
        await graphFields(
          { device_id: 'lr-1', weight: { presentation: 'trend' } },
          'weight',
        ),
      ).to.deep.equal(['presentation', 'entities', 'collapsed']);
    });

    it('only offers the display choice while visit history is off', async () => {
      expect(await graphFields({ device_id: 'lr-1' }, 'visits')).to.deep.equal([
        'presentation',
      ]);
    });
  });

  describe('form behavior', () => {
    it('should compute labels from schema', async () => {
      const el = await form({ device_id: 'lr-1' });
      const computeLabel = (
        el as unknown as { computeLabel: (s: { label?: string }) => string }
      ).computeLabel;
      expect(computeLabel({ label: 'X' })).to.equal('X');
    });
  });

  describe('_valueChanged', () => {
    const fireValueChanged = (value: Config): Config => {
      editor['_valueChanged'](
        new CustomEvent('value-changed', { detail: { value } }),
      );
      return dispatchStub.lastCall.args[0].detail.config as Config;
    };

    it('should fire config-changed with updated config', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const next: Config = { device_id: 'lr-1', title: 'Updated' };
      editor['_valueChanged'](
        new CustomEvent('value-changed', { detail: { value: next } }),
      );
      expect(dispatchStub.calledOnce).to.be.true;
      expect(dispatchStub.firstCall.args[0].type).to.equal('config-changed');
      expect(dispatchStub.firstCall.args[0].detail.config).to.deep.equal(next);
    });

    it('saves the form unchanged as only what was chosen', async () => {
      for (const config of [
        { device_id: 'r' },
        { device_id: 'r', layout: 'mini', picture: 'small' },
        {
          device_id: 'r',
          picture_side: 'end',
          gauges: 'tanks',
          details: 'expanded',
          show_pets: false,
          stats: [],
          weight: { presentation: 'trend' },
        },
      ] as Config[]) {
        const el = await form(structuredClone(config));
        // the form fills in every default; none of them is written back
        expect(fireValueChanged(structuredClone(el.data))).to.deep.equal(
          config,
        );
      }
    });

    it('offers the cleaning animation only for a standard Litter-Robot 5 on the full card', async () => {
      const offered = async (model: string, config: Partial<Config> = {}) => {
        robotModel(model);
        const shown = await names({ device_id: 'robot', ...config });
        // the choice that brings the picture back is always there
        expect(shown).to.include('picture');
        return shown.includes('animate_cleaning');
      };
      expect(await offered('Litter-Robot 5')).to.be.true;
      expect(await offered('Litter-Robot 5', { picture: 'small' })).to.be.true;
      expect(await offered('Litter-Robot 5 Pro')).to.be.false;
      expect(await offered('Litter-Robot 4')).to.be.false;
      expect(await offered('Litter-Robot 5', { picture: 'none' })).to.be.false;
      expect(
        await offered('Litter-Robot 5', { layout: 'mini', picture: 'small' }),
      ).to.be.false;
    });

    it('saves the cleaning animation only when it is on', () => {
      editor.setConfig({ device_id: 'r' });
      expect(
        fireValueChanged({ device_id: 'r', animate_cleaning: true })
          .animate_cleaning,
      ).to.be.true;
      expect(
        fireValueChanged({ device_id: 'r', animate_cleaning: false }),
      ).to.not.have.property('animate_cleaning');
    });

    it('saves the pets list only when it is hidden', () => {
      editor.setConfig({ device_id: 'r' });
      expect(fireValueChanged({ device_id: 'r', show_pets: false }).show_pets)
        .to.be.false;
      expect(
        fireValueChanged({ device_id: 'r', show_pets: true }),
      ).to.not.have.property('show_pets');
    });

    it('writes the details, gauges, actions and hopper status only when they differ', () => {
      editor.setConfig({ device_id: 'r' });
      const chosen: Partial<Config> = {
        details: 'expanded',
        gauges: 'tanks',
        actions: 'hidden',
        hopper_status: 'always',
      };
      expect(fireValueChanged({ device_id: 'r', ...chosen })).to.deep.equal({
        device_id: 'r',
        ...chosen,
      });
      expect(
        fireValueChanged({
          device_id: 'r',
          details: 'collapsed',
          gauges: 'bars',
          actions: 'auto',
          hopper_status: 'attention',
        }),
      ).to.deep.equal({ device_id: 'r' });
    });

    it('saves the enabled trend independently and drops the default Off choice', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const saved = fireValueChanged({
        device_id: 'lr-1',
        weight: { presentation: 'trend' },
        visits: { presentation: 'off' },
      });
      expect(saved.weight).to.deep.equal({ presentation: 'trend' });
      expect(saved.visits).to.be.undefined;
      const off = fireValueChanged({
        ...saved,
        weight: { presentation: 'off' },
      });
      expect(off.weight).to.be.undefined;
    });

    it('should drop an empty weight object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { entities: [], hours_to_show: undefined },
      });
      expect(config.weight).to.be.undefined;
    });

    it('should drop the default hours_to_show but keep the display and entities', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: {
          presentation: 'trend',
          entities: ['sensor.pet_weight'],
          hours_to_show: GRAPH_DEFAULTS.weight.hours_to_show,
        },
      });
      expect(config.weight).to.deep.equal({
        presentation: 'trend',
        entities: ['sensor.pet_weight'],
      });
    });

    it('should drop hide_names and whole_numbers when false', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { hours_to_show: 48, hide_names: false },
        visits: { whole_numbers: false },
      });
      expect(config.weight).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.be.undefined;
    });

    it('should keep hide_names and whole_numbers when true', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { hide_names: true },
        visits: { whole_numbers: true },
      });
      expect(config.weight).to.deep.equal({ hide_names: true });
      expect(config.visits).to.deep.equal({ whole_numbers: true });
    });

    it('should keep a non-default hours_to_show', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { hours_to_show: 48 },
      });
      expect(config.weight).to.deep.equal({ hours_to_show: 48 });
    });

    it('should keep statistics options and the statistics presentation', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: {
          presentation: 'statistics',
          days_to_show: 60,
          period: 'week',
          stat_types: ['mean', 'max'],
          chart_type: 'bar',
        },
      });
      expect(config.weight).to.deep.equal({
        presentation: 'statistics',
        days_to_show: 60,
        period: 'week',
        stat_types: ['mean', 'max'],
        chart_type: 'bar',
      });
    });

    it('should drop default statistics values and keep the history presentation', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: {
          presentation: 'history',
          days_to_show: 30,
          period: 'day',
          stat_types: [],
          chart_type: 'line',
        },
      });
      expect(config.weight).to.deep.equal({ presentation: 'history' });
    });

    it('keeps Automatic when it is chosen for the weight graph period', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { presentation: 'statistics', period: 'auto' },
      });
      expect(config.weight?.period).to.equal('auto');
    });

    it('does not write out the default stats, and keeps an empty list', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({ device_id: 'lr-1', stats: [...DEFAULT_STATS] })
          .stats,
      ).to.be.undefined;
      expect(
        fireValueChanged({ device_id: 'lr-1', stats: [] }).stats,
      ).to.deep.equal([]);
      expect(
        fireValueChanged({ device_id: 'lr-1', stats: ['status'] }).stats,
      ).to.deep.equal(['status']);
    });

    it('should drop an empty visits object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: { entities: [], days_to_show: undefined },
      });
      expect(config.visits).to.be.undefined;
    });

    it('should drop the visits defaults but keep the display and entities', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: {
          presentation: 'trend',
          entities: ['sensor.ellie_visits_today'],
          days_to_show: 30,
          period: 'day',
          chart_type: 'bar-stack',
          stat_types: ['change'],
        },
      });
      expect(config.visits).to.deep.equal({
        presentation: 'trend',
        entities: ['sensor.ellie_visits_today'],
      });
    });

    it('should drop default weight stat_types', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: {
          days_to_show: 60,
          stat_types: ['mean', 'max', 'min'],
        },
      });
      expect(config.weight).to.deep.equal({ days_to_show: 60 });
    });

    it('should keep non-default visits options', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: {
          presentation: 'history',
          hours_to_show: 48,
          stat_types: ['sum'],
          chart_type: 'line',
        },
      });
      expect(config.visits).to.deep.equal({
        presentation: 'history',
        hours_to_show: 48,
        stat_types: ['sum'],
        chart_type: 'line',
      });
    });

    it('should drop collapsed when false', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { hours_to_show: 48, collapsed: false },
        visits: { days_to_show: 14, collapsed: false },
      });
      expect(config.weight).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.deep.equal({ days_to_show: 14 });
    });

    it('should keep collapsed when true', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { collapsed: true },
        visits: { collapsed: true },
      });
      expect(config.weight).to.deep.equal({ collapsed: true });
      expect(config.visits).to.deep.equal({ collapsed: true });
    });

    it('should clean weight and visits independently', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { hours_to_show: 48 },
        visits: { entities: [] },
      });
      expect(config.weight).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.be.undefined;
    });

    it('offers the options of the robot the picture shows', async () => {
      robotModel('Litter-Robot 3');
      // its own picture has no accessories and no cleaning clip
      const own = await names({ device_id: 'robot' });
      expect(own).to.include('artwork');
      expect(own).to.not.include.members(['ramp', 'animate_cleaning']);
      expect(
        await names({ device_id: 'robot', artwork: 'lr5' }),
      ).to.include.members(['hopper_artwork', 'ramp', 'animate_cleaning']);
      const four = await names({ device_id: 'robot', artwork: 'lr4' });
      expect(four).to.include('ramp');
      expect(four).to.not.include('animate_cleaning');
      // nothing to choose once the picture is off
      expect(
        await names({ device_id: 'robot', artwork: 'lr5', picture: 'none' }),
      ).to.not.include('artwork');
    });

    it('offers the picture side for the large picture only and writes only what differs', async () => {
      // the full card's picture is large unless told, so it has a side
      expect(await names({ device_id: 'lr-1' })).to.include.members([
        'picture',
        'picture_side',
      ]);
      expect(await names({ device_id: 'lr-1', picture: 'large' })).to.include(
        'picture_side',
      );
      for (const config of [
        { picture: 'small' },
        { picture: 'none' },
        { layout: 'mini' },
        // mini draws a large picture as the thumbnail
        { layout: 'mini', picture: 'large' },
      ] as Partial<Config>[]) {
        const shown = await names({ device_id: 'lr-1', ...config });
        expect(shown).to.include('picture');
        expect(shown).to.not.include('picture_side');
      }
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({
          device_id: 'lr-1',
          picture: 'auto',
          picture_side: 'start',
        }),
      ).to.not.have.any.keys('picture', 'picture_side');
      expect(
        fireValueChanged({ device_id: 'lr-1', picture_side: 'end' })
          .picture_side,
      ).to.equal('end');
      for (const picture of ['large', 'small', 'none'] as const) {
        expect(
          fireValueChanged({ device_id: 'lr-1', picture }).picture,
        ).to.equal(picture);
      }
    });

    it('writes a chosen picture and drops the automatic default', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({ device_id: 'lr-1', artwork: 'lr5' }).artwork,
      ).to.equal('lr5');
      expect(
        fireValueChanged({ device_id: 'lr-1', artwork: 'auto' }),
      ).not.to.have.property('artwork');
    });

    it('writes explicit hopper appearance and drops the automatic default', () => {
      editor.setConfig({ device_id: 'lr-1' });
      for (const choice of ['none', 'installed'] as const) {
        expect(
          fireValueChanged({ device_id: 'lr-1', hopper_artwork: choice })
            .hopper_artwork,
        ).to.equal(choice);
      }
      expect(
        fireValueChanged({ device_id: 'lr-1', hopper_artwork: 'auto' }),
      ).not.to.have.property('hopper_artwork');
    });

    it('writes the main button style only when it is not tinted', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({ device_id: 'lr-1', button_style: 'filled' })
          .button_style,
      ).to.equal('filled');
      expect(
        fireValueChanged({ device_id: 'lr-1', button_style: 'tinted' }),
      ).not.to.have.property('button_style');
    });

    it('writes where the controls open only when it is not over the card', () => {
      editor.setConfig({ device_id: 'lr-1' });
      for (const choice of ['auto', 'popover', 'sheet'] as const) {
        expect(
          fireValueChanged({ device_id: 'lr-1', controls_style: choice })
            .controls_style,
        ).to.equal(choice);
      }
      expect(
        fireValueChanged({ device_id: 'lr-1', controls_style: 'card' }),
      ).not.to.have.property('controls_style');
    });

    it('offers the levels choice on the mini card without a picture, and leaves out stacked', async () => {
      const offered = async (config: Partial<Config>) => {
        const el = await form({ device_id: 'lr-1', ...config });
        return sectionFields(el.schema, 'content').some(
          (entry) => entry.name === 'levels',
        );
      };
      expect(await offered({ layout: 'mini' })).to.be.true;
      expect(await offered({})).to.be.false;
      expect(await offered({ layout: 'mini', picture: 'small' })).to.be.false;

      const mini = { device_id: 'lr-1', layout: 'mini' } as const;
      editor.setConfig(mini);
      expect(
        fireValueChanged({ ...mini, levels: 'side_by_side' }),
      ).to.deep.equal({ ...mini, levels: 'side_by_side' });
      expect(fireValueChanged({ ...mini, levels: 'stacked' })).to.deep.equal(
        mini,
      );
    });

    it('saves each ramp choice independently of the robot color, and leaves out none', () => {
      const robot = { device_id: 'lr-1', color: 'black' } as const;
      editor.setConfig(robot);
      for (const ramp of ['match', 'white', 'black'] as const) {
        expect(fireValueChanged({ ...robot, ramp })).to.deep.equal({
          ...robot,
          ramp,
        });
      }
      expect(fireValueChanged({ ...robot, ramp: 'none' })).to.deep.equal(robot);
    });

    it('should drop the default color and the full layout', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        color: 'white',
        layout: 'full',
      });
      expect(config.color).to.be.undefined;
      expect(config.layout).to.be.undefined;
    });

    it('should keep the mini layout', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({ device_id: 'lr-1', layout: 'mini' });
      expect(config.layout).to.equal('mini');
    });
  });
});
