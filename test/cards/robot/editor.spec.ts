import type { EditorField, EditorForm } from '@cards/editors/editor-form';
import { LitterRobotCardEditor, robotForm } from '@cards/robot/editor';
import type { ConfigChangedEvent } from '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { household } from '@test/helpers/registries';
import { type Config, GRAPH_DEFAULTS, STAT_ITEMS } from '@type/config';
import { nothing, type TemplateResult } from 'lit';
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { house, ROBOT } from '../../../demo/house';

type Schema = EditorForm<Config>['schema'];

const schemaNames = (schema: Schema): string[] =>
  schema.flatMap((entry) =>
    'schema' in entry
      ? [entry.name, ...entry.schema.map((field) => field.name)]
      : entry.name,
  );

/** A section's own fields, by the section's name. */
const sectionFields = (schema: Schema, name: string): EditorField[] => {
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
  let dispatchStub: MockInstance<HTMLElement['dispatchEvent']>;
  const savedConfig = () =>
    (dispatchStub.mock.lastCall![0] as CustomEvent<ConfigChangedEvent<Config>>)
      .detail.config;

  const form = (config: Config) => {
    editor.setConfig(config);
    return robotForm(editor.hass, config);
  };

  /** Every field name the editor offers for a config. */
  const names = (config: Config) => schemaNames(form(config).schema);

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
    dispatchStub = vi.spyOn(editor, 'dispatchEvent').mockReturnValue(true);
    editor.hass = hass;
  });

  describe('setConfig', () => {
    it('should have hass set and config unset until setConfig', () => {
      expect(editor.hass).to.exist;
      expect(editor['_config']).to.be.undefined;
    });

    it('should set the configuration', () => {
      const testConfig: Config = { device_id: 'lr-1', title: 'My LR' };
      editor.setConfig(testConfig);
      expect(editor['_config']).to.deep.equal(testConfig);
    });
  });

  describe('render', () => {
    it('updates the form when Home Assistant or the robot registry arrives later', async () => {
      editor.hass = undefined as unknown as HomeAssistant;
      editor.setConfig({ device_id: 'r', layout: 'compact', gauges: 'bars' });
      const host = await fixture('<div></div>');
      host.append(editor);
      await editor.updateComplete;
      const levels = () =>
        editor.shadowRoot!.querySelector('[data-field="levels"]');
      expect(editor.shadowRoot!.querySelector('ha-form')).to.be.null;
      editor.hass = hass;
      await editor.updateComplete;
      expect(levels()).to.exist;
      editor.hass = {
        ...hass,
        ...household({
          r: { litter_box: 'vacuum.robot', waste_drawer: 'sensor.drawer' },
        }),
      };
      await editor.updateComplete;
      expect(levels()).to.be.null;
    });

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
      const device = el.querySelector('ha-form') as HTMLElement & {
        hass: HomeAssistant;
        data: Config;
        computeLabel: (s: EditorField) => string;
        schema: EditorField[];
      };
      expect(device.hass).to.equal(hass);
      expect(device.data).to.deep.equal({ device_id: 'lr-1' });
      expect(device.computeLabel(device.schema[0]!)).to.equal('Litter-Robot');
      expect(device.schema[0]?.selector).to.deep.equal({
        device: {
          filter: { integration: 'litterrobot' },
          entity: { domain: 'vacuum' },
        },
      });
      expect(el.querySelector('details[open]')).to.be.null;
    });

    it('should hide the details, stats and graph options on the compact layout', () => {
      const compact = names({ device_id: 'lr-1', layout: 'compact' });

      for (const hidden of [
        'details_settings',
        'details',
        'show_pets',
        'stats',
        'weight',
        'visits',
        'levels',
      ]) {
        expect(compact).not.to.include(hidden);
      }
      // compact has no picture unless asked, so the color has nothing to act on
      expect(compact).to.not.include('color');
      expect(compact).to.include.members([
        'device_id',
        'layout',
        'picture',
        'gauges',
        'hopper_status',
        'show_actions',
        'show_controls',
      ]);
    });

    it('offers the hopper artwork in Picture for compatible, visible artwork', () => {
      const offersHopper = (model: string, config: Partial<Config> = {}) => {
        robotModel(model);
        const el = form({ device_id: 'robot', ...config });
        const fields = sectionFields(el.schema, 'picture_settings');
        const hopper = fields.some((entry) => entry.name === 'hopper_artwork');
        if (hopper) {
          expect(el.data.hopper_artwork).to.equal(
            config.hopper_artwork ?? 'auto',
          );
        }
        return hopper;
      };
      for (const model of [
        'Litter-Robot 4',
        'Litter-Robot 5',
        'Litter-Robot 5 Pro',
      ]) {
        expect(offersHopper(model)).to.be.true;
        expect(offersHopper(model, { hopper_artwork: 'installed' })).to.be.true;
      }
      expect(offersHopper('Litter-Robot 3', { hopper_artwork: 'installed' })).to
        .be.false;
      expect(offersHopper('Litter-Robot Evo')).to.be.false;
      expect(offersHopper('Whisker')).to.be.false;
      expect(offersHopper('Litter-Robot 4', { picture: 'none' })).to.be.false;
      expect(offersHopper('Litter-Robot 4', { layout: 'compact' })).to.be.false;
      expect(
        offersHopper('Litter-Robot 4', {
          layout: 'compact',
          picture: 'small',
        }),
      ).to.be.true;
    });

    it('should hide the color option when the picture is off', () => {
      const shown = names({ device_id: 'lr-1', picture: 'none' });

      expect(shown).to.not.include('color');
      // full layout options are still offered
      expect(shown).to.include('stats');
    });

    it('offers both gauges on either layout and selects the layout default', () => {
      const full = form({ device_id: 'lr-1' });
      const compact = form({ device_id: 'lr-1', layout: 'compact' });
      expect(full.data.gauges).to.equal('bars');
      expect(compact.data.gauges).to.equal('tanks');
      const gauges = (schema: Schema) =>
        sectionFields(schema, 'status').find(
          (field) => field.name === 'gauges',
        );
      expect(gauges(compact.schema)).to.deep.equal(gauges(full.schema));
    });

    it('offers the main button style with the action buttons, and where the controls open with the ⋯ button', () => {
      const offered = (config: Partial<Config>) => {
        const shown = names({ device_id: 'lr-1', ...config });
        expect(shown).to.include.members(['show_actions', 'show_controls']);
        return ['button_style', 'controls_style'].filter((name) =>
          shown.includes(name),
        );
      };
      expect(offered({})).to.deep.equal(['button_style', 'controls_style']);
      expect(offered({ show_actions: false })).to.deep.equal([
        'controls_style',
      ]);
      expect(offered({ show_controls: false })).to.deep.equal(['button_style']);
      expect(offered({ layout: 'compact' })).to.deep.equal([]);
      expect(
        offered({
          layout: 'compact',
          show_actions: true,
          show_controls: true,
        }),
      ).to.deep.equal(['button_style', 'controls_style']);
    });

    it('offers compact the thumbnail but never the large picture', () => {
      const options = (config: Partial<Config>) => {
        const el = form({ device_id: 'lr-1', ...config });
        const picture = sectionFields(el.schema, 'picture_settings').find(
          (entry) => entry.name === 'picture',
        );
        return (
          picture as unknown as {
            selector: { select: { options: { value: string }[] } };
          }
        ).selector.select.options.map((option) => option.value);
      };
      expect(options({})).to.deep.equal(['large', 'medium', 'small', 'none']);
      expect(options({ layout: 'compact' })).to.deep.equal(['small', 'none']);
    });

    it('keeps setup in reach and divides the effective settings by task', () => {
      const testConfig: Config = { device_id: 'lr-1', title: 'T' };
      const el = form(testConfig);
      expect(el.data).to.deep.equal({
        ...testConfig,
        // every choice shows its default until another is chosen
        layout: 'full',
        picture: 'large',
        picture_side: 'start',
        artwork: 'auto',
        color: 'white',
        hopper_artwork: 'auto',
        gauges: 'bars',
        levels: 'stacked',
        controls_style: 'card',
        button_style: 'tinted',
        hopper_status: 'attention',
        details: 'sheet',
        // and so does every switch
        show_actions: true,
        show_controls: true,
        show_pets: true,
        show_activity: true,
        show_timing: true,
        show_filter_reminder: true,
        stats: [],
        weight: { presentation: 'trend' },
        visits: { presentation: 'trend' },
      });
      expect(el.schema.map((entry) => entry.name)).to.deep.equal([
        'device_id',
        'title',
        'layout',
        'picture_settings',
        'status',
        'controls',
        'reminders',
        'details_settings',
        'weight',
        'visits',
      ]);
      const fields = (name: string) =>
        sectionFields(el.schema, name).map((field) => field.name);
      expect(fields('picture_settings')).to.deep.equal([
        'picture',
        'picture_side',
        'artwork',
        'color',
      ]);
      expect(fields('status')).to.deep.equal([
        'gauges',
        'hopper_status',
        'show_timing',
      ]);
      expect(fields('controls')).to.deep.equal([
        'show_actions',
        'button_style',
        'show_controls',
        'controls_style',
      ]);
      expect(fields('reminders')).to.deep.equal([
        'cleaning_entity',
        'show_filter_reminder',
      ]);
      expect(fields('details_settings')).to.deep.equal([
        'details',
        'show_activity',
        'show_pets',
        'stats',
      ]);
      const stats = sectionFields(el.schema, 'details_settings').find(
        (field) => field.name === 'stats',
      )!.selector;
      expect('select' in stats && stats.select?.reorder).to.equal(true);
      expect(
        'select' in stats &&
          stats.select?.options.map((option) =>
            typeof option === 'string' ? option : option.value,
          ),
      ).to.deep.equal([...STAT_ITEMS]);
      expect(sectionFields(el.schema, 'reminders')[0]?.selector).to.deep.equal({
        entity: {
          filter: {
            domain: ['input_boolean', 'alert', 'binary_sensor', 'switch'],
          },
        },
      });
      for (const metric of ['weight', 'visits']) {
        const [display, ...options] = sectionFields(el.schema, metric);
        expect(display).to.deep.equal(presentationField);
        expect(options.map((option) => option.name)).to.deep.equal([
          'entities',
          'collapsed',
        ]);
      }
    });

    it('explains where to find actions that are hidden on the card', () => {
      editor.hass = { ...hass, ...house({ model: 'lr4' }) } as HomeAssistant;
      const deviceHint = (config: Partial<Config>) => {
        const { schema } = form({ device_id: ROBOT, ...config });
        const device = schema[0]!;
        return 'selector' in device ? device.hint : undefined;
      };
      expect(deviceHint({ layout: 'compact' })).to.include(
        'Actions & controls',
      );
      expect(deviceHint({ show_actions: false })).to.equal(
        'Open ⋯ for “Start cycle”.',
      );
    });

    it('starts with the robot picker and keeps other settings when it clears', async () => {
      const initial = {
        device_id: '',
        title: 'Office',
        grid_options: { columns: 6 },
      };
      editor.hass = { ...hass, ...house() } as HomeAssistant;
      editor.setConfig(initial);
      const host = await fixture('<div></div>');
      host.append(editor);
      await editor.updateComplete;
      const root = editor.shadowRoot!;
      const picker = root.querySelector('ha-form')!;
      expect(root.querySelectorAll('[data-field]')).to.have.length(1);
      const pick = async (value: object) => {
        picker.dispatchEvent(
          new window.CustomEvent('value-changed', { detail: { value } }),
        );
        await editor.updateComplete;
        return savedConfig();
      };
      expect(await pick({ device_id: ROBOT })).to.deep.equal({
        ...initial,
        device_id: ROBOT,
      });
      expect(root.querySelector('details')).to.exist;
      expect(root.querySelector('ha-form')).to.equal(picker);
      expect(await pick({})).to.deep.equal(initial);
      expect(root.querySelector('details')).to.be.null;
      expect(dispatchStub).toHaveBeenCalledTimes(2);
    });

    it('changes the theme without closing a section', async () => {
      editor.setConfig({ device_id: 'robot' });
      const host = await fixture('<div></div>');
      host.append(editor);
      await editor.updateComplete;
      const root = editor.shadowRoot!;
      const picture = root.querySelector('details')!;
      picture.open = true;
      editor.hass = { ...hass, themes: { theme: 'test', darkMode: true } };
      await editor.updateComplete;
      expect(root.querySelector('.editor[data-dark]')).to.exist;
      expect(root.querySelector('details[open]')).to.equal(picture);
    });
  });

  describe('graph sections', () => {
    /** The field names of one graph section for a config. */
    const graphFields = (config: Config, metric: 'weight' | 'visits') =>
      sectionFields(form(config).schema, metric).map((entry) => entry.name);

    it('shows the graph defaults and applies only the field Home Assistant changed', async () => {
      editor.hass = { ...hass, ...house() } as HomeAssistant;
      const config = {
        device_id: ROBOT,
        type: 'custom:litter-robot-card',
        visits: Object.freeze({ presentation: 'statistics' as const }),
        weight: Object.freeze({ presentation: 'history' as const }),
        cleaning_entity: 'input_boolean.reminder',
      };
      const { data } = form(config);
      const { days_to_show, period, chart_type, stat_types } =
        GRAPH_DEFAULTS.visits;
      expect(data.visits).to.deep.equal({
        days_to_show,
        period,
        chart_type,
        stat_types,
        presentation: 'statistics',
      });
      expect(data.weight).to.deep.equal({
        hours_to_show: GRAPH_DEFAULTS.weight.hours_to_show,
        presentation: 'history',
      });
      expect(data.visits).not.to.have.property('hours_to_show');
      const host = await fixture('<div></div>');
      host.append(editor);
      await editor.updateComplete;
      const change = async (name: string, value: object) => {
        const field = editor.shadowRoot!.querySelector(
          `[data-field="${name}"] ha-form`,
        )!;
        field.dispatchEvent(
          new window.CustomEvent('value-changed', { detail: { value } }),
        );
        await editor.updateComplete;
        return savedConfig();
      };
      const edited = await change('days_to_show', { days_to_show: 60 });
      expect(edited).to.deep.equal({
        ...config,
        visits: { presentation: 'statistics', days_to_show: 60 },
      });
      expect(await change('days_to_show', {})).to.deep.equal(config);
      const history = await change('hours_to_show', { hours_to_show: 48 });
      expect(history.weight?.hours_to_show).to.equal(48);
      const reset = await change('hours_to_show', { hours_to_show: undefined });
      expect(reset.weight).not.to.have.property('hours_to_show');
      expect(reset).to.deep.equal(config);
      const cleared = await change('cleaning_entity', {});
      expect(cleared).not.to.have.property('cleaning_entity');
      expect(cleared.weight).to.deep.equal(config.weight);
      expect(config.visits).to.deep.equal({ presentation: 'statistics' });
    });

    it('should swap in statistics fields when the weight shows statistics', () => {
      expect(
        graphFields(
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

    it('should swap in history fields when the visits show history', () => {
      expect(
        graphFields(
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

    it('offers the entities and collapsed choice for the trend', () => {
      expect(
        graphFields(
          { device_id: 'lr-1', weight: { presentation: 'trend' } },
          'weight',
        ),
      ).to.deep.equal(['presentation', 'entities', 'collapsed']);
    });

    it('only offers the display choice while visit history is off', () => {
      expect(
        graphFields(
          { device_id: 'lr-1', visits: { presentation: 'off' } },
          'visits',
        ),
      ).to.deep.equal(['presentation']);
    });
  });

  describe('saving changes', () => {
    const fireValueChanged = (value: Config): Config => {
      editor['_save'](value);
      return savedConfig();
    };

    it('should fire config-changed with updated config', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const next: Config = { device_id: 'lr-1', title: 'Updated' };
      editor['_save'](next);
      expect(dispatchStub).toHaveBeenCalledOnce();
      expect(dispatchStub.mock.calls[0]![0].type).to.equal('config-changed');
      expect(savedConfig()).to.deep.equal(next);
    });

    it('saves the form unchanged as only what was chosen', () => {
      for (const config of [
        { device_id: 'r' },
        { device_id: 'r', layout: 'compact', picture: 'small' },
        { device_id: 'r', layout: 'compact', gauges: 'bars' },
        {
          device_id: 'r',
          picture_side: 'end',
          gauges: 'tanks',
          details: 'expanded',
          show_pets: false,
          show_activity: false,
          weight: { presentation: 'off' },
        },
      ] as Config[]) {
        const el = form(structuredClone(config));
        // the form fills in every default; none of them is written back
        expect(fireValueChanged(structuredClone(el.data))).to.deep.equal(
          config,
        );
      }
    });

    it('shows and saves the thumbnail when switching a medium picture to compact', () => {
      const full = form({ device_id: 'r', picture: 'medium' });
      const compact = fireValueChanged({ ...full.data, layout: 'compact' });
      expect(compact).to.deep.equal({
        device_id: 'r',
        layout: 'compact',
        picture: 'small',
      });
      expect(form({ ...compact, picture: 'large' }).data.picture).to.equal(
        'small',
      );
    });

    it('offers only registered readings while preserving choices across device changes', () => {
      editor.hass = {
        ...hass,
        ...household({
          r: {
            litter_box: 'vacuum.robot',
            status: 'sensor.robot_status',
            waste_drawer: 'sensor.drawer',
          },
        }),
      };
      const base = { device_id: 'r' };
      const full = form(base);
      expect(full.data.stats).to.deep.equal([]);
      expect(
        fireValueChanged({ ...full.data, device_id: 'other' }),
      ).to.deep.equal({ device_id: 'other' });
      const custom: Config = {
        ...base,
        stats: ['waste_drawer', 'litter_level'],
      };
      const edited = form(custom);
      expect(edited.data.stats).to.deep.equal(['waste_drawer']);
      expect(
        fireValueChanged({ ...edited.data, title: 'Shelf' }),
      ).to.deep.equal({ ...custom, title: 'Shelf' });
      expect(fireValueChanged({ ...edited.data, stats: [] })).to.deep.equal({
        ...base,
      });
      const compact = names({
        ...base,
        layout: 'compact',
        gauges: 'bars',
      });
      expect(compact).to.include('gauges');
      expect(compact).not.to.include('levels');
      expect(compact).not.to.include('hopper_status');
      expect(
        names({
          ...base,
          stats: [],
          show_pets: false,
          show_activity: false,
        }),
      ).not.to.include('details');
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
        show_actions: false,
        hopper_status: 'always',
      };
      expect(fireValueChanged({ device_id: 'r', ...chosen })).to.deep.equal({
        device_id: 'r',
        ...chosen,
      });
      expect(
        fireValueChanged({
          device_id: 'r',
          details: 'sheet',
          gauges: 'bars',
          show_actions: true,
          hopper_status: 'attention',
        }),
      ).to.deep.equal({ device_id: 'r' });
    });

    it('saves Off independently and drops the default trend', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const saved = fireValueChanged({
        device_id: 'lr-1',
        weight: { presentation: 'trend' },
        visits: { presentation: 'off' },
      });
      expect(saved.weight).to.be.undefined;
      expect(saved.visits).to.deep.equal({ presentation: 'off' });
      expect(
        fireValueChanged({
          ...saved,
          visits: { presentation: 'trend' },
        }),
      ).to.deep.equal({ device_id: 'lr-1' });
    });

    it('should drop an empty weight object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: { entities: [] },
      });
      expect(config).not.to.have.property('weight');
    });

    it('should drop the default hours_to_show but keep the display and entities', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        weight: {
          presentation: 'history',
          entities: ['sensor.pet_weight'],
          hours_to_show: GRAPH_DEFAULTS.weight.hours_to_show,
        },
      });
      expect(config.weight).to.deep.equal({
        presentation: 'history',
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
      expect(config).not.to.have.property('visits');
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

    it('only writes a nonempty stat selection', () => {
      editor.setConfig({ device_id: 'lr-1' });
      expect(fireValueChanged({ device_id: 'lr-1', stats: [] }).stats).to.be
        .undefined;
      expect(
        fireValueChanged({ device_id: 'lr-1', stats: ['status'] }).stats,
      ).to.deep.equal(['status']);
    });

    it('should drop an empty visits object', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: { entities: [] },
      });
      expect(config).not.to.have.property('visits');
    });

    it('should drop the visits defaults but keep the display and entities', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({
        device_id: 'lr-1',
        visits: {
          presentation: 'statistics',
          entities: ['sensor.ellie_visits_today'],
          days_to_show: 30,
          period: 'day',
          chart_type: 'bar-stack',
          stat_types: ['change'],
        },
      });
      expect(config.visits).to.deep.equal({
        presentation: 'statistics',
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

    it('offers the options of the robot the picture shows', () => {
      robotModel('Litter-Robot 3');
      // its own picture has no accessories
      const own = names({ device_id: 'robot' });
      expect(own).to.include('artwork');
      expect(own).to.not.include('hopper_artwork');
      expect(names({ device_id: 'robot', artwork: 'lr5' })).to.include(
        'hopper_artwork',
      );
      const four = names({ device_id: 'robot', artwork: 'lr4' });
      expect(four).to.include('hopper_artwork');
      // the picture's options leave with the picture
      expect(
        names({ device_id: 'robot', artwork: 'lr5', picture: 'none' }),
      ).to.not.include('artwork');
    });

    it('offers the picture side for the large picture only and writes only what differs', () => {
      // the full card's picture is large unless told, so it has a side
      expect(names({ device_id: 'lr-1' })).to.include.members([
        'picture',
        'picture_side',
      ]);
      expect(names({ device_id: 'lr-1', picture: 'large' })).to.include(
        'picture_side',
      );
      for (const config of [
        { picture: 'small' },
        { picture: 'none' },
        { layout: 'compact' },
        // compact draws a large picture as the thumbnail
        { layout: 'compact', picture: 'large' },
      ] as Partial<Config>[]) {
        const shown = names({ device_id: 'lr-1', ...config });
        expect(shown).to.include('picture');
        expect(shown).to.not.include('picture_side');
      }
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({
          device_id: 'lr-1',
          picture: 'large',
          picture_side: 'start',
        }),
      ).to.not.have.any.keys('picture', 'picture_side');
      expect(
        fireValueChanged({ device_id: 'lr-1', picture_side: 'end' })
          .picture_side,
      ).to.equal('end');
      for (const picture of ['medium', 'small', 'none'] as const) {
        expect(
          fireValueChanged({ device_id: 'lr-1', picture }).picture,
        ).to.equal(picture);
      }
    });

    it('lets what a layout decides follow a new layout, and keeps what was chosen', () => {
      // the form holds the full card's defaults; compact has its own
      const shown = {
        picture: 'large',
        gauges: 'bars',
        show_actions: true,
        show_controls: true,
      } as const;
      editor.setConfig({ device_id: 'lr-1' });
      expect(
        fireValueChanged({ device_id: 'lr-1', layout: 'compact', ...shown }),
      ).to.deep.equal({ device_id: 'lr-1', layout: 'compact' });
      // chosen by hand, the buttons stay through the change
      editor.setConfig({
        device_id: 'lr-1',
        layout: 'compact',
        show_actions: true,
      });
      expect(
        fireValueChanged({
          device_id: 'lr-1',
          layout: 'full',
          picture: 'none',
          gauges: 'tanks',
          show_actions: true,
          show_controls: false,
        }),
      ).to.deep.equal({ device_id: 'lr-1' });
      // within a layout, its own default is what is left out
      editor.setConfig({ device_id: 'lr-1', layout: 'compact' });
      expect(
        fireValueChanged({
          device_id: 'lr-1',
          layout: 'compact',
          picture: 'none',
          gauges: 'tanks',
          show_actions: true,
          show_controls: false,
        }),
      ).to.deep.equal({
        device_id: 'lr-1',
        layout: 'compact',
        show_actions: true,
      });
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
      for (const choice of ['popup', 'popover', 'sheet'] as const) {
        expect(
          fireValueChanged({ device_id: 'lr-1', controls_style: choice })
            .controls_style,
        ).to.equal(choice);
      }
      expect(
        fireValueChanged({ device_id: 'lr-1', controls_style: 'card' }),
      ).not.to.have.property('controls_style');
    });

    it('offers the levels choice for compact bars without a picture, and leaves out stacked', () => {
      const offered = (config: Partial<Config>) => {
        const el = form({ device_id: 'lr-1', ...config });
        return sectionFields(el.schema, 'status').some(
          (entry) => entry.name === 'levels',
        );
      };
      const compact = {
        device_id: 'lr-1',
        layout: 'compact',
        gauges: 'bars',
      } as const;
      expect(offered(compact)).to.be.true;
      expect(offered({ layout: 'compact' })).to.be.false;
      expect(offered({})).to.be.false;
      expect(offered({ ...compact, picture: 'small' })).to.be.false;

      editor.setConfig(compact);
      expect(
        fireValueChanged({ ...compact, levels: 'side_by_side' }),
      ).to.deep.equal({ ...compact, levels: 'side_by_side' });
      expect(fireValueChanged({ ...compact, levels: 'stacked' })).to.deep.equal(
        compact,
      );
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

    it('should keep the compact layout', () => {
      editor.setConfig({ device_id: 'lr-1' });
      const config = fireValueChanged({ device_id: 'lr-1', layout: 'compact' });
      expect(config.layout).to.equal('compact');
    });
  });
});
