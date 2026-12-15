import {
  type ChoiceKey,
  COMPACT_DEFAULTS,
  CONFIG_DEFAULTS,
  CONFIG_SWITCHES,
  type Config,
  type SwitchKey,
} from '@type/config';

/** A config as far as its defaults go: they follow its layout. */
type Laid = Pick<Config, 'layout'>;

type Defaults = typeof CONFIG_DEFAULTS & Record<SwitchKey, boolean>;

const DEFAULTS: Defaults = { ...CONFIG_DEFAULTS, ...CONFIG_SWITCHES };
const COMPACT: Defaults = { ...DEFAULTS, ...COMPACT_DEFAULTS };

export const defaultsFor = (config: Laid | undefined): Defaults =>
  (config?.layout ?? DEFAULTS.layout) === 'compact' ? COMPACT : DEFAULTS;

/**
 * What a choice setting comes to: what the config says, or its default.
 * @param {Partial<Defaults> | undefined} config - The card config
 * @param {K} key - The setting
 * @returns {Defaults[K]} The choice in effect
 */
export const choiceOf = <K extends ChoiceKey>(
  config: Partial<Defaults> | undefined,
  key: K,
): Defaults[K] => config?.[key] ?? defaultsFor(config)[key];

/**
 * Whether an on/off setting is on: as the config says, or its default.
 * @param {Partial<Defaults> | undefined} config - Either card's config
 * @param {SwitchKey} key - The setting
 * @returns {boolean} Whether it is on
 */
export const switchOf = (
  config: Partial<Defaults> | undefined,
  key: SwitchKey,
): boolean => config?.[key] ?? defaultsFor(config)[key];
