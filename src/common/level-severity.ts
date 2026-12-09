import { localize, type TranslationKey } from './localize';

/**
 * How a litter or waste level reads. Home Assistant passes on only the
 * percentage, so the lines between states here are the card's own.
 */
export type LevelSeverity = 'ok' | 'caution' | 'warning' | 'error';

/**
 * Severity of a waste drawer level: a warning from 50%, an error from 80%.
 * @param {number} wasteLevel - How full the drawer is, in percent
 * @returns {LevelSeverity} How the level reads
 */
export function wasteSeverity(wasteLevel: number): LevelSeverity {
  if (wasteLevel >= 80) return 'error';
  if (wasteLevel >= 50) return 'warning';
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
 * The litter state the Whisker app would name. A word the robot reports
 * wins; without one (no such sensor, or a value this card has never seen)
 * the state is read from the percentage alone: low below 30%, refill at 10%
 * and under, empty at nothing.
 * @param {number} litterLevel - How much litter is left, in percent
 * @param {unknown} reported - The litter state sensor's value, when there is one
 * @returns {LitterState} The state's name; empty while the level is optimal
 */
export function litterState(
  litterLevel: number,
  reported?: unknown,
): LitterState {
  const word =
    typeof reported === 'string'
      ? REPORTED_STATES.get(reported.toLowerCase())
      : undefined;
  if (word !== undefined) return word;
  if (!Number.isFinite(litterLevel)) return '';
  if (litterLevel <= 0) return 'Empty';
  if (litterLevel <= 10) return 'Refill';
  if (litterLevel < 30) return 'Low';
  return '';
}

/** How a level reads on its gauge. */
export interface LevelReading {
  severity: LevelSeverity;

  /**
   * What the level's sign says, so the state never rests on the fill colour
   * alone (amber and red are a hard pair for red-green colour blindness);
   * empty while the level needs no sign. For litter it is the app's name for
   * the state, and is set beside the number too
   */
  cue: string;

  /** At the very end, where the sign turns from a triangle to an octagon */
  spent: boolean;
}

/**
 * How a litter level reads, in the app's colours: yellow while litter is low
 * or over the fill line, red once it wants refilling. The app's word for the
 * state is both its sign and its name.
 * @param {number} litterLevel - How much litter is left, in percent
 * @param {unknown} reported - The litter state sensor's value, when there is one
 * @returns {LevelReading} The reading
 */
export function litterReading(
  litterLevel: number,
  reported?: unknown,
): LevelReading {
  const state = litterState(litterLevel, reported);
  return {
    severity: !state
      ? 'ok'
      : state === 'Low' || state === 'Overfilled'
        ? 'caution'
        : 'error',
    cue: state ? localize(LITTER_CUES[state]) : '',
    spent: state === 'Empty',
  };
}

/** What a filling drawer's sign says. */
const WASTE_CUES: Partial<Record<LevelSeverity, TranslationKey>> = {
  warning: 'waste.filling',
  error: 'waste.almost_full',
};

/**
 * How a waste drawer level reads: its number says how full, so it has no word.
 * @param {number} wasteLevel - How full the drawer is, in percent
 * @returns {LevelReading} The reading
 */
export function wasteReading(wasteLevel: number): LevelReading {
  const severity = wasteSeverity(wasteLevel);
  const spent = wasteLevel >= 100;
  const cue = WASTE_CUES[severity];
  return {
    severity,
    cue: spent ? localize('waste.full') : cue ? localize(cue) : '',
    spent,
  };
}

/** A level nothing can be said about: its sensor reports no number. */
export const UNREPORTED_LEVEL: LevelReading = {
  severity: 'ok',
  cue: '',
  spent: false,
};

/** The nearest real level to a reading: within 0 and 100. */
export const clampLevel = (level: number): number =>
  Math.max(0, Math.min(100, level));

/**
 * A percentage outside 0–100 is a sensor glitch, not a level: a cat standing
 * on a Litter-Robot 4 has reported 730%. Returns the entity with the nearest
 * real level in its place; any other entity is returned as it is.
 * @param entity - A level sensor's state object
 * @returns The same object, or a copy holding the clamped level
 */
export function plausibleLevel<
  T extends { state: string; attributes: Record<string, unknown> },
>(entity: T): T {
  if (entity.attributes.unit_of_measurement !== '%') return entity;
  const level = Number.parseFloat(entity.state);
  if (!Number.isFinite(level) || (level >= 0 && level <= 100)) return entity;
  return { ...entity, state: String(clampLevel(level)) };
}
