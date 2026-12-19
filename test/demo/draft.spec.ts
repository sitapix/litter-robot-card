import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import type { HomeAssistant } from '@hass/types';
import { describe, expect, it } from 'vitest';
import {
  addRobot,
  type DemoDraft,
  edit,
  editedRobot,
  FIELDS,
  fromLink,
  held,
  houseOptions,
  kindOf,
  labelOf,
  linkOf,
  moveRobot,
  newDraft,
  previewRobots,
  reflect,
  removeRobot,
  selectRobot,
  settle,
} from '../../demo/draft';
import { house } from '../../demo/house';
import { settingsFor } from '../../demo/settings';

/** The demo settings a draft comes to, on the household it describes. */
const settingsOf = (draft: DemoDraft) => {
  const hass = house(houseOptions(draft)) as unknown as HomeAssistant;
  return settingsFor(
    draft,
    previewRobots(draft).map(
      ({ robot }) => scoopDroppings(hass, { device_id: robot })!,
    ),
  );
};

/** A draft's shared link, as the page writes it after an edit. */
const link = (draft: DemoDraft) => linkOf(draft, settingsOf(draft));

/** Several edits in a row, settled as the page settles each one. */
const edits = (draft: DemoDraft, changes: Record<string, string>) =>
  Object.entries(changes).reduce(
    (next, [name, value]) => settle(edit(next, name, value), name),
    draft,
  );

const params = (text: string) =>
  Object.fromEntries(new URLSearchParams(text.replace(/^#/, '')));

/** Every field as the form would show it. */
const shown = (draft: DemoDraft) =>
  Object.fromEntries(
    Object.keys(FIELDS).map((name) => [name, held(draft, name)]),
  );

const numbers = (draft: DemoDraft) => draft.robots.map((row) => row.number);

describe('a shared link', () => {
  it('is empty for a draft with nothing chosen', () => {
    const draft = settle(newDraft());
    expect(kindOf(draft)).toBe('full');
    expect(link(draft)).toBe('');
    expect(shown(settle(fromLink('')))).toEqual(shown(draft));
  });

  it('starts the theme from the visitor’s own and leaves it out', () => {
    const dark = settle(newDraft('dark'));
    expect(held(dark, 'theme')).toBe('dark');
    expect(link(dark)).toBe('');
    expect(link(edit(dark, 'theme', 'light'))).toBe('theme=light');
    expect(held(fromLink('theme=light', 'dark'), 'theme')).toBe('light');
  });

  it('round trips the full card', () => {
    const draft = edits(newDraft(), {
      title: ' Laundry: west ',
      model: 'lr4',
      hopper: 'empty',
      waste: '63',
      picture: 'none',
      show_actions: 'false',
      controls_style: 'sheet',
      stats: 'waste_drawer,litter_level,total_cycles',
      width: '720',
      accent: 'teal',
    });
    const text = link(draft);
    expect(params(text)).toEqual({
      width: '720',
      model: 'lr4',
      hopper: 'empty',
      waste: '63',
      picture: 'none',
      title: ' Laundry: west ',
      show_actions: 'false',
      controls_style: 'sheet',
      stats: 'waste_drawer,litter_level,total_cycles',
      accent: 'teal',
    });
    const restored = settle(fromLink(text));
    expect(shown(restored)).toEqual(shown(draft));
    expect(link(restored)).toBe(text);
    expect(settingsOf(restored).config).toEqual(settingsOf(draft).config);
  });

  it('round trips the compact card from its own starting values', () => {
    const text = 'card=compact&title=Laundry%3A&gauges=bars';
    const draft = settle(fromLink('card=compact&gauges=bars&title=Laundry%3A'));
    // compact starts with tanks and without the picture and buttons
    expect(held(draft, 'picture')).toBe('none');
    expect(held(draft, 'show_actions')).toBe('false');
    expect(link(draft)).toBe(text);
    expect(settingsOf(draft).config).toEqual({
      type: 'custom:litter-robot-card',
      device_id: 'robot-device',
      layout: 'compact',
      title: 'Laundry:',
      gauges: 'bars',
    });
    expect(link(edit(draft, 'gauges', 'tanks'))).toBe(
      'card=compact&title=Laundry%3A',
    );
  });

  it('round trips a grouped card with reordered robots', () => {
    const text =
      'card=group&order=6,2,4,3,5&edit=4&r6.model=lr3&r6.title=Patio&r6.waste=63&r4.model=lr5-pro&r4.color=black&r4.hopper=ready&r4.artwork=lr4&r4.hopper_artwork=installed&r3.status=ccp&picture=none&show_controls=false&controls_style=sheet&button_style=filled&stats=hopper_connected,total_cycles';
    const draft = settle(fromLink(text));
    expect(numbers(draft)).toEqual([6, 2, 4, 3, 5]);
    expect(draft.editing).toBe(4);
    expect(editedRobot(draft)).toMatchObject({
      robot: 'basement-device',
      values: { model: 'lr5-pro', hopper: 'ready', color: 'black' },
    });
    expect(draft.robots[0]!.values).toMatchObject({
      model: 'lr3',
      title: 'Patio',
      waste: '63',
    });
    const written = link(draft);
    expect(params(written)).toEqual(params(text));
    const again = settle(fromLink(written));
    expect(again.robots).toEqual(draft.robots);
    expect(shown(again)).toEqual(shown(draft));
    expect(link(again)).toBe(written);
  });

  it('writes a short grouped link as a count and a long or moved one as an order', () => {
    let draft = settle(edit(newDraft(), 'card', 'group'));
    expect(link(draft)).toBe('card=group');
    draft = addRobot(draft);
    expect(params(link(draft))).toEqual({
      card: 'group',
      count: '3',
      edit: '3',
    });
    draft = moveRobot(draft, -1);
    expect(params(link(draft))).toEqual({
      card: 'group',
      order: '1,3,2',
      edit: '3',
    });
    expect(numbers(fromLink('card=group&count=4'))).toEqual([1, 2, 3, 4]);
    expect(numbers(fromLink('card=group&count=0'))).toEqual([1, 2]);
    expect(numbers(fromLink('card=group&order=3,3,x,-1,7'))).toEqual([3, 7]);
  });

  it('round trips the pet card and leaves the robot out', () => {
    const full = edits(newDraft(), { model: 'lr3', title: 'Laundry' });
    const pets = edits(full, { card: 'pets', weight: 'off', language: 'de' });
    const text = link(pets);
    expect(text).toBe('card=pets&language=de&weight=off');
    const restored = settle(fromLink(text));
    expect(link(restored)).toBe(text);
    expect(settingsOf(restored).config).toEqual({
      type: 'custom:litter-robot-pet-card',
      weight: { presentation: 'off' },
    });
  });

  it('leaves out a reading the previewed robot does not have', () => {
    const lr5 = edits(newDraft(), { hopper: 'ready', litter: '40' });
    expect(params(link(lr5))).toEqual({ hopper: 'ready', litter: '40' });
    // the LR3 has neither a hopper nor a litter level sensor
    const lr3 = settle(edit(lr5, 'model', 'lr3'), 'model');
    expect(params(link(lr3))).toEqual({ model: 'lr3' });
  });

  it('keeps a field where it starts when an old link says a value it does not offer', () => {
    const draft = fromLink(
      'card=tiny&model=lr9&picture=huge&status=zzz&litter=150&waste=abc&stats=bogus,status,status,last_seen&gauges=1&nonsense=1',
    );
    expect(kindOf(draft)).toBe('full');
    expect(held(draft, 'model')).toBe('lr5');
    expect(held(draft, 'picture')).toBe('large');
    expect(held(draft, 'status')).toBe('rdy');
    expect(held(draft, 'litter')).toBe('100');
    expect(held(draft, 'waste')).toBe('50');
    expect(held(draft, 'stats')).toBe('status,last_seen');
    expect(held(draft, 'gauges')).toBe('bars');
  });

  it('carries a hopper state over to the model’s own reading', () => {
    expect(held(fromLink('model=lr4&hopper=ready'), 'hopper')).toBe('enabled');
    expect(held(fromLink('hopper=empty'), 'hopper')).toBe('litter_low');
    expect(held(fromLink('model=lr3&hopper=ready'), 'hopper')).toBe('');
    const lr4 = edit(edit(newDraft(), 'hopper', 'jammed'), 'model', 'lr4');
    expect(held(lr4, 'hopper')).toBe('');
  });
});

describe('switching cards', () => {
  it('keeps each card’s own settings and shares the page and the robot', () => {
    let draft = edits(newDraft(), { title: 'Full', details: 'expanded' });
    draft = edits(draft, { card: 'compact', title: 'Small', gauges: 'bars' });
    draft = edits(draft, { card: 'pets', title: 'Cats', visits: 'off' });
    draft = edits(draft, { card: 'group', show_timing: 'false', width: '300' });
    draft = edits(draft, { model: 'lre' });

    const pick = (kind: string, ...names: string[]) => {
      const there = settle(edit(draft, 'card', kind), 'card');
      return names.map((name) => held(there, name));
    };
    expect(pick('full', 'title', 'details', 'gauges', 'visits')).toEqual([
      'Full',
      'expanded',
      'bars',
      'trend',
    ]);
    expect(pick('compact', 'title', 'details', 'gauges')).toEqual([
      'Small',
      'responsive',
      'bars',
    ]);
    expect(pick('pets', 'title', 'visits', 'show_timing')).toEqual([
      'Cats',
      'off',
      'true',
    ]);
    expect(pick('group', 'show_timing', 'picture', 'model')).toEqual([
      'false',
      'small',
      'lre',
    ]);
    // the width is the page's, and the first robot row's model is its own
    expect(pick('full', 'width', 'model')).toEqual(['300', 'lr5']);
  });

  it('gives the first robot row the readings of the robot shown until then', () => {
    const single = edits(newDraft(), {
      model: 'lr4',
      hopper: 'enabled',
      waste: '55',
      filter_due: 'true',
    });
    const group = settle(edit(single, 'card', 'group'), 'card');
    expect(group.robots.map((row) => row.robot)).toEqual([
      'robot-device',
      'hall-device',
    ]);
    expect(group.robots[0]!.values).toMatchObject({
      model: 'lr4',
      hopper: 'enabled',
      waste: '55',
      filter_due: 'true',
    });
    // the second sample is black, to tell two robots apart
    expect(group.robots[1]!.values).toMatchObject({
      model: 'lr4',
      color: 'black',
      waste: '81',
    });
    const edited = edits(group, { waste: '10' });
    const back = settle(edit(edited, 'card', 'full'), 'card');
    expect(held(back, 'waste')).toBe('55');
    expect(held(edit(back, 'card', 'group'), 'waste')).toBe('10');
  });

  it('moves the open tab off the details the compact card lacks', () => {
    const draft = edits(newDraft(), { tab: 'details', card: 'compact' });
    expect(held(draft, 'tab')).toBe('layout');
  });

  it('keeps the drawer level and the status in agreement', () => {
    const full = edits(newDraft(), { status: 'dfs' });
    expect(held(full, 'waste')).toBe('100');
    expect(held(edits(full, { waste: '40' }), 'status')).toBe('rdy');
    const lr3 = edits(newDraft(), { model: 'lr3', waste: '92' });
    expect(held(lr3, 'status')).toBe('df2');
    // a link whose full drawer also sets the status
    expect(held(settle(fromLink('waste=100')), 'status')).toBe('dfs');
  });
});

describe('the robot rows of a grouped card', () => {
  const group = () => settle(edit(newDraft(), 'card', 'group'), 'card');

  it('keep each robot’s values with it through adding, moving and removing', () => {
    let draft = addRobot(addRobot(group()));
    expect(numbers(draft)).toEqual([1, 2, 3, 4]);
    expect(draft.editing).toBe(4);
    draft = edits(draft, { title: 'Cellar', model: 'lr5-pro', waste: '5' });
    draft = edits(selectRobot(draft, 2), { color: 'white', status: 'ccp' });
    draft = moveRobot(selectRobot(draft, 4), -1);
    draft = moveRobot(draft, -1);
    expect(numbers(draft)).toEqual([1, 4, 2, 3]);
    expect(draft.robots.map(labelOf)).toEqual([
      'Laundry Robot',
      'Cellar',
      'Hall Robot',
      'Office Robot',
    ]);
    expect(draft.robots[1]!).toMatchObject({
      robot: 'basement-device',
      values: { title: 'Cellar', model: 'lr5-pro', waste: '5' },
    });
    expect(draft.robots[2]!.values).toMatchObject({
      color: 'white',
      status: 'ccp',
    });

    // removing the first row selects the one that takes its place
    draft = removeRobot(selectRobot(draft, 1));
    expect(numbers(draft)).toEqual([4, 2, 3]);
    expect(draft.editing).toBe(4);
    expect(held(draft, 'title')).toBe('Cellar');
    // removing the last row selects the new last
    draft = removeRobot(selectRobot(draft, 3));
    expect(draft.editing).toBe(2);
    expect(held(draft, 'status')).toBe('ccp');
    // a removed robot's number is not given out again
    draft = addRobot(draft);
    expect(numbers(draft)).toEqual([4, 2, 5]);
    expect(held(draft, 'title')).toBe('');
    expect(params(link(settle(draft, 'robots')))).toMatchObject({
      order: '4,2,5',
      edit: '5',
      'r4.title': 'Cellar',
      'r4.model': 'lr5-pro',
      'r4.waste': '5',
      'r2.color': 'white',
      'r2.status': 'ccp',
    });
  });

  it('describe the household in the card’s order', () => {
    const draft = edits(moveRobot(addRobot(group()), -2), {
      model: 'lr4',
      hopper: 'enabled',
      theme: 'dark',
    });
    expect(houseOptions(draft)).toEqual({
      robots: [
        { number: 3, model: 'lr4', hopper: true, diagnostics: true },
        { number: 1, model: 'lr5', hopper: false, diagnostics: true },
        { number: 2, model: 'lr4', hopper: false, diagnostics: true },
      ],
      dark: true,
    });
    expect(houseOptions(edit(draft, 'card', 'full')).robots).toEqual([
      { number: 1, model: 'lr5', hopper: false, diagnostics: true },
    ]);
  });

  it('take in what a robot does by itself, selected or not', () => {
    const draft = reflect(group(), 'hall-device', {
      status: 'ccp',
      waste: '87',
      litter: '60',
    });
    expect(draft.editing).toBe(1);
    expect(held(draft, 'status')).toBe('rdy');
    expect(draft.robots[1]!.values).toMatchObject({
      status: 'ccp',
      waste: '87',
      litter: '60',
    });
    const single = reflect(newDraft(), 'robot-device', { status: 'cd' });
    expect(held(single, 'status')).toBe('cd');
  });

  it('start one robot as a full card and several as thumbnails, keeping a choice', () => {
    let draft = group();
    expect(held(draft, 'picture')).toBe('small');
    expect(held(draft, 'controls_style')).toBe('popup');
    draft = settle(removeRobot(selectRobot(draft, 2)), 'robots');
    expect(held(draft, 'picture')).toBe('large');
    expect(settingsOf(draft).config).toEqual({
      type: 'custom:litter-robot-card',
      device_id: 'robot-device',
    });
    draft = edits(draft, { picture: 'medium' });
    draft = settle(addRobot(draft), 'robots');
    // a row draws the thumbnail, and the saved picture stays medium
    expect(held(draft, 'picture')).toBe('small');
    expect(settingsOf(draft).config).toMatchObject({ picture: 'medium' });
    expect(params(link(draft))).toMatchObject({ picture: 'medium' });
    draft = settle(removeRobot(draft), 'robots');
    expect(held(draft, 'picture')).toBe('medium');
  });
});

describe('the config of a grouped card', () => {
  it('lists each robot with its own title and picture choices', () => {
    const draft = settle(
      fromLink(
        'card=group&order=6,2,4,3,5&edit=4&r6.model=lr3&r6.title=Patio&r6.waste=63&r4.model=lr5-pro&r4.color=black&r4.hopper=ready&r4.artwork=lr4&r4.hopper_artwork=installed&r3.status=ccp&picture=none&show_controls=false&controls_style=sheet&button_style=filled&stats=hopper_connected,total_cycles',
      ),
    );
    const settings = settingsOf(draft);
    expect(settings.tag).toBe('litter-robot-card');
    expect(settings.config).toEqual({
      type: 'custom:litter-robot-card',
      picture: 'none',
      show_controls: false,
      controls_style: 'sheet',
      button_style: 'filled',
      stats: ['hopper_connected', 'total_cycles'],
      robots: [
        { device_id: 'robot_6-device', title: 'Patio' },
        { device_id: 'hall-device', color: 'black' },
        {
          device_id: 'basement-device',
          color: 'black',
          artwork: 'lr4',
          hopper_artwork: 'installed',
        },
        { device_id: 'office-device' },
        { device_id: 'guest-device' },
      ],
    });
  });

  it('is two sample robots with nothing chosen', () => {
    const draft = settle(edit(newDraft(), 'card', 'group'), 'card');
    expect(settingsOf(draft).config).toEqual({
      type: 'custom:litter-robot-card',
      robots: [
        { device_id: 'robot-device' },
        { device_id: 'hall-device', color: 'black' },
      ],
    });
  });
});
