import '@cards/editors/editors';
import { LitterRobotPetCardEditor } from '@cards/pet/editor';
import { LitterRobotCardEditor } from '@cards/robot/editor';
import type { HomeAssistant } from '@hass/types';
import { openDemoPage } from '@test/helpers/demo-page';
import { mountEditor } from '@test/helpers/editor';
import { CORE_SCHEMA, load, YAML11_SCHEMA } from 'js-yaml';
import { beforeAll, expect, it } from 'vitest';
import { HALL, house, OFFICE, petSensors, ROBOT } from '../../demo/house';

beforeAll(async () => {
  const close = openDemoPage(
    '#card=group&order=3,1,2&r3.title=On&title=2026-12-16&r2.title=Door%3A%20west' +
      '&r2.artwork=lr5-pro&r2.hopper_artwork=installed&stats=total_cycles,status' +
      '&show_controls=false&controls_style=sheet&button_style=filled&picture=none&visits=off',
  );
  await import('../../demo/main');
  return close;
});

const click = (selector: string) =>
  document.querySelector<HTMLElement>(selector)!.click();
const choose = (kind: string) => click(`[name=card][value=${kind}]`);
const yaml = () => {
  click('#get-yaml');
  return document.querySelector('#yaml')!.textContent;
};
const exported = () =>
  load(yaml().replace('YOUR_DEVICE_ID', ROBOT), { schema: YAML11_SCHEMA });
const demoSettings = async (kind: string, fields: Record<string, string>) => {
  choose(kind);
  const { controls, write } = await import('../../demo/form');
  for (const [name, value] of Object.entries(fields)) {
    write(name, value);
    controls(name)[0]!.dispatchEvent(new Event('input', { bubbles: true }));
  }
};

const visualEditor = async (
  editor: LitterRobotCardEditor | LitterRobotPetCardEditor,
  count = 1,
) => {
  editor.hass = {
    ...house({ count, diagnostics: true }),
    language: 'en',
  } as unknown as HomeAssistant;
  let saved: unknown;
  editor.addEventListener('config-changed', (event) => {
    saved = (event as CustomEvent).detail.config;
  });
  const change = await mountEditor(editor);
  return { change, saved: () => saved };
};

const robotEditor = (count = 1) => {
  const editor = new LitterRobotCardEditor();
  const first = { type: 'custom:litter-robot-card', device_id: ROBOT };
  editor.setConfig(first);
  return visualEditor(editor, count);
};

it('quotes a title that either YAML version would read as a number', async () => {
  await demoSettings('full', { title: '1e3' });
  const text = yaml();
  expect(text).toContain("title: '1e3'");
  for (const schema of [YAML11_SCHEMA, CORE_SCHEMA])
    expect(load(text, { schema })).toMatchObject({ title: '1e3' });
  await demoSettings('full', { title: '' });
});

it('exports the same settings as building a multi-robot card in the visual editor', async () => {
  choose('group');
  const config = yaml()
    .replace('YOUR_DEVICE_ID_1', OFFICE)
    .replace('YOUR_DEVICE_ID_2', ROBOT)
    .replace('YOUR_DEVICE_ID_3', HALL);
  const { change, saved } = await robotEditor(3);
  await change('robots', [ROBOT, HALL, OFFICE]);
  await change('title', 'On', `robot_${OFFICE}`);
  await change('title', '2026-12-16', `robot_${ROBOT}`);
  await change('title', 'Door: west', `robot_${HALL}`);
  await change('artwork', 'lr5-pro', `robot_${HALL}`);
  await change('color', 'black', `robot_${HALL}`);
  await change('hopper_artwork', 'installed', `robot_${HALL}`);
  await change('picture', 'none');
  await change('show_actions', true);
  await change('button_style', 'filled');
  await change('show_actions', false);
  await change('controls_style', 'sheet');
  await change('show_controls', false);
  await change('stats', ['total_cycles', 'status']);
  await change('presentation', 'off', 'visits');
  await change('robots', [OFFICE, ROBOT, HALL]);
  expect(load(config, { schema: YAML11_SCHEMA })).toEqual(saved());
});

it('matches Full after hiding an edited picture, buttons and a sensor', async () => {
  await demoSettings('full', {
    title: ' Laundry: west ',
    picture_side: 'end',
    artwork: 'lr5-pro',
    color: 'black',
    hopper_artwork: 'installed',
    picture: 'none',
    button_style: 'filled',
    show_actions: 'false',
    controls_style: 'sheet',
    show_controls: 'false',
    details: 'expanded',
    show_activity: 'false',
    visits: 'off',
  });
  click('[name=stats][value=waste_drawer]');
  click('[name=stats][value=litter_level]');
  click('[name=stats][value=total_cycles]');
  await demoSettings('full', { model: 'lr3' });
  expect(
    document.querySelector<HTMLInputElement>(
      '[name=stats][value=litter_level]',
    )!.disabled,
  ).toBe(true);

  const { change, saved } = await robotEditor();
  await change('title', ' Laundry: west ');
  await change('picture_side', 'end');
  await change('artwork', 'lr5-pro');
  await change('color', 'black');
  await change('hopper_artwork', 'installed');
  await change('picture', 'none');
  await change('button_style', 'filled');
  await change('show_actions', false);
  await change('controls_style', 'sheet');
  await change('show_controls', false);
  await change('details', 'expanded');
  await change('show_activity', false);
  await change('presentation', 'off', 'visits');
  await change('stats', ['waste_drawer', 'litter_level', 'total_cycles']);
  expect(exported()).toEqual(saved());
  const link = new URLSearchParams(location.hash.slice(1));
  expect(link.get('title')).toBe(' Laundry: west ');
  expect(link.get('color')).toBe('black');
  expect(link.get('stats')).toBe('waste_drawer,litter_level,total_cycles');
  expect(link.get('controls_style')).toBe('sheet');
  await demoSettings('full', { model: 'lr5' });
  expect(exported()).toEqual(saved());
});

it('matches Compact with a custom bar layout hidden by a thumbnail', async () => {
  await demoSettings('compact', {
    title: '2026-12-16',
    gauges: 'bars',
    levels: 'side_by_side',
    picture: 'small',
    color: 'black',
    show_actions: 'true',
    button_style: 'filled',
    show_controls: 'true',
    controls_style: 'popover',
  });
  const { change, saved } = await robotEditor();
  await change('layout', 'compact');
  await change('title', '2026-12-16');
  await change('gauges', 'bars');
  await change('levels', 'side_by_side');
  await change('picture', 'small');
  await change('color', 'black');
  await change('show_actions', true);
  await change('button_style', 'filled');
  await change('show_controls', true);
  await change('controls_style', 'popover');
  expect(exported()).toEqual(saved());
  expect(location.hash).toContain('levels=side_by_side');
});

it('matches Pets when graphs are turned off and back on, then keeps pet and sensor choices', async () => {
  await demoSettings('pets', {
    title: 'On',
    show_pets: 'false',
    visits: 'off',
    weight: 'off',
  });
  const editor = new LitterRobotPetCardEditor();
  const initial = { type: 'custom:litter-robot-pet-card', title: '' };
  editor.setConfig(initial);
  const { change, saved } = await visualEditor(editor);
  await change('title', 'On');
  await change('show_pets', false);
  await change('presentation', 'off', 'visits');
  await change('presentation', 'off', 'weight');
  expect(exported()).toEqual(saved());
  expect(location.hash).toContain('show_pets=false');
  expect(
    document.querySelector<HTMLElement>('[data-setting=show_pets]')!.hidden,
  ).toBe(true);

  choose('full');
  choose('pets');
  click('[name=weight]');
  await change('presentation', 'trend', 'weight');
  expect(exported()).toEqual(saved());
  expect(
    document.querySelector<HTMLInputElement>('[name=show_pets]')!.checked,
  ).toBe(false);
  const ada = petSensors('Ada');
  await change('pets', [ada.device]);
  await change('entities', [ada.weight], 'weight');
  await change('collapsed', true, 'weight');
  await change('title', 'Ada');
  expect(saved()).toEqual({
    type: initial.type,
    title: 'Ada',
    show_pets: false,
    pets: [ada.device],
    weight: { entities: [ada.weight], collapsed: true },
    visits: { presentation: 'off' },
  });
});
