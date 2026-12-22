import { choiceOf, switchOf } from '@/config/choice';
import { entityIn } from '@common/duty-entities';
import type { TranslationKey } from '@common/localize';
import type { StatSlot } from '@common/stat-slots';
import type { HomeAssistant } from '@hass/types';
import { type Config, PET_METRICS, type PetMetric } from '@type/config';
import type { PetReport } from '@type/types';
import type { RobotSnapshot } from './card-snapshot';
import { graphPresentation } from './graph-config';

/** What the activity panel under a robot card's face holds, in its order. */
export interface ActivityReading {
  /** What the row that opens the panel says */
  heading: Extract<
    TranslationKey,
    'card.activity' | 'card.activity_only' | 'card.details'
  >;

  /** Over the dashboard as a sheet, or in the card */
  opens: 'sheet' | 'inline';

  /** Open before the viewer touches it */
  startsOpen: boolean;

  /** The pet list, when the card lists pets */
  pets?: {
    /** One robot's pets, or the household's under several robots */
    title: Extract<TranslationKey, 'card.pets' | 'card.household_pets'>;
    list: PetReport[];
    /** Each pet's last visit, shown only while today's log is not */
    showLast: boolean;
  };

  /** Today's log: whose visits it lists and which robots' cycles */
  log?: {
    pets: PetReport[];
    /** Each robot's status sensor that has a state */
    statuses: string[];
    /** The robot's name by its status sensor, on a grouped card */
    names: Record<string, string>;
  };

  /** The pets whose latest visit the closed row tells, while the log is on */
  lastVisit?: PetReport[];

  /** The metrics with a graph of their own to draw */
  graphs: PetMetric[];

  /** Each robot's stats that have a state, named on a grouped card */
  stats: { name: string | undefined; slots: StatSlot[] }[];
}

/**
 * Decides what the activity panel holds: the pet list, today's log, the
 * graphs and each robot's stats, as the config asks and the household can
 * fill them. The card draws what this returns.
 * @param {RobotSnapshot} snapshot - What the card reads from the registries
 * @param {Config} config - The card config
 * @param {HomeAssistant['states']} states - The current states
 * @param {boolean} phone - Whether the dashboard is on a phone-sized screen
 * @returns {ActivityReading | undefined} The panel, or nothing when the layout has no room for it or it would be empty
 */
export const activityReading = (
  snapshot: RobotSnapshot,
  config: Config,
  states: HomeAssistant['states'],
  phone: boolean,
): ActivityReading | undefined => {
  const { robots, plotted } = snapshot;
  const view = robots[0]?.view;
  if (!view?.details) return undefined;

  const statuses: string[] = [];
  const names: Record<string, string> = {};
  const stats: ActivityReading['stats'] = [];
  for (const { duty, name, stats: all } of robots) {
    // cycle labels and stat headings stay with their robot, even while
    // another is missing
    if (duty?.status && entityIn(states, duty.status)) {
      statuses.push(duty.status);
      if (view.rows) names[duty.status] = name;
    }
    const slots = all.filter((slot) => entityIn(states, slot.entity));
    if (slots.length) stats.push({ name: view.rows ? name : undefined, slots });
  }

  const pets = switchOf(config, 'show_pets') ? snapshot.pets : [];
  const graphs = PET_METRICS.filter(
    (metric) =>
      graphPresentation(config[metric]) !== 'off' && plotted[metric].length > 0,
  );
  const activity =
    switchOf(config, 'show_activity') &&
    (statuses.length > 0 || pets.some((pet) => pet.visits));
  const details = pets.length > 0 || graphs.length > 0 || stats.length > 0;
  if (!details && !activity) return undefined;

  const opening = choiceOf(config, 'details');
  return {
    heading: activity
      ? details
        ? 'card.activity'
        : 'card.activity_only'
      : 'card.details',
    opens:
      opening === 'sheet' || (opening === 'responsive' && phone)
        ? 'sheet'
        : 'inline',
    startsOpen: opening === 'expanded',
    ...(pets.length && {
      pets: {
        title: view.rows ? 'card.household_pets' : 'card.pets',
        list: pets,
        showLast: !activity,
      },
    }),
    ...(activity && { log: { pets, statuses, names } }),
    ...(activity && pets.some((pet) => pet.visits) && { lastVisit: pets }),
    graphs,
    stats,
  };
};
