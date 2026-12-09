import { MODEL_KEYS, type ModelKey, type RobotArtwork } from '@type/config';

export type { ModelKey };

/** Robot families Whisker publishes separate support articles for. */
export type RobotFamily = Exclude<ModelKey, 'lr5-pro'>;

/** The families that have LitterHopper and ramp artwork. */
export type AccessoryFamily = Extract<RobotFamily, 'lr4' | 'lr5'>;

/** What the card knows about one model. A new model is a new line here. */
interface ModelInfo {
  /** Its name, as the editor and the demo offer it */
  label: string;

  /** The LR5 Pro is an LR5 with different artwork */
  family: RobotFamily;

  /** It has LitterHopper and ramp artwork */
  accessories?: true;

  /** It has the clip of its globe turning */
  motion?: true;
}

export const MODELS: Record<ModelKey, ModelInfo> = {
  lr3: { label: 'Litter-Robot 3', family: 'lr3' },
  lr4: { label: 'Litter-Robot 4', family: 'lr4', accessories: true },
  lr5: {
    label: 'Litter-Robot 5',
    family: 'lr5',
    accessories: true,
    motion: true,
  },
  'lr5-pro': { label: 'Litter-Robot 5 Pro', family: 'lr5', accessories: true },
  lre: { label: 'Litter-Robot Evo', family: 'lre' },
};

/** Each model's name, in the order the card lists them. */
export const MODEL_LABELS = Object.fromEntries(
  MODEL_KEYS.map((key) => [key, MODELS[key].label]),
) as Record<ModelKey, string>;

/**
 * The family a model belongs to.
 * @param {ModelKey} model - The detected model
 * @returns {RobotFamily} Its family
 */
export const familyOf = (model: ModelKey): RobotFamily => MODELS[model].family;

/**
 * The model a config asks the picture to show, if it asks for one.
 * @param {{ artwork?: RobotArtwork }} [config] - The card config
 * @returns {ModelKey | undefined} The chosen model; none when automatic
 */
export const artworkChoice = (config?: {
  artwork?: RobotArtwork;
}): ModelKey | undefined =>
  config?.artwork && config.artwork !== 'auto' ? config.artwork : undefined;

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

/**
 * The model the picture shows: the one chosen in the config, else the
 * device's own, when it can be told.
 */
export const pictureModel = (
  model: string | null | undefined,
  serial: string | null | undefined,
  artwork?: ModelKey,
): ModelKey | undefined => artwork ?? identifyModelKey(model, serial);

/**
 * Whether the picture can show the globe turning, which only a model with
 * the clip can (`MODELS[].motion`). A model chosen in the config is known for
 * what it is; a device's own is not guessed at.
 */
export const hasGlobeMotion = (
  model: string | null | undefined,
  serial: string | null | undefined,
  artwork?: ModelKey,
): boolean => {
  const key = pictureModel(model, serial, artwork);
  if (!key || !MODELS[key].motion) return false;
  // the Pro shares the LR5's serial prefix: only a model string that names
  // the 5 (and not the Pro, or it would be identified as one) tells them apart
  return !!artwork || key !== 'lr5' || (model ?? '').includes('5');
};

/** Select the original LR5 still when the registry cannot identify the robot. */
export const detectModelKey = (
  model: string | null | undefined,
  serial: string | null | undefined,
): ModelKey => identifyModelKey(model, serial) ?? DEFAULT_MODEL;

/**
 * Accessory artwork is available only for an identified, compatible device,
 * or for a picture of one chosen in the config.
 */
export const accessoryFamily = (
  model: string | null | undefined,
  serial: string | null | undefined,
  artwork?: ModelKey,
): AccessoryFamily | undefined => {
  const key = pictureModel(model, serial, artwork);
  return key && MODELS[key].accessories
    ? (MODELS[key].family as AccessoryFamily)
    : undefined;
};
