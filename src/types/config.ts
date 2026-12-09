/**
 * Card configuration and Litter Robot state types.
 */

/** Every stat the details can list, in the order the editor offers them. */
export const STAT_ITEMS = [
  'scoops_saved',
  'total_cycles',
  'status_changed',
  'last_seen',
  'pet_weight',
  'status',
  'litter_level',
  'waste_drawer',
  'hopper_status',
  'hopper_connected',
] as const;

/** A stat in the details (order in `stats` controls display order). */
export type StatItem = (typeof STAT_ITEMS)[number];

/** Stats when `stats` is omitted: cycle counts, status last changed, last seen. */
export const DEFAULT_STATS: StatItem[] = [
  'scoops_saved',
  'total_cycles',
  'status_changed',
  'last_seen',
];

/** Every robot artwork color. */
export const ROBOT_COLORS = ['white', 'black'] as const;
export type RobotColor = (typeof ROBOT_COLORS)[number];

/**
 * The ramp in the picture: none, one matching the robot's color, or one in a
 * color of its own.
 */
export const RAMPS = ['none', 'match', ...ROBOT_COLORS] as const;
export type Ramp = (typeof RAMPS)[number];

/** The two pet metrics a graph section can show. */
export const PET_METRICS = ['weight', 'visits'] as const;
export type PetMetric = (typeof PET_METRICS)[number];

/**
 * How a graph section shows its metric: not at all, as the card's seven-day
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
 * Each one shown sits in a titled section that opens and closes.
 */
export interface GraphSectionConfig {
  /** How the section shows its metric. Defaults to `off`. */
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
 * household's cats rather than a robot. Pet metrics are reported per pet, not
 * per robot, so this card stands apart from the device card.
 */
export interface PetConfig {
  /** Optional display title. Defaults to "Pets". */
  title?: string;

  /**
   * Pet device ids to show. When omitted, the card shows every pet the
   * integration reports.
   */
  pets?: string[];

  /** List the pets with their visits and weight. Defaults to `true`. */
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
 * - `mini` — the name, a status line and the levels, for wall-mount
 *   dashboards
 */
export const LAYOUTS = ['full', 'mini'] as const;
export type Layout = (typeof LAYOUTS)[number];

/**
 * The robot's picture.
 * - `auto` — `large` on the full card, `none` on mini
 * - `large` — down one side of the full card, with the levels stacked beside it
 * - `small` — a thumbnail beside the name
 * - `none` — no picture
 *
 * Mini has room for the thumbnail only, so `large` is drawn `small` there.
 */
export const PICTURES = ['auto', 'large', 'small', 'none'] as const;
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
 * - `bars` — a bar each
 * - `tanks` — a globe and a bin, as the Whisker app draws them (full layout)
 */
export const GAUGES = ['bars', 'tanks'] as const;
export type Gauges = (typeof GAUGES)[number];

/**
 * How mini without a picture lays out its two levels.
 * - `stacked` — one above the other, each with its reading and its word
 * - `side_by_side` — sharing a line where the card is wide enough, for a
 *   shorter card
 */
export const LEVELS = ['stacked', 'side_by_side'] as const;
export type Levels = (typeof LEVELS)[number];

/**
 * The action buttons and the ⋯ device controls.
 * - `auto` — shown on the full card, hidden on mini
 */
export const ACTIONS = ['auto', 'shown', 'hidden'] as const;
export type Actions = (typeof ACTIONS)[number];

/**
 * Where the device controls open from the ⋯ button.
 * - `card` — over the card itself, which turns over to them
 * - `auto` — in a layer over the dashboard: a sheet from the foot of the
 *   screen on a phone, a popover beside the button on anything larger
 * - `popover` — always the popover
 * - `sheet` — always the sheet
 */
export const CONTROLS_STYLES = ['card', 'auto', 'popover', 'sheet'] as const;
export type ControlsStyle = (typeof CONTROLS_STYLES)[number];

/**
 * How the likeliest action's button is drawn.
 * - `tinted` — the grey of the other buttons, with its label in the accent
 * - `filled` — the accent as its background, with a white label
 */
export const BUTTON_STYLES = ['tinted', 'filled'] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

/**
 * When the LitterHopper's state shows beside the robot's status.
 * - `attention` — only when it needs attention (empty, disabled, a fault)
 * - `always` — whatever its state
 */
export const HOPPER_STATUSES = ['attention', 'always'] as const;
export type HopperStatus = (typeof HOPPER_STATUSES)[number];

/** Whether the details (pets, graphs, stats) start closed or open. */
export const DETAILS = ['collapsed', 'expanded'] as const;
export type Details = (typeof DETAILS)[number];

export interface Config {
  /** Unique identifier for the device */
  device_id: string;

  /** Optional display title. Defaults to the device's name. */
  title?: string;

  /**
   * Entity (input_boolean / alert / binary_sensor / switch) whose active state
   * means the unit needs cleaning. Shows a header badge.
   */
  cleaning_entity?: string;

  layout?: Layout;
  picture?: Picture;
  picture_side?: PictureSide;
  artwork?: RobotArtwork;
  color?: RobotColor;
  ramp?: Ramp;
  hopper_artwork?: HopperArtwork;

  /**
   * Turn the globe in the picture while the robot cleans: a standard
   * Litter-Robot 5, on the full card only. Defaults to `false`.
   */
  animate_cleaning?: boolean;

  gauges?: Gauges;
  levels?: Levels;
  actions?: Actions;
  controls_style?: ControlsStyle;
  button_style?: ButtonStyle;
  hopper_status?: HopperStatus;
  details?: Details;

  /**
   * List the pets in the details, with their visits and weight. Defaults to
   * `true`.
   */
  show_pets?: boolean;

  /** Stats in the details, in order. Defaults to {@link DEFAULT_STATS}. */
  stats?: StatItem[];

  /** The pets' weight graph */
  weight?: GraphSectionConfig;

  /** The pets' daily litter box visits graph */
  visits?: GraphSectionConfig;
}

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
  ramp: RAMPS,
  hopper_artwork: HOPPER_ARTWORK,
  gauges: GAUGES,
  levels: LEVELS,
  actions: ACTIONS,
  controls_style: CONTROLS_STYLES,
  button_style: BUTTON_STYLES,
  hopper_status: HOPPER_STATUSES,
  details: DETAILS,
} as const satisfies {
  [K in keyof Config]?: readonly NonNullable<Config[K]>[];
};

/** A setting that is one choice from a list. */
export type ChoiceKey = keyof typeof CONFIG_CHOICES;

/**
 * What the card assumes for each choice left unset. The card reads through
 * these, the editor shows them until one is chosen, and saving leaves them out.
 */
export const CONFIG_DEFAULTS: {
  [K in ChoiceKey]: (typeof CONFIG_CHOICES)[K][number];
} = {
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
};

/**
 * Every on/off setting of either card, with what it is when unset. Like the
 * choices, the validator, the editor and the docs test read this table.
 */
export const CONFIG_SWITCHES = {
  animate_cleaning: false,
  show_pets: true,
} as const satisfies {
  [K in keyof Config | keyof PetConfig]?: boolean;
};

/** An on/off setting. */
export type SwitchKey = keyof typeof CONFIG_SWITCHES;
