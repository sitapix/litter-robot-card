import { LitterRobotCardEditor } from '@cards/robot/editor';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import {
  DEFAULT_COLOR,
  DEFAULT_WEIGHT_HOURS_TO_SHOW,
  type Config,
} from '@type/config';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

/** Collects schema names, descending into nested (expandable) sections. */
const schemaNames = (schema: HaFormSchema[] = []): string[] =>
  schema.flatMap((entry) => {
    const nested = (entry as { schema?: HaFormSchema[] }).schema;
    return [entry.name, ...(nested ? schemaNames(nested) : [])];
  });

describe('editor.ts', () => {
  let editor: LitterRobotCardEditor;
  let hass: HomeAssistant;
  let dispatchStub: sinon.SinonStub;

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
      editor.setConfig({ device_id: 'lr-1' });
      const el = await fixture(editor.render() as TemplateResult);
      expect(el.outerHTML).to.equal('<ha-form></ha-form>');
    });

    it('should hide graph and footer options when mini is enabled', async () => {
      editor.setConfig({ device_id: 'lr-1', mini: true });
      const el = await fixture(editor.render() as TemplateResult);
      const names = schemaNames(
        (el as HTMLElement & { schema: HaFormSchema[] }).schema,
      );

      expect(names).to.not.include('chonk');
      expect(names).to.not.include('visits');
      expect(names).to.not.include('footer');
      // mini drops the robot photo, so the color picker has nothing to act on
      expect(names).to.not.include('color');
      expect(names).to.include('features');
      expect(names).to.include('device_id');
    });

    it('shows the ramp switch only for a supported device with a visible photo', async () => {
      const offersRamp = async (
        model: string,
        config: Partial<Config> = {},
      ) => {
        editor.hass = {
          ...hass,
          devices: { robot: { model } },
        } as unknown as HomeAssistant;
        editor.setConfig({ device_id: 'robot', ...config });
        const form = await fixture<HTMLElement & { schema: HaFormSchema[] }>(
          editor.render() as TemplateResult,
        );
        const names = schemaNames(form.schema);
        expect(names.includes('hopper_artwork')).to.equal(
          names.includes('show_ramp'),
        );
        if (names.includes('hopper_artwork'))
          expect(
            (form as unknown as { data: Config }).data.hopper_artwork,
          ).to.equal('auto');
        return names.includes('show_ramp');
      };
      for (const model of [
        'Litter-Robot 4',
        'Litter-Robot 5',
        'Litter-Robot 5 Pro',
      ]) {
        expect(await offersRamp(model)).to.be.true;
      }
      expect(await offersRamp('Litter-Robot 3')).to.be.false;
      expect(await offersRamp('Litter-Robot Evo')).to.be.false;
      expect(await offersRamp('Whisker')).to.be.false;
      expect(await offersRamp('Litter-Robot 4', { features: ['hide_image'] }))
        .to.be.false;
      expect(await offersRamp('Litter-Robot 4', { mini: true })).to.be.false;
      expect(
        await offersRamp('Litter-Robot 4', {
          mini: true,
          features: ['mini_image'],
        }),
      ).to.be.true;
    });

    it('should hide the color option when hide_image drops the photo', async () => {
      editor.setConfig({ device_id: 'lr-1', features: ['hide_image'] });
      const el = await fixture(editor.render() as TemplateResult);
      const names = schemaNames(
        (el as HTMLElement & { schema: HaFormSchema[] }).schema,
      );

      expect(names).to.not.include('color');
      // full layout options are still offered
      expect(names).to.include('footer');
    });

    it('should pass correct props to ha-form', async () => {
      const testConfig: Config = { device_id: 'lr-1', title: 'T' };
      editor.setConfig(testConfig);
      const el = await fixture(editor.render() as TemplateResult);
      expect((el as HTMLElement & { hass: HomeAssistant }).hass).to.deep.equal(
        hass,
      );
      expect((el as HTMLElement & { data: Config }).data).to.deep.equal({
        ...testConfig,
        chonk: { presentation: 'off' },
        visits: { presentation: 'off' },
        // the picker shows the default items until some are chosen
        footer: ['scoops_saved', 'total_cycles', 'status_changed', 'last_seen'],
        // the picker shows where the controls open until told otherwise
        controls_style: 'card',
        // the picture's features, as the switches the form shows
        show_picture: true,
        animate_picture: false,
      });
      expect((el as HTMLElement & { schema: unknown }).schema).to.deep.equal([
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
              name: 'mini',
              label: 'Mini layout',
              selector: { boolean: {} },
            },
          ],
        },
        {
          name: 'picture',
          label: 'Robot picture',
          type: 'expandable',
          flatten: true,
          icon: 'mdi:image-outline',
          schema: [
            {
              name: 'show_picture',
              label: 'Show robot picture',
              selector: { boolean: {} },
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
          name: 'chonk',
          label: 'Weight history',
          type: 'expandable',
          icon: 'mdi:weight',
          schema: [
            {
              name: 'presentation',
              label: 'Display',
              selector: {
                select: {
                  options: [
                    { value: 'off', label: 'Off' },
                    { value: 'trend', label: '7-day trend' },
                    { value: 'graph', label: 'Detailed graph' },
                  ],
                },
              },
            },
          ],
        },
        {
          name: 'visits',
          label: 'Visit history',
          type: 'expandable',
          icon: 'mdi:paw',
          schema: [
            {
              name: 'presentation',
              label: 'Display',
              selector: {
                select: {
                  options: [
                    { value: 'off', label: 'Off' },
                    { value: 'trend', label: '7-day trend' },
                    { value: 'graph', label: 'Detailed graph' },
                  ],
                },
              },
            },
          ],
        },
        {
          name: 'footer',
          label: 'Footer items',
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
        {
          name: 'features',
          label: 'Features',
          selector: {
            select: {
              options: [
                { value: 'hide_pets', label: 'Hide pets' },
                {
                  value: 'expand_details',
                  label: 'Start with details open',
                },
                {
                  value: 'mini_actions',
                  label: 'Show action buttons in mini layout',
                },
                {
                  value: 'hopper_status',
                  label: 'Always show LitterHopper status',
                },
                {
                  value: 'tank_gauges',
                  label: 'Show levels as a globe and a bin',
                },
              ],
              multiple: true,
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
      ]);
    });
  });

  it('should swap in statistics fields when graph_type is statistics', async () => {
    editor.setConfig({
      device_id: 'lr-1',
      chonk: { graph_type: 'statistics' },
    });
    const el = await fixture(editor.render() as TemplateResult);
    const schema = (el as HTMLElement & { schema: HaFormSchema[] }).schema;
    const chonk = schema.find(
      (s) => (s as { name?: string }).name === 'chonk',
    ) as unknown as { schema: { name: string }[] };
    const names = chonk.schema.map((s) => s.name);

    expect(names).to.deep.equal([
      'presentation',
      'kitties',
      'collapsed',
      'graph_type',
      'days_to_show',
      'period',
      'stat_types',
      'chart_type',
      'hide_names',
    ]);
  });

  it('should swap in history fields when visits.graph_type is history', async () => {
    editor.setConfig({
      device_id: 'lr-1',
      visits: { graph_type: 'history' },
    });
    const el = await fixture(editor.render() as TemplateResult);
    const schema = (el as HTMLElement & { schema: HaFormSchema[] }).schema;
    const visits = schema.find(
      (s) => (s as { name?: string }).name === 'visits',
    ) as unknown as { schema: { name: string }[] };
    const names = visits.schema.map((s) => s.name);

    expect(names).to.deep.equal([
      'presentation',
      'kitties',
      'collapsed',
      'graph_type',
      'hours_to_show',
      'hide_names',
      'whole_numbers',
    ]);
  });

  it('only offers the display choice while visit history is off', async () => {
    editor.setConfig({ device_id: 'lr-1' });
    const el = await fixture(editor.render() as TemplateResult);
    const schema = (el as HTMLElement & { schema: HaFormSchema[] }).schema;
    const visits = schema.find(
      (s) => (s as { name?: string }).name === 'visits',
    ) as unknown as { schema: { name: string }[] };

    expect(visits.schema.map((s) => s.name)).to.deep.equal(['presentation']);
  });

  describe('form behavior', () => {
    it('should compute labels from schema', async () => {
      editor.setConfig({ device_id: 'lr-1' });
      const el = await fixture(editor.render() as TemplateResult);
      const computeLabel = (
        el as HTMLElement & { computeLabel: (s: { label?: string }) => string }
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

    it('saves the picture switches as features, each layout with its own', () => {
      type Form = Config & {
        show_picture?: boolean;
        animate_picture?: boolean;
      };
      const save = (before: Config, value: Form) => {
        editor.setConfig(before);
        return fireValueChanged(value).features;
      };
      // the full card hides its picture; the mini card asks for one
      expect(
        save({ device_id: 'r' }, { device_id: 'r', show_picture: false }),
      ).to.deep.equal(['hide_image']);
      expect(
        save(
          { device_id: 'r', features: ['hide_image', 'hide_pets'] },
          { device_id: 'r', features: ['hide_pets'], show_picture: true },
        ),
      ).to.deep.equal(['hide_pets']);
      expect(
        save(
          { device_id: 'r', mini: true },
          { device_id: 'r', mini: true, show_picture: true },
        ),
      ).to.deep.equal(['mini_image']);
      // the list no longer holds them, so a change to it must not drop them
      expect(
        save(
          { device_id: 'r', features: ['hide_pets', 'animate_cleaning'] },
          {
            device_id: 'r',
            features: ['hide_pets', 'tank_gauges'],
            show_picture: true,
            animate_picture: true,
          },
        ),
      ).to.deep.equal(['hide_pets', 'animate_cleaning', 'tank_gauges']);
      expect(
        save(
          { device_id: 'r', features: ['animate_cleaning'] },
          { device_id: 'r', show_picture: true, animate_picture: false },
        ),
      ).to.be.undefined;
      // switching layout reads the other layout's own setting, unchanged
      expect(
        save(
          { device_id: 'r', features: ['mini_image'] },
          { device_id: 'r', mini: true, show_picture: true },
        ),
      ).to.deep.equal(['mini_image']);
      expect(
        save(
          { device_id: 'r' },
          { device_id: 'r', mini: true, show_picture: true },
        ),
      ).to.be.undefined;
      // the switches themselves are never saved
      editor.setConfig({ device_id: 'r' });
      expect(
        fireValueChanged({
          device_id: 'r',
          show_picture: true,
          animate_picture: false,
        } as Form),
      ).to.deep.equal({ device_id: 'r' });
    });

    it('offers the cleaning animation only for a full-size standard Litter-Robot 5', async () => {
      const offered = async (model: string, config: Partial<Config> = {}) => {
        editor.hass = {
          ...hass,
          devices: { robot: { model } },
        } as unknown as HomeAssistant;
        editor.setConfig({ device_id: 'robot', ...config });
        const form = await fixture<HTMLElement & { schema: HaFormSchema[] }>(
          editor.render() as TemplateResult,
        );
        const names = schemaNames(form.schema);
        // the switch that brings the picture back is always there
        expect(names).to.include('show_picture');
        return names.includes('animate_picture');
      };
      expect(await offered('Litter-Robot 5')).to.be.true;
      expect(await offered('Litter-Robot 5 Pro')).to.be.false;
      expect(await offered('Litter-Robot 4')).to.be.false;
      expect(await offered('Litter-Robot 5', { features: ['hide_image'] })).to
        .be.false;
      expect(
        await offered('Litter-Robot 5', {
          mini: true,
          features: ['mini_image'],
        }),
      ).to.be.false;
    });

    it('saves the enabled trend independently and drops the default Off choice', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const saved = fireValueChanged({
        device_id: 'lr-1',
        chonk: { presentation: 'trend' },
        visits: { presentation: 'off' },
      });
      expect(saved.chonk).to.deep.equal({ presentation: 'trend' });
      expect(saved.visits).to.be.undefined;
      const off = fireValueChanged({
        ...saved,
        chonk: { presentation: 'off' },
      });
      expect(off.chonk).to.be.undefined;
    });

    it('should drop an empty chonk object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hide: false, kitties: [], hours_to_show: undefined },
      } as Config);
      expect(config.chonk).to.be.undefined;
    });

    it('should drop the default hours_to_show but keep hide and kitties', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: {
          hide: true,
          kitties: ['sensor.pet_weight'],
          hours_to_show: DEFAULT_WEIGHT_HOURS_TO_SHOW,
        },
      });
      expect(config.chonk).to.deep.equal({
        hide: true,
        kitties: ['sensor.pet_weight'],
      });
    });

    it('should drop hide_names and whole_numbers when false', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hours_to_show: 48, hide_names: false },
        visits: { whole_numbers: false },
      } as Config);
      expect(config.chonk).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.be.undefined;
    });

    it('should keep hide_names and whole_numbers when true', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hide_names: true },
        visits: { whole_numbers: true },
      });
      expect(config.chonk).to.deep.equal({ hide_names: true });
      expect(config.visits).to.deep.equal({ whole_numbers: true });
    });

    it('should keep a non-default hours_to_show', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hours_to_show: 48 },
      });
      expect(config.chonk).to.deep.equal({ hours_to_show: 48 });
    });

    it('should keep statistics options and graph_type', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: {
          graph_type: 'statistics',
          days_to_show: 60,
          period: 'week',
          stat_types: ['mean', 'max'],
          chart_type: 'bar',
        },
      } as Config);
      expect(config.chonk).to.deep.equal({
        days_to_show: 60,
        period: 'week',
        stat_types: ['mean', 'max'],
        chart_type: 'bar',
      });
    });

    it('should drop default/auto statistics values and keep history graph_type', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: {
          graph_type: 'history',
          days_to_show: 30,
          period: 'day',
          stat_types: [],
          chart_type: 'line',
        },
      } as Config);
      expect(config.chonk).to.deep.equal({ graph_type: 'history' });
    });

    it('keeps Automatic when it is chosen for the weight graph period', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { presentation: 'graph', period: 'auto' },
      } as Config);
      expect(config.chonk?.period).to.equal('auto');
    });

    it('does not write out the default footer, and keeps an empty one', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({
          device_id: 'lr-1',
          footer: [
            'scoops_saved',
            'total_cycles',
            'status_changed',
            'last_seen',
          ],
        }).footer,
      ).to.be.undefined;
      expect(
        fireValueChanged({ device_id: 'lr-1', footer: [] }).footer,
      ).to.deep.equal([]);
    });

    it('should drop an empty visits object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: { hide: false, kitties: [], days_to_show: undefined },
      } as Config);
      expect(config.visits).to.be.undefined;
    });

    it('should drop the visits defaults but keep hide and kitties', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: {
          hide: true,
          kitties: ['sensor.ellie_visits_today'],
          graph_type: 'statistics',
          days_to_show: 30,
          period: 'day',
          chart_type: 'bar-stack',
          stat_types: ['change'],
        },
      } as Config);
      expect(config.visits).to.deep.equal({
        hide: true,
        kitties: ['sensor.ellie_visits_today'],
      });
    });

    it('should drop default weight stat_types', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: {
          days_to_show: 60,
          stat_types: ['mean', 'max', 'min'],
        },
      } as Config);
      expect(config.chonk).to.deep.equal({ days_to_show: 60 });
    });

    it('should keep non-default visits options', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: {
          graph_type: 'history',
          hours_to_show: 48,
          stat_types: ['sum'],
          chart_type: 'line',
        },
      } as Config);
      expect(config.visits).to.deep.equal({
        graph_type: 'history',
        hours_to_show: 48,
        stat_types: ['sum'],
        chart_type: 'line',
      });
    });

    it('should drop collapsed when false', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hours_to_show: 48, collapsed: false },
        visits: { days_to_show: 14, collapsed: false },
      } as Config);
      expect(config.chonk).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.deep.equal({ days_to_show: 14 });
    });

    it('should keep collapsed when true', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { collapsed: true },
        visits: { collapsed: true },
      } as Config);
      expect(config.chonk).to.deep.equal({ collapsed: true });
      expect(config.visits).to.deep.equal({ collapsed: true });
    });

    it('should clean chonk and visits independently', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        chonk: { hours_to_show: 48 },
        visits: { hide: false, kitties: [] },
      } as Config);
      expect(config.chonk).to.deep.equal({ hours_to_show: 48 });
      expect(config.visits).to.be.undefined;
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

    it('writes the ramp only when enabled', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(fireValueChanged({ device_id: 'lr-1', show_ramp: true }).show_ramp)
        .to.be.true;
      expect(
        fireValueChanged({ device_id: 'lr-1', show_ramp: false }),
      ).not.to.have.property('show_ramp');
    });

    it('should drop empty features, default color and falsy mini', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        features: [],
        color: DEFAULT_COLOR,
        mini: false,
      });
      expect(config.features).to.be.undefined;
      expect(config.color).to.be.undefined;
      expect(config.mini).to.be.undefined;
    });

    it('should keep mini when enabled', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({ device_id: 'lr-1', mini: true });
      expect(config.mini).to.be.true;
    });
  });
});
