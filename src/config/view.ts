import { faceActions } from '@common/action-reading';
import { resolveStatSlots, statChoices } from '@common/stat-slots';
import {
  graphEntities,
  graphPresentation,
  type PlottedSensor,
} from '@delegates/utils/graph-config';
import {
  type ChoiceKey,
  type ChoiceValue,
  CONFIG_CHOICES,
  type Config,
  PET_METRICS,
  type PetConfig,
  type PetMetric,
  type Picture,
  ROBOT_SETTINGS,
  type RobotConfig,
  type RobotSetting,
  type SingleConfig,
} from '@type/config';
import type { DutyReport, PetReport } from '@type/types';
import {
  choiceOf,
  defaultsFor,
  grouped,
  robotChoices,
  settingsOf,
  switchOf,
} from './choice';

/**
 * The standalone pet card always has something under its title. The editor
 * knows which graphs are on. The card also knows which have sensors to plot.
 */
export const petViewOf = (
  config: PetConfig | undefined,
  plotted?: Record<PetMetric, PlottedSensor[]>,
) => {
  const graphs = PET_METRICS.filter(
    (metric) =>
      graphPresentation(config?.[metric]) !== 'off' &&
      (!plotted || plotted[metric].length > 0),
  );
  return {
    graphs,
    showPets: !graphs.length || switchOf(config, 'show_pets'),
  };
};

/**
 * What a robot card's config comes to once its layout's defaults apply,
 * read by the card, its editor and the demo.
 */
export interface RobotView {
  /** The compact face: the compact layout, or each row of a grouped card */
  compact: boolean;

  /** Several robots share the card, each drawn as a row */
  rows: boolean;

  /** The card has room for the activity panel: every layout but compact */
  details: boolean;

  /** The picture drawn; compact has room for the thumbnail only */
  picture: Picture;

  /** The action buttons are shown */
  actions: boolean;

  /** The ⋯ button that opens the device controls is shown */
  controls: boolean;

  /** How the litter and waste levels set their readings */
  levels: LevelsLayout;

  /** The levels are drawn as a globe and a bin */
  tanks: boolean;
}

/**
 * How the levels set their readings.
 * - `large` — each reading above its rail or beside its tank
 * - `stacked` — each in its label's line, one level above the other
 * - `inline` — compact's two levels sharing a row, with a sign for warnings
 */
export type LevelsLayout = 'large' | 'stacked' | 'inline';

/** What the picture can offer, for the model it shows. */
export interface PictureOptions {
  /** A Litter-Robot 4, 5 or 5 Pro: it has LitterHopper artwork */
  accessories: boolean;
}

/**
 * How the levels set their readings, for a layout and its picture.
 * @param {Config | undefined} config - The card config
 * @param {boolean} compact - The compact layout
 * @param {Picture} picture - The picture asked for
 * @param {boolean} tanks - The levels are drawn as tanks
 * @returns {LevelsLayout} The arrangement
 */
const levelsLayout = (
  config: Config | undefined,
  compact: boolean,
  picture: Picture,
  tanks: boolean,
): LevelsLayout => {
  // Tanks share a line wherever they fit, on either layout.
  if (tanks) return compact ? 'inline' : 'large';
  if (compact) {
    if (picture !== 'none') return 'large';
    return choiceOf(config, 'levels') === 'stacked' ? 'stacked' : 'inline';
  }
  // A large or medium picture leaves a column for the bars.
  return picture === 'large' || picture === 'medium' ? 'stacked' : 'large';
};

/**
 * Resolves a robot card config's layout-dependent settings.
 * @param {Config | undefined} config - The card config
 * @returns {RobotView} What the card draws
 */
export const viewOf = (config: Config | undefined): RobotView => {
  const layout = choiceOf(config, 'layout') === 'compact';
  const picture = choiceOf(config, 'picture');
  const rows = grouped(config);
  const compact = layout || rows;
  const tanks = choiceOf(config, 'gauges') === 'tanks';
  return {
    compact,
    rows,
    details: !layout,
    // a compact face has room for the thumbnail only
    picture: compact && picture !== 'none' ? 'small' : picture,
    actions: switchOf(config, 'show_actions'),
    controls: switchOf(config, 'show_controls'),
    levels: rows ? 'inline' : levelsLayout(config, layout, picture, tanks),
    tanks,
  };
};

/**
 * The choices a setting offers for this config: all of its own, less any
 * the layout has no room for. The editor and the demo offer these.
 * @param {Config | undefined} config - The card config
 * @param {ChoiceKey} key - The setting
 * @returns {readonly ChoiceValue<K>[]} Its choices, in the config's order
 */
export const offeredChoices = <K extends ChoiceKey>(
  config: Config | undefined,
  key: K,
): readonly ChoiceValue<K>[] => {
  const choices: readonly ChoiceValue<K>[] = CONFIG_CHOICES[key];
  // a row has no room to open the controls in the card
  if (key === 'controls_style' && grouped(config))
    return choices.filter((choice) => choice !== 'card');
  // a compact face has room for the thumbnail only
  return key === 'picture' && viewOf(config).compact
    ? choices.filter((choice) => choice !== 'large' && choice !== 'medium')
    : choices;
};

/**
 * Which of its own settings one robot is offered, in the editor's order: the
 * picture choices only while the card shows a picture, the LitterHopper's
 * only for a model that has that artwork.
 * @param {Config | undefined} config - The card config
 * @param {PictureOptions} picture - What that robot's picture can offer
 * @returns {ReadonlySet<RobotSetting>} The settings to offer for the robot
 */
export const offeredRobotSettings = (
  config: Config | undefined,
  picture: PictureOptions,
): ReadonlySet<RobotSetting> => {
  // the picture choices act on the picture, so they need one on show
  const shown = viewOf(config).picture !== 'none';
  const rules: Record<RobotSetting, boolean> = {
    title: true,
    artwork: shown,
    color: shown,
    hopper_artwork: shown && picture.accessories,
    cleaning_entity: true,
  };
  return new Set(ROBOT_SETTINGS.filter((key) => rules[key]));
};

/**
 * The settings that change what a robot card with this config draws, in the
 * editor's order. A single robot's own settings sit among the card's. On a
 * grouped card each robot's are offered apart, by `offeredRobotSettings()`. The editor offers these and no others, and so does the
 * demo, so each layout and picture shows its own.
 * @param {Config | undefined} config - The card config
 * @param {PictureOptions} picture - What a single robot's picture can offer
 * @param {readonly DutyReport[]} [reports] - The selected robots' registered sensors, when known
 * @param {readonly PetReport[]} [pets] - The household's registered pets, when known
 * @returns {ReadonlySet<keyof Config>} The settings to offer
 */
export const offeredSettings = (
  config: Config | undefined,
  picture: PictureOptions,
  reports: readonly DutyReport[] = [],
  pets?: readonly PetReport[],
): ReadonlySet<keyof Config> => {
  const view = viewOf(config);
  const full = view.details;
  const shown = view.picture !== 'none';
  const own: ReadonlySet<keyof Config> = grouped(config)
    ? new Set()
    : offeredRobotSettings(config, picture);
  const any = (has: (duty: DutyReport) => boolean) =>
    !reports.length || reports.some(has);
  const bothLevels = any((duty) => !!(duty.litter_level && duty.waste_drawer));
  const hasActions = any((duty) => faceActions(duty).length > 0);
  const list = switchOf(config, 'show_pets') && (!pets || pets.length > 0);
  const hasActivity =
    any((duty) => !!duty.status) ||
    (list && (!pets || pets.some((pet) => !!pet.visits)));
  const hasDetails =
    list ||
    (switchOf(config, 'show_activity') && hasActivity) ||
    (reports.length
      ? reports.some((duty) => resolveStatSlots(config, duty).length > 0)
      : !!config?.stats?.length) ||
    PET_METRICS.some(
      (metric) =>
        graphPresentation(config?.[metric]) !== 'off' &&
        (!pets || graphEntities(config?.[metric], pets, metric).length > 0),
    );
  const rules: [keyof Config, boolean][] = [
    ['device_id', !grouped(config)],
    ['robots', grouped(config)],
    ['title', own.has('title')],
    ['cleaning_entity', own.has('cleaning_entity')],
    ['layout', true],
    ['gauges', any((duty) => !!(duty.litter_level || duty.waste_drawer))],
    // Only compact's bars without a picture have a choice of arrangement.
    [
      'levels',
      !view.rows && bothLevels && view.compact && !shown && !view.tanks,
    ],
    [
      'hopper_status',
      any((duty) => !!(duty.hopper_status || duty.hopper_connected)),
    ],
    [
      'show_timing',
      any(
        (duty) =>
          !!(
            (duty.status && duty.cycle_delay) ||
            (duty.sleeping && duty.sleep_end)
          ),
      ),
    ],
    ['show_filter_reminder', any((duty) => !!duty.next_filter_replacement)],
    ['show_actions', hasActions],
    // which button leads only shows on the action buttons
    ['button_style', hasActions && view.actions],
    ['show_controls', true],
    // where the controls open only matters with the ⋯ button that opens them
    ['controls_style', view.controls],
    ['picture', true],
    // the rest act on the picture, so they are offered only while it
    // shows; a thumbnail has one place, beside the name
    ['picture_side', view.picture === 'large'],
    ['artwork', own.has('artwork')],
    ['color', own.has('color')],
    ['hopper_artwork', own.has('hopper_artwork')],
    // the compact layout renders neither details nor graphs, so offering their
    // options would imply an effect they cannot have
    ['details', full && hasDetails],
    ['show_activity', full && hasActivity],
    ['show_pets', full && (!pets || pets.length > 0)],
    ['stats', full && statChoices(...reports).options.length > 0],
    ['weight', full],
    ['visits', full],
  ];
  return new Set(rules.filter(([, offered]) => offered).map(([key]) => key));
};

/**
 * Where the controls open. A grouped card has no room to open them in the
 * card, so that choice gives way to the group's default.
 * @param {Config} config - The card config
 * @returns {ChoiceValue<'controls_style'>} The style in effect
 */
export const controlsStyleOf = (
  config: Config,
): ChoiceValue<'controls_style'> => {
  const style = choiceOf(config, 'controls_style');
  return grouped(config) && style === 'card'
    ? defaultsFor(config).controls_style
    : style;
};

/**
 * The settings one row of a grouped card draws from: every shared choice and
 * switch as the group resolves it, with the robot's name, picture choices
 * and reminder. A part handed this config reads the same value the card
 * would, whichever setting it asks for.
 * @param {Config} config - The grouped card's config
 * @param {RobotConfig} robot - The row's robot
 * @param {string} title - The row's name, distinct from the other rows'
 * @returns {SingleConfig} The row's config
 */
export const rowConfig = (
  config: Config,
  robot: RobotConfig,
  title: string,
): SingleConfig => ({
  ...settingsOf(config),
  controls_style: controlsStyleOf(config),
  device_id: robot.device_id,
  title,
  ...(robot.cleaning_entity && { cleaning_entity: robot.cleaning_entity }),
  ...robotChoices(robot),
});
