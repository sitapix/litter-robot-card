/**
 * The demo draft: everything the demo page has been told, as one plain
 * value. It holds the card shown, what every preview shares, each card's own
 * settings and each preview robot's values. The functions here change it,
 * read it and turn it into a shared link and back. None of them touches the
 * page: `form.ts` shows a draft in the controls and reports each edit.
 */

import { TRANSLATED_LANGUAGES } from '../src/common/localize';
import { DEFAULT_MODEL, MODEL_LABELS } from '../src/common/robot-model';
import { defaultsFor } from '../src/config/choice';
import { offeredChoices, viewOf } from '../src/config/view';
import {
  COMPACT_DEFAULTS,
  type Config,
  DEFAULT_GRAPH_PRESENTATION,
  GROUP_DEFAULTS,
  type Layout,
  PICTURES,
  ROBOT_CHOICES,
  STAT_ITEMS,
} from '../src/types/config';
import { drawerStatus, type PreviewHouse } from './home';
import {
  canFitHopper,
  MAX_PRESET_COUNT,
  type Model,
  ROBOT,
  sample,
} from './house';
import { ACCENT_NAMES } from './theme';

/** The card a preview shows: a layout of the robot card, a grouped card or the pet card. */
export type CardKind = Layout | 'pets' | 'group';

/** What a field of the form holds and which values it takes. */
export type Field =
  | { type: 'choice'; values: readonly string[]; start: string }
  | { type: 'switch'; on: string; off: string; start: string }
  | { type: 'list'; values: readonly string[]; start: string }
  | { type: 'level'; start: string }
  | { type: 'text'; start: string };

const choice = (values: readonly string[], start = values[0]!): Field => ({
  type: 'choice',
  values,
  start,
});
const toggle = (on: string, off: string, start = off): Field => ({
  type: 'switch',
  on,
  off,
  start,
});
const onOff = (start: 'true' | 'false'): Field =>
  toggle('true', 'false', start);
const level = (start: string): Field => ({ type: 'level', start });

/**
 * Every field of the form, in the form's order, with the values it takes and
 * the one it starts with. `demo/index.html` has a control for each, and the
 * shared link lists them in this order. The LitterHopper's choices depend on
 * the model: {@link hopperChoices} gives them.
 */
export const FIELDS: Readonly<Record<string, Field>> = {
  card: choice(['full', 'compact', 'group', 'pets']),
  width: choice(['300', '420', '720'], '420'),
  theme: choice(['light', 'dark']),
  language: choice(TRANSLATED_LANGUAGES),
  model: choice(Object.keys(MODEL_LABELS), DEFAULT_MODEL),
  tab: choice(['status', 'device', 'picture', 'layout', 'details']),
  status: choice([
    'rdy',
    'cd',
    'cst',
    'ccp',
    'p',
    'csi',
    'df1',
    'df2',
    'dfs',
    'pd',
    'sleeping',
    'offline',
  ]),
  show_timing: onOff('true'),
  show_filter_reminder: onOff('true'),
  hopper: choice([], ''),
  power_warning: onOff('false'),
  laser_dirty: onOff('false'),
  filter_due: onOff('false'),
  litter: level(sample(1).litter),
  waste: level(sample(1).waste),
  picture: choice(PICTURES),
  picture_side: choice(['start', 'end']),
  artwork: choice(offeredChoices(undefined, 'artwork')),
  color: choice(['white', 'black']),
  hopper_artwork: choice(offeredChoices(undefined, 'hopper_artwork')),
  title: { type: 'text', start: '' },
  gauges: toggle('tanks', 'bars'),
  levels: toggle('side_by_side', 'stacked'),
  hopper_status: toggle('always', 'attention'),
  show_actions: onOff('true'),
  button_style: choice(['tinted', 'filled']),
  show_controls: onOff('true'),
  controls_style: choice(['card', 'popup', 'popover', 'sheet']),
  details: choice(offeredChoices(undefined, 'details')),
  show_activity: onOff('true'),
  show_pets: onOff('true'),
  weight: toggle(DEFAULT_GRAPH_PRESENTATION, 'off', DEFAULT_GRAPH_PRESENTATION),
  visits: toggle(DEFAULT_GRAPH_PRESENTATION, 'off', DEFAULT_GRAPH_PRESENTATION),
  stats: { type: 'list', values: STAT_ITEMS, start: '' },
  accent: choice(['', ...ACCENT_NAMES]),
};

/**
 * The fields that are settings of the card, in the order the config lists
 * them. Each card keeps its own. The form marks their rows `data-setting`.
 */
export const SETTINGS: readonly string[] = [
  'show_timing',
  'show_filter_reminder',
  'picture',
  'picture_side',
  'artwork',
  'color',
  'hopper_artwork',
  'title',
  'gauges',
  'levels',
  'hopper_status',
  'show_actions',
  'button_style',
  'show_controls',
  'controls_style',
  'details',
  'show_activity',
  'show_pets',
  'weight',
  'visits',
  'stats',
];
const SETTING_NAMES: ReadonlySet<string> = new Set(SETTINGS);

/** What the page keeps on the pet card, which has no robot to pretend. */
const PET_PAGE: readonly string[] = [
  'card',
  'width',
  'theme',
  'language',
  'accent',
];

// A robot's simulated readings. Only these and its title and picture choices
// follow the robot row being edited. Layout and details stay shared.
const READINGS = [
  'model',
  'litter',
  'waste',
  'status',
  'hopper',
  'power_warning',
  'laser_dirty',
  'filter_due',
] as const;
const ROBOT_FIELDS = [...READINGS, 'title', ...ROBOT_CHOICES] as const;
type RobotField = (typeof ROBOT_FIELDS)[number];
const robotField = (name: string): name is RobotField =>
  ROBOT_FIELDS.some((field) => field === name);

/** A preview robot's own values: its model, readings, title and picture choices. */
export type RobotValues = Readonly<Record<RobotField, string>> & {
  readonly model: Model;
};

/** One simulated robot. Its number names its sample device wherever its row sits. */
export interface PreviewRobot {
  readonly number: number;

  /** The device id of the sample robot */
  readonly robot: string;

  /** The sample robot's own name, shown while it has no title */
  readonly name: string;
  readonly values: RobotValues;
}

/** A robot the preview shows, and whether the form is editing it. */
export interface ShownRobot extends PreviewRobot {
  readonly editing: boolean;
}

type Values = Readonly<Record<string, string>>;

/** Everything the demo page has been told. */
export interface DemoDraft {
  /** The visitor's own theme, which the theme starts as */
  readonly scheme: 'light' | 'dark';

  /**
   * What every card shares: the card shown (`card`), the preview width,
   * theme, language, accent and open tab, and the readings of the one robot
   * the full, compact and pet cards preview.
   */
  readonly shared: Values;

  /** Each card's own settings, kept from the first time it is shown */
  readonly settings: Readonly<Partial<Record<CardKind, Values>>>;

  /** The grouped card's preview robots, in the card's order */
  readonly robots: readonly PreviewRobot[];

  /** The number of the robot row being edited */
  readonly editing: number;

  /** The number the next added robot takes */
  readonly next: number;

  /**
   * The picture size, settings style and action buttons chosen on the
   * grouped card. They outlast a change between one robot and several, which
   * start from different values, and the picture the form shows in its
   * place when a row has no room for it.
   */
  readonly chosen: Values;
}

const starts = (defaults: object): Values =>
  Object.fromEntries(
    Object.entries(defaults).map(([name, value]) => [name, String(value)]),
  );

/** What the compact and grouped cards start with in place of the form's own start. */
const COMPACT_START = starts(COMPACT_DEFAULTS);
const GROUP_START = starts(GROUP_DEFAULTS);

/** What a field holds before anything is chosen. */
const initial = (draft: DemoDraft, name: string): string =>
  name === 'theme' ? draft.scheme : (FIELDS[name]?.start ?? '');

/**
 * The card a draft shows.
 * @param {DemoDraft} draft - The draft
 * @returns {CardKind} Its card
 */
export const kindOf = (draft: DemoDraft): CardKind =>
  draft.shared['card'] as CardKind;

/**
 * What a field holds before anything is chosen, on the card shown. Compact
 * starts with tanks and hides the picture and buttons. A grouped card of
 * several robots starts with thumbnails and a popup.
 */
const startOf = (draft: DemoDraft, name: string): string => {
  const kind = kindOf(draft);
  const own =
    kind === 'compact'
      ? COMPACT_START[name]
      : kind === 'group' && draft.robots.length !== 1
        ? GROUP_START[name]
        : undefined;
  return own ?? initial(draft, name);
};

/**
 * The LitterHopper states a model can be given. The same refill warning
 * comes from different readings on the LR4 and LR5.
 * @param {Model} model - The preview model
 * @returns {{ value: string; label: string }[]} Its choices, none for a model without a hopper
 */
export const hopperChoices = (
  model: Model,
): { value: string; label: string }[] => {
  if (!canFitHopper(model)) return [];
  const lr4 = model === 'lr4';
  return [
    { value: '', label: 'Not fitted' },
    { value: lr4 ? 'enabled' : 'ready', label: lr4 ? 'Enabled' : 'Ready' },
    {
      value: lr4 ? 'empty' : 'litter_low',
      label: lr4 ? 'Empty' : 'Litter low',
    },
    ...(lr4
      ? [{ value: 'motor_fault_short', label: 'Motor fault' }]
      : [
          { value: 'jammed', label: 'Jammed' },
          { value: 'offline', label: 'Offline' },
        ]),
    { value: 'disabled', label: 'Disabled' },
  ];
};

/** The hopper state a model takes over from another model's. */
const hopperFor = (model: Model, previous: string): string => {
  const offered = hopperChoices(model).map(({ value }) => value);
  if (!offered.length) return '';
  const lr4 = model === 'lr4';
  if (['enabled', 'ready'].includes(previous)) return lr4 ? 'enabled' : 'ready';
  if (['empty', 'litter_low'].includes(previous))
    return lr4 ? 'empty' : 'litter_low';
  return offered.includes(previous) ? previous : '';
};

// A slider keeps a whole percentage, and the middle for anything unreadable.
const NUMBER = /^-?(\d+|\d*\.\d+)([eE][-+]?\d+)?$/;
const percentage = (value: string): string =>
  NUMBER.test(value)
    ? String(Math.round(Math.min(100, Math.max(0, Number(value)))))
    : '50';

/**
 * A value as its field would hold it, or undefined when the field does not
 * offer it, as from an old link: the field then stays as it was.
 */
const clean = (
  name: string,
  value: string,
  model: Model,
): string | undefined => {
  const field = FIELDS[name];
  if (!field) return undefined;
  switch (field.type) {
    case 'choice': {
      const values =
        name === 'hopper'
          ? hopperChoices(model).map((item) => item.value)
          : field.values;
      return values.includes(value) ? value : undefined;
    }
    case 'switch':
      return value.split(',').includes(field.on) ? field.on : field.off;
    case 'list': {
      // in the order given, as Home Assistant's ordered picker saves them
      const listed = value.split(',');
      return listed
        .filter(
          (item, at) =>
            field.values.includes(item) && listed.indexOf(item) === at,
        )
        .join(',');
    }
    case 'level':
      return percentage(value);
    case 'text':
      return value.replace(/[\r\n]/g, '');
  }
};

/**
 * What a draft holds under a field's name: the value of the robot row being
 * edited for a robot's own field on a grouped card, the shown card's own
 * value for a setting, and the shared value otherwise.
 * @param {DemoDraft} draft - The draft
 * @param {string} name - The field
 * @returns {string} Its value, as the shared link writes it
 */
export const held = (draft: DemoDraft, name: string): string => {
  const kind = kindOf(draft);
  if (kind === 'group' && robotField(name)) {
    const row = draft.robots.find((item) => item.number === draft.editing);
    return row?.values[name] ?? '';
  }
  if (SETTING_NAMES.has(name)) return draft.settings[kind]?.[name] ?? '';
  return draft.shared[name] ?? '';
};

/** Stores a value where {@link held} reads it. */
const set = (draft: DemoDraft, name: string, value: string): DemoDraft => {
  const kind = kindOf(draft);
  if (kind === 'group' && robotField(name)) {
    return {
      ...draft,
      robots: draft.robots.map((row) =>
        row.number === draft.editing
          ? { ...row, values: { ...row.values, [name]: value } }
          : row,
      ),
    };
  }
  if (SETTING_NAMES.has(name)) {
    return {
      ...draft,
      settings: {
        ...draft.settings,
        [kind]: { ...draft.settings[kind], [name]: value },
      },
    };
  }
  return { ...draft, shared: { ...draft.shared, [name]: value } };
};

/** Stores a value its field offers. Any other leaves the draft as it was. */
const put = (draft: DemoDraft, name: string, value: string): DemoDraft => {
  const cleaned = clean(name, value, held(draft, 'model') as Model);
  return cleaned === undefined ? draft : set(draft, name, cleaned);
};

const robotValues = (get: (name: RobotField) => string): RobotValues =>
  Object.fromEntries(
    ROBOT_FIELDS.map((name) => [name, get(name)]),
  ) as RobotValues;

/** What a sample robot starts with. The second is black, to tell two apart. */
const defaults = (number: number): RobotValues => {
  const { model, litter, waste } = sample(number);
  return {
    ...robotValues((name) => FIELDS[name]?.start ?? ''),
    model,
    litter,
    waste,
    ...(number === 2 && { color: 'black' }),
  };
};

const newRobot = (number: number): PreviewRobot => {
  const { robot, name } = sample(number);
  return { number, robot, name, values: defaults(number) };
};

/**
 * A robot row's name as the list and the YAML guide show it.
 * @param {PreviewRobot} row - The preview robot
 * @returns {string} Its title, or its sample's name
 */
export const labelOf = (row: PreviewRobot): string =>
  row.values.title.trim() || row.name;

/**
 * The robots the preview shows: each robot row of a grouped card, or the one
 * robot the other cards preview.
 * @param {DemoDraft} draft - The draft
 * @returns {ShownRobot[]} The robots, in the card's order
 */
export const previewRobots = (draft: DemoDraft): ShownRobot[] =>
  kindOf(draft) === 'group'
    ? draft.robots.map((row) => ({
        ...row,
        editing: row.number === draft.editing,
      }))
    : [
        {
          ...newRobot(1),
          values: robotValues((name) => held(draft, name)),
          editing: true,
        },
      ];

/**
 * The robot the form is editing: the selected robot row of a grouped card,
 * or the one robot of the other cards.
 * @param {DemoDraft} draft - The draft
 * @returns {ShownRobot} That robot
 */
export const editedRobot = (draft: DemoDraft): ShownRobot =>
  previewRobots(draft).find((row) => row.editing)!;

/**
 * The household a draft describes: the preview's robots and its theme.
 * @param {DemoDraft} draft - The draft
 * @returns {PreviewHouse} The options `Home` builds from
 */
export const houseOptions = (draft: DemoDraft): PreviewHouse => ({
  robots: previewRobots(draft).map(({ number, values }) => ({
    number,
    model: values.model,
    hopper: canFitHopper(values.model) && !!values.hopper,
    diagnostics: true,
  })),
  dark: held(draft, 'theme') === 'dark',
});

/** Where a grouped card's choice starts, for one robot or for several. */
const groupStart = (draft: DemoDraft, name: string, several: boolean): string =>
  (several ? GROUP_START[name] : undefined) ?? initial(draft, name);

/**
 * Remembers a choice made on the grouped card, so the form can show the
 * thumbnail a row draws while the saved picture stays medium. A choice back
 * at its start is forgotten, unless a link said it.
 */
const keepChoice = (
  draft: DemoDraft,
  name: string,
  restored = false,
): DemoDraft => {
  if (!(name in GROUP_START)) return draft;
  const value = held(draft, name);
  const chosen = { ...draft.chosen };
  if (!restored && value === groupStart(draft, name, draft.robots.length > 1))
    delete chosen[name];
  else chosen[name] = value;
  return { ...draft, chosen };
};

/** One robot and several start from different choices: show the right ones. */
const changeStarts = (draft: DemoDraft, several: boolean): DemoDraft =>
  Object.keys(GROUP_START).reduce(
    (next, name) =>
      put(next, name, draft.chosen[name] ?? groupStart(draft, name, several)),
    draft,
  );

/** A link's value for one robot. The first robot's have no prefix. */
const param = (number: number, name: string): string =>
  number === 1 ? name : `r${number}.${name}`;

/**
 * Builds the grouped card's robot rows the first time it is shown: from a
 * link, or two samples, the first with the readings of the one robot shown
 * until now.
 */
const withRobots = (draft: DemoDraft, view?: URLSearchParams): DemoDraft => {
  const order = [
    ...new Set(
      view
        ?.get('order')
        ?.split(',')
        .map(Number)
        .filter((n) => Number.isSafeInteger(n) && n > 0 && n < 1_000_000),
    ),
  ];
  // Only a short preset link needs a count. Longer lists carry each ID explicitly.
  const count = Number(view?.get('count'));
  if (!order.length) {
    const size =
      Number.isInteger(count) && count > 0 && count <= MAX_PRESET_COUNT
        ? count
        : 2;
    for (let n = 1; n <= size; n++) order.push(n);
  }
  const robots = order.map((number): PreviewRobot => {
    const row = newRobot(number);
    const values: Record<string, string> = { ...row.values };
    if (!view && number === 1) {
      for (const name of READINGS) values[name] = draft.shared[name]!;
    }
    for (const name of view ? ROBOT_FIELDS : []) {
      const said = view?.get(param(number, name));
      if (said === null || said === undefined || name === 'hopper') continue;
      values[name] =
        clean(name, said, values['model'] as Model) ?? values[name]!;
    }
    values['hopper'] = hopperFor(
      values['model'] as Model,
      view ? (view.get(param(number, 'hopper')) ?? '') : values['hopper']!,
    );
    return { ...row, values: values as RobotValues };
  });
  const edit = Number(view?.get('edit'));
  return {
    ...draft,
    robots,
    editing: (robots.find((row) => row.number === edit) ?? robots[0]!).number,
    next: Math.max(draft.next, ...order.map((number) => number + 1)),
  };
};

/**
 * Shows another card. Each card keeps its own settings. The pretend robot,
 * preview width, theme and language stay the same across the cards.
 */
const follow = (
  draft: DemoDraft,
  kind: CardKind,
  view?: URLSearchParams,
): DemoDraft => {
  let next: DemoDraft = { ...draft, shared: { ...draft.shared, card: kind } };
  if (kind === 'group' && !next.robots.length) next = withRobots(next, view);
  if (next.settings[kind]) return next;
  const shown = next;
  return {
    ...next,
    settings: {
      ...next.settings,
      [kind]: Object.fromEntries(
        SETTINGS.map((name) => [name, startOf(shown, name)]),
      ),
    },
  };
};

/**
 * A draft with nothing chosen yet: the full card of the first sample robot.
 * @param {'light' | 'dark'} [scheme] - The visitor's own theme
 * @returns {DemoDraft} The starting draft
 */
export const newDraft = (scheme: DemoDraft['scheme'] = 'light'): DemoDraft => {
  const blank: DemoDraft = {
    scheme,
    shared: {},
    settings: {},
    robots: [],
    editing: 0,
    next: 1,
    chosen: {},
  };
  const shared = Object.fromEntries(
    Object.keys(FIELDS)
      .filter((name) => !SETTING_NAMES.has(name))
      .map((name) => [name, initial(blank, name)]),
  );
  return follow({ ...blank, shared }, shared['card'] as CardKind);
};

/**
 * Applies one edit, as the visitor makes it in the form. A value the field
 * does not offer changes nothing. Choosing a card shows that card with its
 * own settings, and choosing a model carries the hopper state over to it.
 * @param {DemoDraft} draft - The draft
 * @param {string} name - The field edited
 * @param {string} value - Its new value, as the shared link writes it
 * @returns {DemoDraft} The draft after the edit
 */
export const edit = (
  draft: DemoDraft,
  name: string,
  value: string,
): DemoDraft => {
  if (name === 'card') {
    const kind = clean(name, value, DEFAULT_MODEL) as CardKind | undefined;
    return kind && kind !== kindOf(draft) ? follow(draft, kind) : draft;
  }
  let next = put(draft, name, value);
  if (name === 'model') {
    const model = held(next, 'model') as Model;
    next = set(next, 'hopper', hopperFor(model, held(next, 'hopper')));
  }
  return kindOf(next) === 'group' ? keepChoice(next, name) : next;
};

/**
 * Selects the robot row the form edits.
 * @param {DemoDraft} draft - The draft
 * @param {number} number - The preview robot's number
 * @returns {DemoDraft} The draft editing that robot
 */
export const selectRobot = (draft: DemoDraft, number: number): DemoDraft =>
  draft.robots.some((row) => row.number === number)
    ? { ...draft, editing: number }
    : draft;

/**
 * Adds the next sample robot to the end of the grouped card and selects it.
 * @param {DemoDraft} draft - The draft
 * @returns {DemoDraft} The draft with the new robot row
 */
export const addRobot = (draft: DemoDraft): DemoDraft => {
  const from = draft.robots.length === 1 ? changeStarts(draft, true) : draft;
  const row = newRobot(from.next);
  return {
    ...from,
    robots: [...from.robots, row],
    editing: row.number,
    next: from.next + 1,
  };
};

/**
 * Moves the selected robot row up or down the grouped card. Its values move
 * with it.
 * @param {DemoDraft} draft - The draft
 * @param {number} offset - Rows to move by: -1 is up, 1 is down
 * @returns {DemoDraft} The draft in the new order
 */
export const moveRobot = (draft: DemoDraft, offset: number): DemoDraft => {
  const robots = [...draft.robots];
  const index = robots.findIndex((row) => row.number === draft.editing);
  const [row] = robots.splice(index, 1);
  robots.splice(index + offset, 0, row!);
  return { ...draft, robots };
};

/**
 * Removes the selected robot row and selects the one that takes its place.
 * The last robot stays.
 * @param {DemoDraft} draft - The draft
 * @returns {DemoDraft} The draft without that robot
 */
export const removeRobot = (draft: DemoDraft): DemoDraft => {
  const index = draft.robots.findIndex((row) => row.number === draft.editing);
  if (draft.robots.length < 2 || index < 0) return draft;
  const robots = draft.robots.filter((_, at) => at !== index);
  const left: DemoDraft = {
    ...draft,
    robots,
    editing: robots[Math.min(index, robots.length - 1)]!.number,
  };
  return robots.length === 1 ? changeStarts(left, false) : left;
};

/**
 * Takes in what a robot did by itself, such as a cycle running its course.
 * @param {DemoDraft} draft - The draft
 * @param {string} robot - The robot's device id
 * @param {Record<string, string>} changes - Its new readings, by field
 * @returns {DemoDraft} The draft with those readings
 */
export const reflect = (
  draft: DemoDraft,
  robot: string,
  changes: Record<string, string>,
): DemoDraft => {
  if (kindOf(draft) !== 'group') {
    return Object.entries(changes).reduce(
      (next, [name, value]) => put(next, name, value),
      draft,
    );
  }
  return {
    ...draft,
    robots: draft.robots.map((row) => {
      if (row.robot !== robot) return row;
      const values: Record<string, string> = { ...row.values };
      for (const [name, value] of Object.entries(changes)) {
        if (robotField(name))
          values[name] = clean(name, value, row.values.model) ?? values[name]!;
      }
      return { ...row, values: values as RobotValues };
    }),
  };
};

/** Keep the drawer level and status in agreement after a change or reload. */
const settleDrawer = (draft: DemoDraft, changed?: string): DemoDraft => {
  const status = held(draft, 'status');
  if (!['rdy', 'df1', 'df2', 'dfs'].includes(status)) return draft;
  const model = held(draft, 'model') as Model;
  const examples: Record<string, string> = {
    rdy: initial(draft, 'waste'),
    df1: '85',
    df2: '95',
    dfs: '100',
  };
  const picked = changed === 'status' || (!changed && status !== 'rdy');
  const next =
    picked && drawerStatus(Number(held(draft, 'waste')), model) !== status
      ? put(draft, 'waste', examples[status]!)
      : draft;
  return put(next, 'status', drawerStatus(Number(held(next, 'waste')), model));
};

/**
 * The picture sizes and settings styles the shown card has room for.
 * @param {DemoDraft} draft - The draft
 * @returns {{ sized: Config; pictures: readonly string[]; styles: readonly string[] }} The card as far as its size goes, and what it offers
 */
export const offeredSizes = (
  draft: DemoDraft,
): {
  sized: Config;
  pictures: readonly string[];
  styles: readonly string[];
} => {
  const kind = kindOf(draft);
  const chosen = held(draft, 'picture');
  const picture = PICTURES.find((value) => value === chosen);
  const sized: Config = {
    ...(kind === 'group'
      ? { robots: draft.robots.map((row) => ({ device_id: row.robot })) }
      : { device_id: ROBOT }),
    layout: kind === 'compact' ? kind : 'full',
    ...(picture && { picture }),
  };
  return {
    sized,
    pictures: offeredChoices(sized, 'picture'),
    styles: offeredChoices(sized, 'controls_style'),
  };
};

/**
 * A card offers the pictures and settings styles it has room for. One it
 * has no room for gives way to the one the card would draw in its place.
 */
const settleSizes = (draft: DemoDraft): DemoDraft => {
  const { sized, pictures, styles } = offeredSizes(draft);
  let next = draft;
  if (!styles.includes(held(next, 'controls_style')))
    next = put(next, 'controls_style', defaultsFor(sized).controls_style);
  if (!pictures.includes(held(next, 'picture')))
    next = put(next, 'picture', viewOf(sized).picture);
  return next;
};

/**
 * Brings a draft into agreement with itself before it is shown: the drawer
 * level with the status, the picture size and settings style with what the
 * card has room for, and the open tab with the tabs the card has.
 * @param {DemoDraft} draft - The draft
 * @param {string} [changed] - The field just edited, or none on first load
 * @returns {DemoDraft} The settled draft
 */
export const settle = (draft: DemoDraft, changed?: string): DemoDraft => {
  const next = settleSizes(settleDrawer(draft, changed));
  // the compact card has no details
  return kindOf(next) === 'compact' && held(next, 'tab') === 'details'
    ? put(next, 'tab', 'layout')
    : next;
};

/** What a link to this draft may leave out or must skip. */
export interface LinkScope {
  /** The settings the shown card offers */
  offered: ReadonlySet<string>;

  /** The readings the previewed robot does not have */
  absent: ReadonlySet<string>;
}

/** Adds the grouped card's robot rows to a link. */
const rememberRobots = (draft: DemoDraft, view: URLSearchParams): void => {
  const { robots } = draft;
  for (const [name, value] of Object.entries(draft.chosen))
    view.set(name, value);
  if (
    robots.length > MAX_PRESET_COUNT ||
    robots.some((row, i) => row.number !== i + 1)
  ) {
    view.set('order', robots.map((row) => row.number).join(','));
  } else if (robots.length !== 2) view.set('count', String(robots.length));
  if (draft.editing !== robots[0]?.number)
    view.set('edit', String(draft.editing));
  for (const { number, values } of robots) {
    const start = defaults(number);
    for (const name of ROBOT_FIELDS) {
      if (values[name] !== start[name])
        view.set(param(number, name), values[name]);
    }
  }
};

/**
 * The shared link for a draft: every value that differs from where the
 * shown card starts, under the names and values the YAML uses. It keeps the
 * same settings as the YAML, even for hidden fields.
 * @param {DemoDraft} draft - The draft
 * @param {LinkScope} scope - What the shown card offers and the robot lacks
 * @returns {string} The link's settings, without the leading `#`
 */
export const linkOf = (
  draft: DemoDraft,
  { offered, absent }: LinkScope,
): string => {
  const kind = kindOf(draft);
  const view = new URLSearchParams();
  for (const name of Object.keys(FIELDS)) {
    if (kind === 'group' && robotField(name)) continue;
    if (SETTING_NAMES.has(name)) {
      if (kind === 'pets' && !offered.has(name)) continue;
    } else if (kind === 'pets' && !PET_PAGE.includes(name)) {
      continue;
    } else if (kind !== 'group' && absent.has(name)) continue;
    const value = held(draft, name);
    if (value !== startOf(draft, name)) view.set(name, value);
  }
  if (kind === 'group') rememberRobots(draft, view);
  return String(view);
};

/**
 * The draft a shared link describes. A value a field does not offer, as
 * from an old link, leaves the field where it starts.
 * @param {string} link - The link's settings, without the leading `#`
 * @param {'light' | 'dark'} [scheme] - The visitor's own theme
 * @returns {DemoDraft} The restored draft
 */
export const fromLink = (
  link: string,
  scheme?: DemoDraft['scheme'],
): DemoDraft => {
  const view = new URLSearchParams(link);
  let draft = newDraft(scheme);
  // the card first: it decides where the rest starts from
  const kind = clean('card', view.get('card') ?? '', DEFAULT_MODEL);
  draft = put(draft, 'model', view.get('model') ?? DEFAULT_MODEL);
  const model = held(draft, 'model') as Model;
  draft = set(draft, 'hopper', hopperFor(model, view.get('hopper') ?? ''));
  draft = follow(draft, (kind as CardKind | undefined) ?? kindOf(draft), view);
  const grouped = kindOf(draft) === 'group';
  for (const [name, value] of view) {
    if (name === 'card' || (grouped && robotField(name))) continue;
    draft = put(draft, name, value);
    if (grouped && held(draft, name) === value)
      draft = keepChoice(draft, name, true);
  }
  return draft;
};
