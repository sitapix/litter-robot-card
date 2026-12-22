import type { HassEntity } from '@hass/ws/types';
import { localize, type TranslationKey } from './localize';

/**
 * How a litter or waste level reads. Home Assistant passes on only the
 * percentage, so the lines between states here are the card's own.
 */
export type LevelSeverity = 'ok' | 'caution' | 'warning' | 'error' | 'stale';

/** How full the drawer is, in percent, once it is worth emptying. */
const DRAWER_NEARLY_FULL = 80;

/**
 * Whether a drawer reads as full enough to empty.
 * @param {string | undefined} level - The drawer sensor's state
 * @returns {boolean} False without a number
 */
export const isDrawerNearlyFull = (level: string | undefined): boolean =>
  Number.parseFloat(level ?? '') >= DRAWER_NEARLY_FULL;

/**
 * Severity of a waste drawer level: a warning from 80%, an error once full.
 * A drawer that is only filling asks nothing of the owner.
 * @param {number} wasteLevel - How full the drawer is, in percent
 * @returns {LevelSeverity} How the level reads
 */
function wasteSeverity(wasteLevel: number): LevelSeverity {
  if (wasteLevel >= 100) return 'error';
  if (wasteLevel >= DRAWER_NEARLY_FULL) return 'warning';
  return 'ok';
}

/**
 * The Whisker app's names for a litter level that is not optimal. They name
 * the state in the code; what the viewer reads is {@link LITTER_CUES}.
 */
type LitterState = '' | 'Overfilled' | 'Low' | 'Refill' | 'Empty';

const LITTER_CUES: Record<Exclude<LitterState, ''>, TranslationKey> = {
  Overfilled: 'litter.overfilled',
  Low: 'litter.low',
  Refill: 'litter.refill',
  Empty: 'litter.empty',
};

/**
 * The state words Whisker's cloud sends for the globe. Home Assistant does
 * not publish them yet; when a litter state sensor is there, its word is the
 * app's own and replaces the card's guess from the percentage.
 */
const REPORTED_STATES = new Map<string, LitterState>([
  ['overfill', 'Overfilled'],
  ['optimal', ''],
  ['low', 'Low'],
  ['refill', 'Refill'],
  ['empty', 'Empty'],
]);

/**
 * Use the robot's litter state when available. Otherwise estimate it from
 * the unrounded percentage. Only the robot can confirm an overfill.
 * @param {number} litterLevel - How much litter is left, in percent
 * @param {unknown} reported - The litter state sensor's value, when there is one
 * @returns {LitterState} The state's name; empty while the level is optimal
 */
function litterState(litterLevel: number, reported?: unknown): LitterState {
  const word =
    typeof reported === 'string'
      ? REPORTED_STATES.get(reported.toLowerCase())
      : undefined;
  if (word !== undefined) return word;
  if (!Number.isFinite(litterLevel)) return '';
  if (litterLevel <= 0) return 'Empty';
  if (litterLevel < 35) return 'Refill';
  if (litterLevel < 70) return 'Low';
  return '';
}

/** How a level reads from its number alone. */
interface Severity {
  severity: LevelSeverity;

  /** What the level's sign says; empty while the level needs no sign */
  cue: string;

  /** At the very end, where the sign turns from a triangle to an octagon */
  spent: boolean;

  /** Worth a word but nothing to act on yet, so it carries no sign */
  calm?: boolean;
}

/**
 * How a litter level reads, in the app's colours: yellow while litter is low
 * or over the fill line, red once it wants refilling. The app's word for the
 * state is both its sign and its name. Low litter still works, so it has the
 * word without the sign.
 * @param {number} litterLevel - How much litter is left, in percent
 * @param {unknown} reported - The litter state sensor's value, when there is one
 * @returns {Severity} The reading
 */
function litterReading(litterLevel: number, reported?: unknown): Severity {
  const state = litterState(litterLevel, reported);
  return {
    severity: !state
      ? 'ok'
      : state === 'Low' || state === 'Overfilled'
        ? 'caution'
        : 'error',
    cue: state ? localize(LITTER_CUES[state]) : '',
    spent: state === 'Empty',
    calm: state === 'Low',
  };
}

/** What a filling drawer's sign says. */
const WASTE_CUES: Partial<Record<LevelSeverity, TranslationKey>> = {
  warning: 'waste.almost_full',
  error: 'waste.full',
};

/**
 * How a waste drawer level reads: its number says how full, so it has no word.
 * @param {number} wasteLevel - How full the drawer is, in percent
 * @returns {Severity} The reading
 */
function wasteReading(wasteLevel: number): Severity {
  const severity = wasteSeverity(wasteLevel);
  const cue = WASTE_CUES[severity];
  return {
    severity,
    cue: cue ? localize(cue) : '',
    spent: severity === 'error',
  };
}

/** A level nothing can be said about: its sensor reports no number. */
const UNREPORTED: Severity = { severity: 'ok', cue: '', spent: false };

/** The nearest real level to a reading: within 0 and 100. */
const clampLevel = (level: number): number => Math.max(0, Math.min(100, level));

/** A level sensor's state, as Home Assistant reports it. */
type LevelState = Pick<HassEntity, 'state' | 'attributes'>;

/** Everything a gauge says about one level. */
export interface LevelReading {
  /** The sensor reports a number; without one the rail is drawn plain */
  reported: boolean;

  /** How full the rail or tank is drawn, from 0 to 100 */
  fill: number;

  severity: LevelSeverity;

  /**
   * What the level's sign says, so the state never rests on the fill colour
   * alone (amber and red are a hard pair for red-green colour blindness);
   * empty while the level needs no sign
   */
  cue: string;

  /**
   * The sign: a triangle, turning to an octagon at the very end. Unset while
   * the level needs no sign, or something else on the card already says it
   */
  sign?: 'warning' | 'fault';

  /**
   * The words with the number. Beside a rail: the litter's state, or "full"
   * for a drawer counted in percent. Under a tank, where there is a line for
   * them: the sign's words written out, such as "Almost full"
   */
  caption: string;
}

/** How a gauge is drawn, and what is said about its level elsewhere. */
export interface LevelOptions {
  /** The litter state sensor's value, where the integration publishes one */
  word?: unknown;

  /** Drawn as a globe or a bin */
  tanks?: boolean;

  /** Something else on the card already says what the sign would */
  cueSaid?: boolean;

  /** The robot is out of reach, so this is only the last level it reported */
  stale?: boolean;
}

/**
 * How one level reads on its gauge: how far to fill it, in what colour,
 * with what sign and words. Home Assistant passes on only the percentage,
 * so the lines between states are the card's own, except where the robot
 * names its litter's state.
 * @param {'litter' | 'waste'} kind - The litter in the globe, or the drawer
 * @param {LevelState} level - The level sensor's state
 * @param {LevelOptions} [options] - The litter's word, and how it is drawn
 * @returns {LevelReading} The reading
 */
export const levelReading = (
  kind: 'litter' | 'waste',
  level: LevelState,
  { word, tanks = false, cueSaid = false, stale = false }: LevelOptions = {},
): LevelReading => {
  const waste = kind === 'waste';
  const raw = Number.parseFloat(level.state);
  const reported = Number.isFinite(raw);
  // The robot can report a full drawer before the percentage catches up.
  // Keep the sensor's actual number and fill, and follow the robot's warning.
  const { severity, cue, spent, calm } = !reported
    ? UNREPORTED
    : waste
      ? wasteReading(cueSaid ? 100 : raw)
      : litterReading(raw, word);
  // the drawer's number is how full it is; litter names its state when it
  // is anything but optimal
  const qualifier = !waste
    ? cue
    : level.attributes.unit_of_measurement === '%' && reported
      ? localize('level.full')
      : '';
  return {
    reported,
    fill: reported ? clampLevel(raw) : 0,
    // an old level is neither good nor bad news
    severity: stale && reported ? 'stale' : severity,
    cue,
    ...(cue &&
      !cueSaid &&
      !calm &&
      !stale && { sign: spent ? 'fault' : 'warning' }),
    caption: tanks ? cue : qualifier,
  };
};

/** Show whole percentages on gauges and stats. Home Assistant formats other readings. */
export function formatLevelPercent(
  entity: LevelState,
  language?: string,
): string | undefined {
  if (entity.attributes.unit_of_measurement !== '%') return;
  const level = Number.parseFloat(entity.state);
  if (!Number.isFinite(level)) return;
  return (clampLevel(level) / 100).toLocaleString(language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
}
