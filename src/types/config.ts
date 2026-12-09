/**
 * Card configuration and Litter Robot state types.
 */

/** Every footer item, in the order the editor offers them. */
export const FOOTER_ITEMS = [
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

/** Footer row item keys (order in `footer` array controls display order). */
export type FooterItem = (typeof FOOTER_ITEMS)[number];

/** Default footer when `footer` is omitted: cycle counts, status last changed, last seen. */
export const DEFAULT_FOOTER: FooterItem[] = [
  'scoops_saved',
  'total_cycles',
  'status_changed',
  'last_seen',
];

/** Every robot artwork color. */
export const ROBOT_COLORS = ['white', 'black'] as const;

/** Robot artwork color variant. Defaults to {@link DEFAULT_COLOR}. */
export type RobotColor = (typeof ROBOT_COLORS)[number];

/** Color used when `color` is omitted (preserves the original white artwork). */
export const DEFAULT_COLOR: RobotColor = 'white';

/**
 * The ramp in the picture: none, one matching the robot (`auto`), or one in
 * its own color.
 */
export const RAMPS = ['none', 'auto', ...ROBOT_COLORS] as const;
export type Ramp = (typeof RAMPS)[number];

/**
 * Which underlying HA card a graph wraps. `history` uses the live
 * `history-graph`; `statistics` uses the long-term-statistics `statistics-graph`.
 */
export const GRAPH_TYPES = ['history', 'statistics'] as const;
export type GraphType = (typeof GRAPH_TYPES)[number];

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

/** Default `hours_to_show` for the pet weight graph when not configured. */
export const DEFAULT_WEIGHT_HOURS_TO_SHOW = 24 * 7;

/** Weight graph type used when `graph_type` is omitted. */
export const DEFAULT_WEIGHT_GRAPH_TYPE: GraphType = 'statistics';

/** Default `days_to_show` for the statistics weight graph when not configured. */
export const DEFAULT_WEIGHT_DAYS_TO_SHOW = 30;

/** Chart style used when the weight graph's `chart_type` is omitted. */
export const DEFAULT_WEIGHT_CHART_TYPE: ChartType = 'line';

/** Aggregation period used when the weight graph's `period` is omitted. */
export const DEFAULT_WEIGHT_PERIOD: StatisticPeriod = 'day';

/** Statistic series used when the weight graph's `stat_types` is omitted. */
export const DEFAULT_WEIGHT_STAT_TYPES: StatisticType[] = [
  'mean',
  'max',
  'min',
];

/** Visits graph type used when `graph_type` is omitted. */
export const DEFAULT_VISITS_GRAPH_TYPE: GraphType = 'statistics';

/** Default `hours_to_show` for the history visits graph when not configured. */
export const DEFAULT_VISITS_HOURS_TO_SHOW = 24 * 7;

/** Default `days_to_show` for the statistics visits graph when not configured. */
export const DEFAULT_VISITS_DAYS_TO_SHOW = 30;

/**
 * Chart style used when the visits graph's `chart_type` is omitted. Stacked
 * bars suit a daily-reset counter better than a continuous line, and show the
 * household's total visits per day alongside each cat's share.
 */
export const DEFAULT_VISITS_CHART_TYPE: ChartType = 'bar-stack';

/** Aggregation period used when the visits graph's `period` is omitted. */
export const DEFAULT_VISITS_PERIOD: StatisticPeriod = 'day';

/**
 * Statistic series used when the visits graph's `stat_types` is omitted.
 * `visits_today` is a `total` sensor that resets daily, so `change` (visits per
 * period) is the only meaningful aggregation — mean/min/max say nothing useful.
 */
export const DEFAULT_VISITS_STAT_TYPES: StatisticType[] = ['change'];

/** What a graph section can show: nothing, the seven-day trend, or the HA graph. */
export const GRAPH_PRESENTATIONS = ['off', 'trend', 'graph'] as const;

/**
 * Shared options for a pet graph section (`chonk` / `visits`). Both graphs
 * render inside a titled collapsible section; `collapsed` only controls the
 * initial open/closed state.
 */
export interface GraphSectionConfig {
  /** Show a compact seven-day trend, the detailed HA graph, or neither. */
  presentation?: (typeof GRAPH_PRESENTATIONS)[number];

  /**
   * Entity ids to plot. When omitted, the card auto-detects matching pet
   * sensors from the integration.
   */
  kitties?: string[];

  /**
   * Which graph to render. `history` wraps HA's `history-graph`; `statistics`
   * wraps `statistics-graph` (long-term statistics).
   */
  graph_type?: GraphType;

  /** (history graph) Hours of history shown. */
  hours_to_show?: number;

  /** (statistics graph) Days of statistics shown. */
  days_to_show?: number;

  /** (statistics graph) Aggregation period. */
  period?: StatisticPeriod;

  /** (statistics graph) Statistic series to plot. */
  stat_types?: StatisticType[];

  /** (statistics graph) Chart style. */
  chart_type?: ChartType;

  /**
   * Start the graph's collapsible section closed. Viewers can expand it; the
   * choice lasts for the session and resets on reload. Defaults to `false`
   * (section starts open).
   */
  collapsed?: boolean;

  /**
   * Whether to hide entity names in the graph. For the history graph this sets
   * `show_names: false`; for the statistics graph it sets `hide_legend: true`.
   * Defaults to `false`.
   */
  hide_names?: boolean;

  /**
   * (visits) Keep the y-axis on whole numbers. Visit counts are integers, but
   * HA's graph cards pick fractional ticks (0.5, 1.5…) when the busiest day is
   * low. Turning this on pins the axis to start at 0 and reach at least
   * {@link WHOLE_NUMBER_AXIS_MIN_MAX}, still growing to fit busier days.
   * Defaults to `false`.
   */
  whole_numbers?: boolean;
}

/**
 * Smallest axis top used by `whole_numbers`. HA's charts aim for ~5 ticks and
 * round the step to 1/2/3/5×10ⁿ, so any 0-based range of 4 or more lands on a
 * whole-number step; anything shorter can round down to 0.5 or 0.2.
 */
export const WHOLE_NUMBER_AXIS_MIN_MAX = 4;

/** Every pet card display. */
export const PET_DISPLAYS = ['states', 'graphs', 'both'] as const;

/** What the pet card renders. Defaults to {@link DEFAULT_PET_DISPLAY}. */
export type PetDisplay = (typeof PET_DISPLAYS)[number];

/** Display used when the pet card's `display` is omitted — compact by default. */
export const DEFAULT_PET_DISPLAY: PetDisplay = 'states';

/**
 * Config for the standalone pet card (`litter-robot-pet-card`), which shows the
 * household's cats rather than a robot. Pet metrics are reported per pet, not
 * per robot, so this card stands apart from the device card.
 */
export interface PetConfig {
  /** Optional display title. Defaults to "Cats". */
  title?: string;

  /**
   * Pet device ids to show. When omitted, the card shows every pet the
   * integration reports.
   */
  pets?: string[];

  /** Whether to show pet states, the graphs, or both. */
  display?: PetDisplay;

  /** Options for the pet weight chonk */
  chonk?: GraphSectionConfig;

  /** Options for the pet visits graph (daily litter box visits per cat) */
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
 * How large the robot's picture is on the full card.
 * - `small` — a thumbnail beside the name, with the levels side by side
 * - `large` — down one side of the card, with the levels stacked beside it
 */
export const PICTURE_SIZES = ['large', 'small'] as const;
export type PictureSize = (typeof PICTURE_SIZES)[number];

/**
 * Which side of the card a large picture takes. The sides are those of a
 * left-to-right dashboard; a right-to-left one mirrors them.
 */
export const PICTURE_SIDES = ['left', 'right'] as const;
export type PictureSide = (typeof PICTURE_SIDES)[number];

/**
 * How the mini card without a picture lays out its two levels.
 * - `stacked` — one above the other, each with its reading and its word
 * - `side_by_side` — sharing a line where the card is wide enough, for a
 *   shorter card
 */
export const MINI_LEVELS = ['stacked', 'side_by_side'] as const;
export type MiniLevels = (typeof MINI_LEVELS)[number];

/**
 * How the likeliest action's button is drawn.
 * - `tinted` — the grey of the other buttons, with its label in the accent
 * - `filled` — the accent as its background, with a white label
 */
export const BUTTON_STYLES = ['tinted', 'filled'] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

export const HOPPER_ARTWORK = ['auto', 'installed', 'none'] as const;
export type HopperArtwork = (typeof HOPPER_ARTWORK)[number];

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

export interface Config {
  /** Unique identifier for the device */
  device_id: string;

  /** Optional display title */
  title?: string;

  /** Robot artwork color variant. Defaults to {@link DEFAULT_COLOR}. */
  color?: RobotColor;

  /** Robot model the picture shows. Defaults to the device's own. */
  artwork?: RobotArtwork;

  /** Size of the picture on the full card. Defaults to {@link CONFIG_DEFAULTS}. */
  picture_size?: PictureSize;

  /** Side a large picture takes. Defaults to {@link CONFIG_DEFAULTS}. */
  picture_side?: PictureSide;

  /** Levels on the mini card without a picture. Defaults to {@link CONFIG_DEFAULTS}. */
  mini_levels?: MiniLevels;

  /** How the primary action button is drawn. Defaults to {@link CONFIG_DEFAULTS}. */
  button_style?: ButtonStyle;

  /** Ramp in the LR4, LR5 or LR5 Pro artwork. Defaults to {@link CONFIG_DEFAULTS}. */
  ramp?: Ramp;

  /** Physical LitterHopper shown in the photo. Defaults to automatic detection. */
  hopper_artwork?: HopperArtwork;

  /**
   * Entity (input_boolean / alert / binary_sensor / switch) whose active state
   * means the unit needs cleaning. Shows a header badge.
   */
  cleaning_entity?: string;

  /**
   * Render a compact, low-profile layout: the name, a status line (status, badges) and
   * the litter/waste gauges only. Robot artwork, status panel, controls, graphs
   * and footer are omitted. Suited to wall-mount dashboards.
   */
  mini?: boolean;

  /** Options to enable or disable features **/
  features?: Features[];

  /** Where the device controls open. Defaults to {@link CONFIG_DEFAULTS}. */
  controls_style?: ControlsStyle;

  /** Footer items to show, in order. Defaults to {@link DEFAULT_FOOTER}. */
  footer?: FooterItem[];

  /** Options for the pet weight chonk */
  chonk?: GraphSectionConfig;

  /** Options for the pet visits graph (daily litter box visits per cat) */
  visits?: GraphSectionConfig;
}

/**
 * Every robot card setting that is one choice from a list, with its choices.
 * The validator, the editor's fields and the defaults below are all keyed by
 * this table, so a new one fails to compile until each of them knows it.
 */
export const CONFIG_CHOICES = {
  color: ROBOT_COLORS,
  artwork: ROBOT_ARTWORK,
  picture_size: PICTURE_SIZES,
  picture_side: PICTURE_SIDES,
  mini_levels: MINI_LEVELS,
  ramp: RAMPS,
  hopper_artwork: HOPPER_ARTWORK,
  controls_style: CONTROLS_STYLES,
  button_style: BUTTON_STYLES,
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
  color: DEFAULT_COLOR,
  artwork: 'auto',
  picture_size: 'large',
  picture_side: 'left',
  mini_levels: 'stacked',
  ramp: 'none',
  hopper_artwork: 'auto',
  controls_style: 'card',
  button_style: 'tinted',
};

/** Every feature flag the robot card knows, in the order the editor offers them. */
export const FEATURES = [
  'hide_image',
  'hide_pets',
  'expand_details',
  'mini_image',
  'mini_actions',
  'hopper_status',
  'tank_gauges',
  'animate_cleaning',
] as const;

/**
 * Features to enable or disable functionality.
 * - `hide_image` — drop the robot photo but keep the full layout
 * - `hide_pets` — drop the pet list (name, visits today, weight)
 * - `expand_details` — start with the details (pets, graphs, stats) open
 * - `mini_image` — keep a small robot photo beside the mini layout's title
 *   row and gauges (no effect outside mini)
 * - `mini_actions` — keep the quick action buttons under the mini layout's
 *   gauges (no effect outside mini)
 * - `hopper_status` — always show the LitterHopper's state beside the robot's
 *   status; without it the hopper only speaks up when it needs attention
 * - `tank_gauges` — draw the litter and waste levels as a globe and a bin,
 *   the way the Whisker app does, in place of the bars (no effect in mini)
 * - `animate_cleaning` — turn the globe in the robot's photo while it cleans
 *   (a standard Litter-Robot 5 on the full card only)
 */
export type Features = (typeof FEATURES)[number];
