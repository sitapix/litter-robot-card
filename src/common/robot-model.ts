/** Artwork families that ship with the card. */
export type ModelKey = 'lr3' | 'lr4' | 'lr5' | 'lr5-pro' | 'lre';

/** Robot families Whisker publishes separate support articles for. */
export type RobotFamily = Exclude<ModelKey, 'lr5-pro'>;

/**
 * The family a model belongs to: the LR5 Pro is an LR5 with different artwork.
 * @param {ModelKey} model - The detected model
 * @returns {RobotFamily} Its family
 */
export const familyOf = (model: ModelKey): RobotFamily =>
  model === 'lr5-pro' ? 'lr5' : model;

/**
 * Whether a device is known to be the standard Litter-Robot 5. Unlike
 * {@link detectModelKey} this never guesses: the Pro shares the LR5's serial
 * prefix, so the model has to name a 5 that is not a Pro.
 */
export const isStandardLr5 = (
  model: string | null | undefined,
  serial: string | null | undefined,
): boolean => {
  const s = (serial ?? '').trim().toUpperCase();
  const m = (model ?? '').toLowerCase();
  return m.includes('5') && !m.includes('pro') && (!s || s.startsWith('LR5'));
};

/** Family used when the device model/serial can't be recognized. */
export const DEFAULT_MODEL: ModelKey = 'lr5';

/**
 * Detects the artwork family. The serial number is authoritative — its prefix
 * encodes the hardware (LR3 → lr3, LR4 → lr4, LR5 → lr5, LRE → Litter-Robot
 * Evo) — while the model string only distinguishes the LR5 "Pro" variant. Falls
 * back to parsing the model string when no (recognized) serial is available.
 */
export const identifyModelKey = (
  model: string | null | undefined,
  serial: string | null | undefined,
): ModelKey | undefined => {
  const s = (serial ?? '').trim().toUpperCase();
  const m = (model ?? '').toLowerCase();
  const isPro = m.includes('pro');

  if (s.startsWith('LR5')) return isPro ? 'lr5-pro' : 'lr5';
  if (s.startsWith('LR4')) return 'lr4';
  if (s.startsWith('LR3')) return 'lr3';
  if (s.startsWith('LRE')) return 'lre';

  // No (recognized) serial — fall back to the model string.
  if (m.includes('evo')) return 'lre';
  if (m.includes('5')) return isPro ? 'lr5-pro' : 'lr5';
  if (m.includes('4')) return 'lr4';
  if (m.includes('3')) return 'lr3';

  return undefined;
};

/** Select the original LR5 still when the registry cannot identify the robot. */
export const detectModelKey = (
  model: string | null | undefined,
  serial: string | null | undefined,
): ModelKey => identifyModelKey(model, serial) ?? DEFAULT_MODEL;

/** Accessory artwork is available only for an identified, compatible device. */
export const accessoryFamily = (
  model: string | null | undefined,
  serial: string | null | undefined,
): 'lr4' | 'lr5' | undefined => {
  const key = identifyModelKey(model, serial);
  const family = key && familyOf(key);
  return family === 'lr4' || family === 'lr5' ? family : undefined;
};
