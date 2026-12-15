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
} from '@type/config';
import type { DutyReport, PetReport } from '@type/types';
import { choiceOf, switchOf } from './choice';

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
  /** The compact layout */
  compact: boolean;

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
  const compact = choiceOf(config, 'layout') === 'compact';
  const picture = choiceOf(config, 'picture');
  const tanks = choiceOf(config, 'gauges') === 'tanks';
  return {
    compact,
    // compact has room for the thumbnail only
    picture: compact && picture !== 'none' ? 'small' : picture,
    actions: switchOf(config, 'show_actions'),
    controls: switchOf(config, 'show_controls'),
    levels: levelsLayout(config, compact, picture, tanks),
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
  // the compact card has room for the thumbnail only
  return key === 'picture' && viewOf(config).compact
    ? choices.filter((choice) => choice !== 'large' && choice !== 'medium')
    : choices;
};

/**
 * The settings that change what a robot card with this config draws, in the
 * editor's order. The editor offers these and no others, and so does the
 * demo, so each layout and picture shows its own.
 * @param {Config | undefined} config - The card config
 * @param {PictureOptions} picture - What the picture can offer
 * @param {DutyReport} [duty] - The selected robot's registered sensors, when known
 * @param {readonly PetReport[]} [pets] - The household's registered pets, when known
 * @returns {ReadonlySet<keyof Config>} The settings to offer
 */
export const offeredSettings = (
  config: Config | undefined,
  picture: PictureOptions,
  duty?: DutyReport,
  pets?: readonly PetReport[],
): ReadonlySet<keyof Config> => {
  const view = viewOf(config);
  const full = !view.compact;
  const shown = view.picture !== 'none';
  const bothLevels = !duty || !!(duty.litter_level && duty.waste_drawer);
  const list = switchOf(config, 'show_pets') && (!pets || pets.length > 0);
  const hasActivity =
    !duty ||
    !!duty.status ||
    (list && (!pets || pets.some((pet) => !!pet.visits)));
  const hasDetails =
    list ||
    (switchOf(config, 'show_activity') && hasActivity) ||
    (duty
      ? resolveStatSlots(config, duty).length > 0
      : !!config?.stats?.length) ||
    PET_METRICS.some(
      (metric) =>
        graphPresentation(config?.[metric]) !== 'off' &&
        (!pets || graphEntities(config?.[metric], pets, metric).length > 0),
    );
  const rules: [keyof Config, boolean][] = [
    ['device_id', true],
    ['title', true],
    ['cleaning_entity', true],
    ['layout', true],
    ['gauges', !duty || !!(duty.litter_level || duty.waste_drawer)],
    // Only compact's bars without a picture have a choice of arrangement.
    ['levels', bothLevels && view.compact && !shown && !view.tanks],
    ['hopper_status', !duty || !!(duty.hopper_status || duty.hopper_connected)],
    [
      'show_timing',
      !duty ||
        !!(
          (duty.status && duty.cycle_delay) ||
          (duty.sleeping && duty.sleep_end)
        ),
    ],
    ['show_filter_reminder', !duty || !!duty.next_filter_replacement],
    ['show_actions', true],
    // which button leads only shows on the action buttons
    ['button_style', view.actions],
    ['show_controls', true],
    // where the controls open only matters with the ⋯ button that opens them
    ['controls_style', view.controls],
    ['picture', true],
    // the rest act on the picture, so they are offered only while it
    // shows; a thumbnail has one place, beside the name
    ['picture_side', view.picture === 'large'],
    ['artwork', shown],
    ['color', shown],
    ['hopper_artwork', shown && picture.accessories],
    // the compact layout renders neither details nor graphs, so offering their
    // options would imply an effect they cannot have
    ['details', full && hasDetails],
    ['show_activity', full && hasActivity],
    ['show_pets', full && (!pets || pets.length > 0)],
    ['stats', full && (!duty || statChoices(duty).options.length > 0)],
    ['weight', full],
    ['visits', full],
  ];
  return new Set(rules.filter(([, offered]) => offered).map(([key]) => key));
};
