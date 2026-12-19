import type { EditorField, EditorForm } from '@cards/editors/editor-form';
import { LitterRobotCardEditor, robotForm } from '@cards/robot/editor';
import type { ConfigChangedEvent } from '@hass/panels/lovelace/editor/hui-element-editor';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { mountEditor } from '@test/helpers/editor';
import { household } from '@test/helpers/registries';
import {
  type Config,
  GRAPH_DEFAULTS,
  type SingleConfig,
  STAT_ITEMS,
} from '@type/config';
import { nothing, type TemplateResult } from 'lit';
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { HALL, house, OFFICE, ROBOT } from '../../../demo/house';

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

  it('uses one ordered picker for a multi-robot household and keeps per-device settings', async () => {
    const config = {
      device_id: ROBOT,
      title: 'Utility room',
      details: 'expanded' as const,
    };
    editor.hass = { ...hass, ...house() } as unknown as HomeAssistant;
    expect(names(config)).not.toContain('robots');
    editor.hass = {
      ...hass,
      ...house({ count: 2 }),
    } as unknown as HomeAssistant;
    expect(names(config)).toContain('robots');
    expect(names(config)).not.toContain('device_id');
    const change = await mountEditor(editor);
    await change('robots', [ROBOT, HALL]);
    const first = { device_id: ROBOT, title: 'Utility room' };
    expect(savedConfig()).toEqual({
      details: 'expanded',
      robots: [first, { device_id: HALL }],
    });
    await change('color', 'black', `robot_${HALL}`);
    await change('title', 'Downstairs', `robot_${HALL}`);
    await change(
      'cleaning_entity',
      'input_boolean.clean_hall',
      `robot_${HALL}`,
    );
    const hall = {
      device_id: HALL,
      color: 'black',
      title: 'Downstairs',
      cleaning_entity: 'input_boolean.clean_hall',
    };
    await change('layout', 'compact');
    await change('robots', [HALL, ROBOT]);
    expect(savedConfig()).toEqual({
      layout: 'compact',
      details: 'expanded',
      robots: [hall, first],
    });
    await change('layout', 'full');
    editor.hass = { ...hass, ...house() } as unknown as HomeAssistant;
    await editor.updateComplete;
    await change('robots', [ROBOT]);
    expect(savedConfig()).toEqual(config);
    expect(
      editor.shadowRoot!.querySelector('[data-field="robots"]'),
    ).toBeNull();
  });

  it.each([
    { picture: 'small', controls_style: 'popup', show_actions: false },
    {
      layout: 'compact',
      picture: 'small',
      gauges: 'bars',
      show_controls: true,
      controls_style: 'popup',
    },
    { picture: 'medium', picture_side: 'end', show_actions: false },
  ] as const)(
    'keeps explicit choices after adding a robot, reopening, and returning to one with %o',
    async (choices) => {
      const first = {
        device_id: ROBOT,
        title: 'Laundry',
        color: 'black' as const,
        artwork: 'lr5' as const,
        hopper_artwork: 'installed' as const,
        cleaning_entity: 'input_boolean.clean_laundry',
      };
      const shared = {
        type: 'custom:litter-robot-card',
        ...choices,
        stats: ['waste_drawer' as const, 'status' as const],
        weight: { presentation: 'history' as const, hours_to_show: 36 },
        visits: { presentation: 'off' as const },
        grid_options: { columns: 8 },
      };
      const original = { ...shared, ...first };
      editor.hass = {
        ...hass,
        ...house({ count: 2 }),
      } as unknown as HomeAssistant;
      editor.setConfig(original);
      const change = await mountEditor(editor);
      await change('robots', [ROBOT, HALL]);
      expect(savedConfig()).toEqual({
        ...shared,
        robots: [first, { device_id: HALL }],
      });
      editor.setConfig(structuredClone(savedConfig()));
      await editor.updateComplete;
      await change('title', 'Upstairs', `robot_${HALL}`);
      await change('robots', [HALL, ROBOT]);
      await change('robots', [ROBOT]);
      expect(savedConfig()).toEqual(original);
    },
  );

  it('carries a shared choice back into a group and lets the user reset it', async () => {
    editor.hass = {
      ...hass,
      ...house({ count: 2 }),
    } as unknown as HomeAssistant;
    const robots = [{ device_id: ROBOT }, { device_id: HALL }];
    editor.setConfig({ robots, show_actions: true });
    const change = await mountEditor(editor);
    await change('robots', [ROBOT]);
    await change('title', 'Laundry');
    await change('robots', [ROBOT, HALL]);
    expect(savedConfig().show_actions).toBe(true);
    await change('show_actions', false);
    expect(savedConfig()).not.toHaveProperty('show_actions');
    await change('robots', [ROBOT]);
    expect(savedConfig()).toEqual({ device_id: ROBOT, title: 'Laundry' });
  });

  it('assigns a missing device in place and preserves hidden settings across edits and moves', async () => {
    editor.hass = {
      ...hass,
      ...house({ count: 3 }),
    } as unknown as HomeAssistant;
    const first = {
      device_id: ROBOT,
      title: 'Laundry',
      color: 'black' as const,
    };
    const missing = {
      device_id: 'YOUR_DEVICE_ID_2',
      title: 'West hall',
      artwork: 'lr5-pro' as const,
      hopper_artwork: 'installed' as const,
      cleaning_entity: 'input_boolean.clean_west',
    };
    const other = { device_id: OFFICE, title: 'Office' };
    const shared = {
      type: 'custom:litter-robot-card',
      picture: 'none' as const,
      show_controls: false,
      controls_style: 'sheet' as const,
      button_style: 'filled' as const,
      details: 'expanded' as const,
      stats: ['litter_level' as const, 'waste_drawer' as const],
      weight: {
        presentation: 'history' as const,
        hours_to_show: 36,
        entities: ['sensor.bo_weight'],
      },
      visits: { presentation: 'off' as const, collapsed: true },
      grid_options: { columns: 8 },
      visibility: [{ condition: 'user', users: ['someone'] }],
    };
    const original = { ...shared, robots: [first, missing, other] };
    const section = `robot_${missing.device_id}`;
    const schema = form(original).schema;
    const fields = sectionFields(schema, section);
    expect(fields.map((field) => field.name)).not.toContain('color');
    expect(fields[0]).toMatchObject({
      name: 'device_id',
      selector: {
        select: { options: [{ value: missing.device_id }, { value: HALL }] },
      },
    });
    const change = await mountEditor(editor);
    await change('device_id', HALL, section);
    const hall = { ...missing, device_id: HALL };
    expect(savedConfig()).toEqual({ ...shared, robots: [first, hall, other] });
    await change('layout', 'compact');
    await change('robots', [OFFICE, HALL, ROBOT]);
    await change('title', 'Hall', `robot_${HALL}`);
    await change('layout', 'full');
    expect(savedConfig()).toEqual({
      ...shared,
      robots: [other, { ...hall, title: 'Hall' }, first],
    });
    expect(original.robots[1]).toEqual(missing);
  });

  it('identifies matching devices in the picker and their settings', () => {
    const robot = { name: 'Robot', model: 'Litter-Robot 5' };
    editor.hass = {
      ...hass,
      ...household({
        hall: { ...robot, litter_box: 'vacuum.hall' },
        office: { ...robot, litter_box: 'vacuum.office' },
      }),
    };
    const { schema } = form({
      robots: [{ device_id: 'hall' }, { device_id: 'office', title: 'Desk' }],
    });
    expect(schema[0]).toMatchObject({
      selector: {
        select: {
          options: [
            { value: 'hall', label: 'Robot · Litter-Robot 5 · vacuum.hall' },
            {
              value: 'office',
              label: 'Robot · Litter-Robot 5 · vacuum.office',
            },
          ],
        },
      },
    });
    expect(schema[1]).toMatchObject({
      label: 'Robot',
      summary: 'Litter-Robot 5 · vacuum.hall',
    });
    expect(schema[2]).toMatchObject({
      label: 'Desk',
      summary: 'Robot · Litter-Robot 5 · vacuum.office',
    });
  });

  it('offers a robot whose vacuum entity is disabled and drops a blank row title', async () => {
    const robot = { name: 'Robot', model: 'Litter-Robot 5' };
    editor.hass = {
      ...hass,
      ...household(
        {
          hall: { ...robot, litter_box: 'vacuum.hall' },
          office: {
            ...robot,
            name: 'Office',
            status: 'sensor.office_status',
            next_filter_replacement: 'sensor.office_filter',
            waste_drawer: 'sensor.office_drawer',
          },
          feeder: {
            model: 'Feeder-Robot',
            panel_lockout: 'switch.food_lock',
            night_light_switch: 'switch.food_light',
          },
        },
        [{ id: 'ada', name: 'Ada', visits: 'sensor.ada_visits' }],
      ),
    };
    const robots = [{ device_id: 'hall' }, { device_id: 'office' }];
    const stats = ['next_filter_replacement', 'waste_drawer'] as const;
    const grouped = form({ robots, stats: [...stats] });
    expect(grouped.data.stats).toEqual(stats);
    expect(schemaNames(grouped.schema)).toContain('show_filter_reminder');
    expect(sectionFields(grouped.schema, 'robot_office')[0]?.hint).toBe('');
    const { schema } = form({ robots });
    expect(schema[0]).toMatchObject({
      selector: {
        select: {
          options: [
            { value: 'hall', label: 'Robot · Litter-Robot 5' },
            { value: 'office', label: 'Office · Litter-Robot 5' },
          ],
        },
      },
    });
    expect(schema[2]).toMatchObject({
      label: 'Office',
      summary: 'Litter-Robot 5',
    });
    const change = await mountEditor(editor);
    await change('title', 'Desk', 'robot_office');
    expect(savedConfig().robots?.[1]).toEqual({
      device_id: 'office',
      title: 'Desk',
    });
    await change('title', '  ', 'robot_office');
    expect(savedConfig()).toEqual({ robots });
  });

  it('keeps a single robot selectable with only its drawer action enabled', async () => {
    editor.hass = {
      ...hass,
      ...household({
        office: {
          name: 'Office',
          model: 'Litter-Robot 5',
          reset_waste_drawer: 'button.drawer',
          waste_drawer: 'sensor.drawer',
        },
      }),
    };
    const { schema } = form({ device_id: 'office' });
    expect(schema[0]).toMatchObject({
      name: 'device_id',
      hint: 'Home Assistant offers “Mark drawer empty” for this robot.',
      selector: {
        select: {
          options: [{ value: 'office', label: 'Office · Litter-Robot 5' }],
        },
      },
    });
    expect(schemaNames(schema)).toContain('show_actions');
    editor.setConfig({ device_id: '' });
    const change = await mountEditor(editor);
    const picker = editor.shadowRoot!.querySelector<HTMLSelectElement>(
      '[data-field=device_id] select',
    )!;
    expect(picker.value).toBe('');
    await change('device_id', 'office');
    expect(savedConfig()).toEqual({ device_id: 'office' });
  });

  it('returns to the standard single card even when removing the first robot', async () => {
    editor.hass = {
      ...hass,
      ...house({ count: 2 }),
    } as unknown as HomeAssistant;
    const hall = { device_id: HALL, color: 'black' as const, title: 'Hallway' };
    const shared = {
      type: 'custom:litter-robot-card',
      grid_options: { columns: 6 },
      visibility: [],
      stats: ['status' as const],
    };
    editor.setConfig({
      ...shared,
      robots: [{ device_id: ROBOT, title: 'Laundry' }, hall],
    });
    const change = await mountEditor(editor);
    await change('robots', [HALL]);
    expect(savedConfig()).toEqual({ ...shared, ...hall });
    await change('robots', []);
    expect(savedConfig()).toEqual({ ...shared, device_id: '' });
    await change('robots', [ROBOT]);
    expect(savedConfig()).toEqual({ ...shared, device_id: ROBOT });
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
      const offersHopper = (
        model: string,
        config: Partial<SingleConfig> = {},
      ) => {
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
      const offered = (config: Partial<SingleConfig>) => {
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
      const options = (config: Partial<SingleConfig>) => {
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
        details: 'responsive',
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
      const deviceHint = (config: Partial<SingleConfig>) => {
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
      // A typed value outside the box's range would fail validation on save.
      const low = await change('hours_to_show', { hours_to_show: 0 });
      expect(low.weight?.hours_to_show).to.equal(1);
      const high = await change('hours_to_show', { hours_to_show: 9999 });
      expect(high.weight?.hours_to_show).to.equal(720);
      expect(() => editor.setConfig(high)).not.to.throw();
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
    it('changes and clears the title without writing back the displayed values', async () => {
      const config = {
        device_id: 'r',
        layout: 'compact',
        picture: 'large',
        gauges: 'bars',
        grid_options: { columns: 6 },
        weight: { presentation: 'off' },
      } as const;
      expect(form(config).data.picture).to.equal('small');
      const change = await mountEditor(editor);
      await change('title', 'Shelf');
      expect(dispatchStub).toHaveBeenCalledOnce();
      expect(dispatchStub.mock.calls[0]![0].type).to.equal('config-changed');
      expect(savedConfig()).to.deep.equal({ ...config, title: 'Shelf' });
      await change('title', '');
      expect(savedConfig()).to.deep.equal(config);
    });

    it('applies consecutive edits before the editor redraws', async () => {
      editor.setConfig({ device_id: 'r' });
      const change = await mountEditor(editor);
      await Promise.all([
        change('title', 'Shelf'),
        change('collapsed', true, 'weight'),
      ]);
      expect(savedConfig()).to.deep.equal({
        device_id: 'r',
        title: 'Shelf',
        weight: { collapsed: true },
      });
    });

    it('preserves missing stats until the picker itself changes', async () => {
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
      const custom: Config = {
        ...base,
        stats: ['waste_drawer', 'litter_level'],
      };
      expect(form(base).data.stats).to.deep.equal([]);
      expect(form(custom).data.stats).to.deep.equal(['waste_drawer']);
      const change = await mountEditor(editor);
      await change('title', 'Shelf');
      expect(savedConfig()).to.deep.equal({ ...custom, title: 'Shelf' });
      await change('device_id', 'other');
      expect(savedConfig()).to.deep.equal({
        ...custom,
        title: 'Shelf',
        device_id: 'other',
      });
      await change('device_id', 'r');
      await change('stats', ['waste_drawer']);
      expect(savedConfig()).to.deep.equal({
        ...base,
        title: 'Shelf',
        stats: ['waste_drawer'],
      });
      await change('stats', []);
      expect(savedConfig()).to.deep.equal({ ...base, title: 'Shelf' });
      const compact = names({ ...base, layout: 'compact', gauges: 'bars' });
      expect(compact).to.include('gauges');
      expect(compact).not.to.include('levels');
      expect(compact).not.to.include('hopper_status');
      expect(
        names({ ...base, stats: [], show_pets: false, show_activity: false }),
      ).not.to.include('details');
    });

    it('uses the new layout defaults for unset choices and keeps explicit ones', async () => {
      const base = { device_id: 'r' };
      editor.setConfig(base);
      const change = await mountEditor(editor);
      await change('layout', 'compact');
      expect(savedConfig()).to.deep.equal({ ...base, layout: 'compact' });
      await change('show_actions', true);
      expect(savedConfig()).to.deep.equal({
        ...base,
        layout: 'compact',
        show_actions: true,
      });
      await change('layout', 'full');
      expect(savedConfig()).to.deep.equal(base);
      await change('picture', 'medium');
      await change('layout', 'compact');
      expect(savedConfig()).to.deep.equal({
        ...base,
        layout: 'compact',
        picture: 'small',
      });
    });

    it.each([
      ['picture_side', 'end', 'start'],
      ['picture', 'medium', 'large'],
      ['picture', 'small', 'large'],
      ['picture', 'none', 'large'],
      ['artwork', 'lr4', 'auto'],
      ['hopper_artwork', 'none', 'auto'],
      ['hopper_artwork', 'installed', 'auto'],
      ['color', 'black', 'white'],
      ['details', 'expanded', 'responsive'],
      ['details', 'collapsed', 'responsive'],
      ['details', 'sheet', 'responsive'],
      ['gauges', 'tanks', 'bars'],
      ['show_pets', false, true],
      ['show_actions', false, true],
      ['button_style', 'filled', 'tinted'],
      ['controls_style', 'popup', 'card'],
      ['controls_style', 'popover', 'card'],
      ['controls_style', 'sheet', 'card'],
      ['hopper_status', 'always', 'attention'],
    ] as const)(
      'saves %s as %s and drops its default',
      async (name, chosen, fallback) => {
        const base = { device_id: 'robot' };
        robotModel('Litter-Robot 5');
        editor.setConfig(base);
        const change = await mountEditor(editor);
        await change(name, chosen);
        expect(savedConfig()).to.deep.equal({ ...base, [name]: chosen });
        await change(name, fallback);
        expect(savedConfig()).to.deep.equal(base);
      },
    );

    it('saves Off independently and drops the default trend', async () => {
      const base = { device_id: 'r' };
      editor.setConfig(base);
      const change = await mountEditor(editor);
      await change('presentation', 'off', 'visits');
      expect(savedConfig()).to.deep.equal({
        ...base,
        visits: { presentation: 'off' },
      });
      await change('presentation', 'trend', 'visits');
      expect(savedConfig()).to.deep.equal(base);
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

    it('offers the picture side for the large picture only', () => {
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
      ] as Partial<SingleConfig>[]) {
        const shown = names({ device_id: 'lr-1', ...config });
        expect(shown).to.include('picture');
        expect(shown).to.not.include('picture_side');
      }
    });

    it('offers the levels choice for compact bars without a picture, and leaves out stacked', async () => {
      const offered = (config: Partial<SingleConfig>) => {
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
      const change = await mountEditor(editor);
      await change('levels', 'side_by_side');
      expect(savedConfig()).to.deep.equal({
        ...compact,
        levels: 'side_by_side',
      });
      await change('levels', 'stacked');
      expect(savedConfig()).to.deep.equal(compact);
    });
  });
});
