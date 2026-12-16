import { switchOf } from '@/config/choice';
import { singleRobot } from '@/config/normalize';
import { type RobotView, rowConfig, viewOf } from '@/config/view';
import type { DutyReport, PetReport } from '@/types/types';
import { dutyEntityIds } from '@common/duty-entities';
import { viewerLanguage } from '@common/frontend-hass';
import { isPetWeightEntity, litterRobotEntities } from '@common/pet-entities';
import { resolveStatSlots, type StatSlot } from '@common/stat-slots';
import type { HomeAssistant } from '@hass/types';
import {
  type Config,
  PET_METRICS,
  type PetConfig,
  type PetMetric,
  type RobotConfig,
  type SingleConfig,
} from '@type/config';
import equal from 'fast-deep-equal';
import {
  graphEntities,
  graphPresentation,
  type PlottedSensor,
  plottedSensors,
} from './graph-config';
import { herdKitties } from './herd-kitties';
import { robotNames, scoopDroppings } from './scoop-droppings';

/** What the pet card reads from Home Assistant's registries. */
export interface PetSnapshot {
  /** The household's pets, by name */
  pets: PetReport[];

  /** Sensors shown in separate graphs, in the order the viewer chose. */
  plotted: Record<PetMetric, PlottedSensor[]>;

  /** Automatic trends grouped with the robot card's pet rows. */
  trends?: Record<PetMetric, string[]>;

  /**
   * Every entity a part of the card reads. A part gets a new `hass` only
   * when the card draws again, so the card draws again for any of these.
   */
  watched: (string | null | undefined)[];
}

/**
 * What one robot on the card draws from. A card of one robot has one
 * reading, drawn as the whole face. A grouped card has one for each row.
 */
export interface RobotReading {
  /** The robot's name on this card, told apart from the other rows' */
  name: string;

  /** The robot's own settings with the card's shared ones, as its face reads them */
  config: SingleConfig;

  /** How the face is arranged, the same for every robot on the card */
  view: RobotView;

  /** The robot's entities, or nothing while its device is missing */
  duty: DutyReport | undefined;

  /** The stats in the details, with the robot's entity for each */
  stats: StatSlot[];

  /** Every entity the robot's face reads */
  watched: PetSnapshot['watched'];
}

/** What the robot card reads from Home Assistant's registries. */
export interface RobotSnapshot extends PetSnapshot {
  /** One reading for each robot on the card, in the card's order */
  robots: RobotReading[];
}

/**
 * Whether a card's snapshot may differ between two `hass`. Home Assistant
 * hands out a new `hass` on every state change, but the devices, their
 * entities and their names change only with the registries; the one thing
 * read from a state is which keyless sensors weigh a pet.
 * @param {HomeAssistant} previous - The `hass` before
 * @param {HomeAssistant} hass - The `hass` now
 * @returns {boolean} True when the snapshot has to be worked out again
 */
export const makeupChanged = (
  previous: HomeAssistant,
  hass: HomeAssistant,
): boolean =>
  previous.entities !== hass.entities ||
  previous.devices !== hass.devices ||
  litterRobotEntities(hass).some(
    (entity) =>
      entity.translation_key === undefined &&
      previous.states[entity.entity_id] !== hass.states[entity.entity_id] &&
      isPetWeightEntity(previous, entity) !== isPetWeightEntity(hass, entity),
  );

/** Both editors need the registries, language and theme, even when
 * they arrive after the config. Ordinary state changes leave the form alone. */
export const editorHassChanged = (
  hass: HomeAssistant,
  previous?: HomeAssistant,
) =>
  !previous ||
  !hass ||
  viewerLanguage(hass) !== viewerLanguage(previous) ||
  hass.themes?.darkMode !== previous.themes?.darkMode ||
  makeupChanged(previous, hass);

/**
 * The earlier value while nothing in it changed, so its identity holds and
 * whatever was drawn from it is not drawn again.
 */
const kept = <T>(previous: T | undefined, next: T): T =>
  previous !== undefined && equal(previous, next) ? previous : next;

const title = (config: SingleConfig): string => config.title?.trim() ?? '';

/** Only automatic trends can follow the pet list's name order. An explicit
 * list keeps its own order, and a collapsed trend needs its own heading. */
const historyFor = (
  hass: HomeAssistant,
  config: Pick<PetConfig, PetMetric> | undefined,
  pets: PetReport[],
  previous: PetSnapshot | undefined,
  groupWithPets = false,
) => {
  const plotted: PetSnapshot['plotted'] = { weight: [], visits: [] };
  const trends: NonNullable<PetSnapshot['trends']> = { weight: [], visits: [] };
  for (const metric of PET_METRICS) {
    const section = config?.[metric];
    const presentation = graphPresentation(section);
    const entities =
      presentation === 'off' ? [] : graphEntities(section, pets, metric);
    const grouped =
      groupWithPets &&
      presentation === 'trend' &&
      !section?.collapsed &&
      !section?.entities?.length;
    trends[metric] = kept(previous?.trends?.[metric], grouped ? entities : []);
    plotted[metric] = kept(
      previous?.plotted[metric],
      grouped ? [] : plottedSensors(hass, entities, pets),
    );
  }
  return {
    plotted: kept(previous?.plotted, plotted),
    ...(PET_METRICS.some((metric) => trends[metric].length) && {
      trends: kept(previous?.trends, trends),
    }),
  };
};

/** The pets' own sensors, and their photos, whose links are replaced every few minutes. */
const petEntities = (
  pets: PetReport[],
  plotted: Record<PetMetric, PlottedSensor[]>,
) => [
  ...pets.flatMap((pet) => [pet.weight, pet.visits, pet.image]),
  ...PET_METRICS.flatMap((metric) =>
    plotted[metric].map(({ entity }) => entity),
  ),
];

/**
 * Works out what the pet card shows: its pets and the sensors its graphs
 * plot. These come from the registries, so a card asks again only when
 * they change (`makeupChanged`) or its config does. Each part keeps its identity while nothing
 * in it changed, so a graph is not built again for a card that only drew
 * again.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {PetConfig | undefined} config - The card config
 * @param {PetSnapshot} [previous] - The card's last snapshot
 * @returns {PetSnapshot} The pets, what the graphs plot, and what to watch
 */
export const petSnapshot = (
  hass: HomeAssistant,
  config: PetConfig | undefined,
  previous?: PetSnapshot,
): PetSnapshot => {
  const pets = kept(previous?.pets, herdKitties(hass, config?.pets));
  const history = historyFor(hass, config, pets, previous);
  return kept(previous, {
    pets,
    ...history,
    watched: petEntities(pets, history.plotted),
  });
};

/**
 * Works out what the robot card shows: a reading for each of its robots, the
 * household's pets where the card has room for them and the sensors its
 * graphs plot. As {@link petSnapshot}, it is asked again only when the registries
 * change, and keeps the identity of each part that did not.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {Config} config - The card config
 * @param {RobotSnapshot} [previous] - The card's last snapshot
 * @returns {RobotSnapshot} What the card reads, and what to watch
 */
export const robotSnapshot = (
  hass: HomeAssistant,
  config: Config,
  previous?: RobotSnapshot,
): RobotSnapshot => {
  // a list of one robot is a single card, however it reached here
  const card = singleRobot(config);
  const view = viewOf(card);
  const names = card.robots && view.rows && robotNames(hass, card.robots);
  const sources: RobotConfig[] =
    card.robots && view.rows ? card.robots : [card as SingleConfig];
  const robots = kept(
    previous?.robots,
    sources.map((robot): RobotReading => {
      const old = previous?.robots.find(
        (reading) => reading.config.device_id === robot.device_id,
      );
      const settings = names
        ? rowConfig(card, robot, names.get(robot.device_id)!.full)
        : (card as SingleConfig);
      const report = scoopDroppings(hass, settings);
      // A pet device ID in a list should never draw a robot picture.
      const found = !names || (report && dutyEntityIds(report).length > 0);
      const duty = kept(old?.duty, found ? report : undefined);
      return kept(old, {
        name: title(settings) || (duty?.name ?? ''),
        config: settings,
        view,
        duty,
        stats: kept(old?.stats, duty ? resolveStatSlots(card, duty) : []),
        watched: [
          ...(duty ? dutyEntityIds(duty) : []),
          settings.cleaning_entity,
        ],
      });
    }),
  );
  // the compact layout shows no pets; without `show_pets` only a graph still
  // needs them, for its sensors and avatars
  const wantsPets =
    robots.some((robot) => robot.duty) &&
    view.details &&
    (switchOf(card, 'show_pets') ||
      PET_METRICS.some((metric) => graphPresentation(card[metric]) !== 'off'));
  const pets = kept(previous?.pets, wantsPets ? herdKitties(hass) : []);
  const history = historyFor(
    hass,
    wantsPets ? card : undefined,
    pets,
    previous,
    switchOf(card, 'show_pets'),
  );
  return kept(previous, {
    robots,
    pets,
    ...history,
    watched: [
      ...robots.flatMap((robot) => robot.watched),
      ...petEntities(pets, history.plotted),
    ],
  });
};
