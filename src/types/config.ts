import type { RobotEntities } from './types';

/** Every stat the details can list, in the order the editor offers them. */
export const STAT_ITEMS = [
  'pet_weight',
  'next_filter_replacement',
  'scoops_saved',
  'total_cycles',
  'status_changed',
  'last_seen',
  'status',
  'litter_level',
  'waste_drawer',
  'hopper_status',
  'hopper_connected',
] as const satisfies readonly (keyof RobotEntities | 'status_changed')[];

/** A stat in the details (order in `stats` controls display order). */
export type StatItem = (typeof STAT_ITEMS)[number];

/** Every robot artwork color. */
export const ROBOT_COLORS = ['white', 'black'] as const;
export type RobotColor = (typeof ROBOT_COLORS)[number];

/** The two pet metrics a graph section can show. */
export const PET_METRICS = ['weight', 'visits'] as const;
export type PetMetric = (typeof PET_METRICS)[number];

/**
 * How a graph section shows its metric: hidden, as the card's seven-day
 * trend, or as Home Assistant's own `history-graph` (live states) or
 * `statistics-graph` (long-term statistics).
 */
export const GRAPH_PRESENTATIONS = [
  'off',
  'trend',
  'history',
  'statistics',
] as const;
export type GraphPresentation = (typeof GRAPH_PRESENTATIONS)[number];
export const DEFAULT_GRAPH_PRESENTATION: GraphPresentation = 'trend';

/** The presentations that wrap one of Home Assistant's graph cards. */
export type GraphType = Extract<GraphPresentation, 'history' | 'statistics'>;

/** Aggregation period for a statistics graph. `auto` lets HA pick. */
export const STATISTIC_PERIODS = [
  'auto',
  '5minute',
  'hour',
  'day',
  'week',
  'month',
] as const;
export type StatisticPeriod = (typeof STATISTIC_PERIODS)[number];

/** Statistic series plotted by a statistics graph. */
export const STATISTIC_TYPES = [
  'change',
  'state',
  'sum',
  'min',
  'max',
  'mean',
] as const;
export type StatisticType = (typeof STATISTIC_TYPES)[number];

/** Chart style for a statistics graph. */
export const CHART_TYPES = ['line', 'line-stack', 'bar', 'bar-stack'] as const;
export type ChartType = (typeof CHART_TYPES)[number];

/**
 * Options for one pet graph section (`weight` / `visits`), on either card.
 * Automatic trends can share a pet row. Separate graphs have their own heading.
 */
export interface GraphSectionConfig {
  /** How the section shows its metric. Defaults to the seven-day trend. */
  presentation?: GraphPresentation;

  /**
   * Entity ids to plot. When omitted, the card uses every pet's sensor for
   * the metric.
   */
  entities?: string[];

  /**
   * Start the section closed. Viewers can open it; the choice lasts for the
   * session and resets on reload. Defaults to `false`.
   */
  collapsed?: boolean;

  /** (history) Hours of history shown. */
  hours_to_show?: number;

  /** (statistics) Days of statistics shown. */
  days_to_show?: number;

  /** (statistics) Aggregation period. */
  period?: StatisticPeriod;

  /** (statistics) Statistic series to plot. */
  stat_types?: StatisticType[];

  /** (statistics) Chart style. */
  chart_type?: ChartType;

  /**
   * (history, statistics) Hide entity names: the history graph's
   * `show_names: false`, the statistics graph's `hide_legend: true`.
   * Defaults to `false`.
   */
  hide_names?: boolean;

  /**
   * (history, statistics) Keep the y-axis on whole numbers. Visit counts are
   * integers, but HA's graph cards pick fractional ticks (0.5, 1.5…) when the
   * busiest day is low. Turning this on pins the axis to start at 0 and reach
   * at least {@link WHOLE_NUMBER_AXIS_MIN_MAX}, still growing to fit busier
   * days. Defaults to `false`.
   */
  whole_numbers?: boolean;
}

/**
 * Smallest axis top used by `whole_numbers`. HA's charts aim for ~5 ticks and
 * round the step to 1/2/3/5×10ⁿ, so any 0-based range of 4 or more lands on a
 * whole-number step; anything shorter can round down to 0.5 or 0.2.
 */
export const WHOLE_NUMBER_AXIS_MIN_MAX = 4;

/** What a graph assumes for each option left unset. */
export interface GraphDefaults {
  hours_to_show: number;
  days_to_show: number;
  period: StatisticPeriod;
  stat_types: StatisticType[];
  chart_type: ChartType;
}

/**
 * Each metric's graph defaults. Weight is a continuous measurement, drawn as
 * its daily mean, max and min. `visits_today` is a counter that resets daily,
 * so only `change` (visits per period) means anything, and stacked bars show
 * the household's day alongside each cat's share of it.
 */
export const GRAPH_DEFAULTS: Record<PetMetric, GraphDefaults> = {
  weight: {
    hours_to_show: 24 * 7,
    days_to_show: 30,
    period: 'day',
    stat_types: ['mean', 'max', 'min'],
    chart_type: 'line',
  },
  visits: {
    hours_to_show: 24 * 7,
    days_to_show: 30,
    period: 'day',
    stat_types: ['change'],
    chart_type: 'bar-stack',
  },
};

/**
 * Config for the standalone pet card (`litter-robot-pet-card`), which shows the
 * household's cats. The integration reports pet metrics per pet, so this card
 * stands apart from the device card.
 */
export interface PetConfig {
  /** Optional display title. Defaults to "Pets". */
  title?: string;

  /**
   * Pet device ids to show. When omitted, the card shows every pet the
   * integration reports.
   */
  pets?: string[];

  /** List the pets with their visits and weight. Always shown without a graph. */
  show_pets?: boolean;

  /** The pets' weight graph */
  weight?: GraphSectionConfig;

  /** The pets' daily litter box visits graph */
  visits?: GraphSectionConfig;
}

/** Artwork families that ship with the card. */
export const MODEL_KEYS = ['lr3', 'lr4', 'lr5', 'lr5-pro', 'lre'] as const;
export type ModelKey = (typeof MODEL_KEYS)[number];

/**
 * Which robot the picture shows: `auto` for the device's own model, or one of
 * the models the card has artwork for. Only the picture changes; the card
 * still treats the device as what it is.
 */
export const ROBOT_ARTWORK = ['auto', ...MODEL_KEYS] as const;
export type RobotArtwork = (typeof ROBOT_ARTWORK)[number];

/**
 * How much of the card shows.
 * - `full` — the picture, levels, actions and the details
 * - `compact` — the name, a status line and the levels, for wall-mount
 *   dashboards
 */
export const LAYOUTS = ['full', 'compact'] as const;
export type Layout = (typeof LAYOUTS)[number];

/**
 * The robot's picture.
 * - `large` — down one side of the full card, with the levels stacked beside it
 * - `medium` — smaller, at the start of the full card, with the levels stacked beside it
 * - `small` — a thumbnail beside the name
 * - `none` — no picture
 *
 * Left unset it is `large` on the full card and `none` on compact (see
 * {@link COMPACT_DEFAULTS}). Compact has room for the thumbnail only, so `large`
 * and `medium` are drawn `small` there.
 */
export const PICTURES = ['large', 'medium', 'small', 'none'] as const;
export type Picture = (typeof PICTURES)[number];

/**
 * Which side of the card a large picture takes: the start of a line, which is
 * the left on a left-to-right dashboard, or its end.
 */
export const PICTURE_SIDES = ['start', 'end'] as const;
export type PictureSide = (typeof PICTURE_SIDES)[number];

/** The LitterHopper in the picture: as the robot reports, always, or never. */
export const HOPPER_ARTWORK = ['auto', 'installed', 'none'] as const;
export type HopperArtwork = (typeof HOPPER_ARTWORK)[number];

/**
 * How the litter and waste levels are drawn.
 * - `bars` — a bar each (default on the full card)
 * - `tanks` — a globe and a bin, as the Whisker app draws them (default on compact)
 */
export const GAUGES = ['bars', 'tanks'] as const;
export type Gauges = (typeof GAUGES)[number];

/**
 * How compact without a picture lays out its two bars.
 * - `stacked` — one above the other, each with its reading and its word
 * - `side_by_side` — sharing a line where the card is wide enough, for a
 *   shorter card
 */
export const LEVELS = ['stacked', 'side_by_side'] as const;
export type Levels = (typeof LEVELS)[number];

/**
 * Where the device controls open from the ⋯ button.
 * - `card` — over the card itself, which turns over to them
 * - `popup` — in a layer over the dashboard: a sheet from the foot of the
 *   screen on a phone, a popover beside the button on anything larger
 * - `popover` — always the popover
 * - `sheet` — always the sheet
 */
export const CONTROLS_STYLES = ['card', 'popup', 'popover', 'sheet'] as const;
export type ControlsStyle = (typeof CONTROLS_STYLES)[number];

/**
 * How the likeliest action's button is drawn.
 * - `tinted` — the grey of the other buttons, with its label in the accent
 * - `filled` — the accent as its background, with a white label
 */
export const BUTTON_STYLES = ['tinted', 'filled'] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

/**
 * When the LitterHopper's state appears below the robot's status.
 * - `attention` — only when it needs attention (low or empty, jammed, offline, a motor fault)
 * - `always` — whatever its state
 */
export const HOPPER_STATUSES = ['attention', 'always'] as const;
export type HopperStatus = (typeof HOPPER_STATUSES)[number];

/** Responsive details open in the card except on phone-sized screens. */
export const DETAILS = [
  'responsive',
  'sheet',
  'collapsed',
  'expanded',
] as const;
export type Details = (typeof DETAILS)[number];

/**
 * Every robot card setting that is one choice from a list, with its choices,
 * in the order the editor offers them. The validator, the editor's fields,
 * the defaults below and the docs test are all keyed by this table, so a new
 * one fails to compile until each of them knows it.
 */
export const CONFIG_CHOICES = {
  layout: LAYOUTS,
  picture: PICTURES,
  picture_side: PICTURE_SIDES,
  artwork: ROBOT_ARTWORK,
  color: ROBOT_COLORS,
  hopper_artwork: HOPPER_ARTWORK,
  gauges: GAUGES,
  levels: LEVELS,
  controls_style: CONTROLS_STYLES,
  button_style: BUTTON_STYLES,
  hopper_status: HOPPER_STATUSES,
  details: DETAILS,
} as const satisfies Record<string, readonly string[]>;

/** A setting that is one choice from a list. */
export type ChoiceKey = keyof typeof CONFIG_CHOICES;

/** The value of each setting comes from the same list the validator accepts. */
export type ChoiceValue<K extends ChoiceKey> =
  (typeof CONFIG_CHOICES)[K][number];

type ChoiceValues = { [K in ChoiceKey]: ChoiceValue<K> };

/** The choices each robot makes for its own picture. */
export const ROBOT_CHOICES = [
  'artwork',
  'color',
  'hopper_artwork',
] as const satisfies readonly ChoiceKey[];

/** Settings that belong to one robot, even when several share a card. */
export interface RobotConfig
  extends Partial<Pick<ChoiceValues, (typeof ROBOT_CHOICES)[number]>> {
  /** Unique identifier for the device */
  device_id: string;

  /** Optional display title. Defaults to the device's name. */
  title?: string;

  /**
   * Entity (input_boolean / alert / binary_sensor / switch) whose active state
   * means the unit needs cleaning. Shows a header badge.
   */
  cleaning_entity?: string;
}

/** The text each robot has of its own: its name and its cleaning reminder's entity. */
export const ROBOT_TEXTS = ['title', 'cleaning_entity'] as const;

/**
 * The settings a robot owns besides its device, in the editor's order. They
 * stay with their device when a robot moves to another row.
 */
export const ROBOT_SETTINGS = [
  'title',
  ...ROBOT_CHOICES,
  'cleaning_entity',
] as const satisfies readonly (keyof RobotConfig)[];

/** A setting one robot owns. */
export type RobotSetting = (typeof ROBOT_SETTINGS)[number];

// A setting added to `RobotConfig` fails here until it is in a table above.
type Listed<Missing extends never = never> = Missing;
export type AllRobotSettingsListed = Listed<
  Exclude<
    keyof RobotConfig,
    'device_id' | (typeof ROBOT_TEXTS)[number] | (typeof ROBOT_CHOICES)[number]
  >
>;

/** Everything on one robot's row: its device and the settings it owns. */
export const ROBOT_FIELDS = ['device_id', ...ROBOT_SETTINGS] as const;

/** A single robot can be written directly on the card. All rows in a group are peers. */
export type SingleConfig = SharedConfig & RobotConfig & { robots?: never };
export type Config =
  | SingleConfig
  | (SharedConfig & { robots: RobotConfig[] } & Partial<
        Record<keyof RobotConfig, never>
      >);

interface SharedConfig extends Partial<Omit<ChoiceValues, keyof RobotConfig>> {
  /**
   * Show the action buttons on the card's face. Left unset they show on the
   * full card and not on compact.
   */
  show_actions?: boolean;

  /**
   * Show the ⋯ button that opens the device controls. Left unset it shows on
   * the full card and not on compact.
   */
  show_controls?: boolean;

  /** Add a time to waiting and sleeping when the robot reports enough to tell. */
  show_timing?: boolean;
  /** Remind the owner when the robot's filter is due. */
  show_filter_reminder?: boolean;
  /** Today's completed cycles and the listed pets' visits. */
  show_activity?: boolean;

  /**
   * List the pets in the details, with their visits and weight. Defaults to
   * `true`.
   */
  show_pets?: boolean;

  /** Stats in the details, in order. No stats until chosen. */
  stats?: StatItem[];

  /** The pets' weight graph */
  weight?: GraphSectionConfig;

  /** The pets' daily litter box visits graph */
  visits?: GraphSectionConfig;
}

/**
 * What the card assumes for each choice left unset. The card reads through
 * these, the editor shows them until one is chosen, and saving leaves them out.
 */
export const CONFIG_DEFAULTS: ChoiceValues = {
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
};

/** Require one boolean default for every switch, including optional fields. */
type SwitchDefaults<T> = {
  [K in keyof T as T[K] extends boolean | undefined ? K : never]-?: boolean;
};

/**
 * Every on/off setting of either card, with what it is when unset. Like the
 * choices, the validator, the editor and the docs test read this table.
 */
export const CONFIG_SWITCHES = {
  show_actions: true,
  show_controls: true,
  show_timing: true,
  show_filter_reminder: true,
  show_activity: true,
  show_pets: true,
} as const satisfies SwitchDefaults<SharedConfig> & SwitchDefaults<PetConfig>;

/** An on/off setting. */
export type SwitchKey = keyof typeof CONFIG_SWITCHES;

/**
 * What the compact layout assumes in place of the defaults above: it is the
 * name, the status and the levels until more is asked for. `defaultsFor()` in
 * `src/config/choice.ts` reads this, so nothing else restates it.
 */
export const COMPACT_DEFAULTS = {
  picture: 'none',
  gauges: 'tanks',
  show_actions: false,
  show_controls: false,
} as const satisfies Partial<Pick<Config, ChoiceKey | SwitchKey>>;

/** Shared activity sits under short rows. Actions start in each robot’s menu. */
export const GROUP_DEFAULTS = {
  picture: 'small',
  controls_style: 'popup',
  show_actions: false,
} as const satisfies Partial<Pick<Config, ChoiceKey | SwitchKey>>;
