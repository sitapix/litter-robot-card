import {
  CONFIG_DEFAULTS,
  CONFIG_SWITCHES,
  type ChoiceKey,
  type Config,
  type SwitchKey,
} from '@type/config';

/**
 * What a choice setting comes to: what the config says, or the card's default.
 * @param {Pick<Config, K> | undefined} config - The card config
 * @param {K} key - The setting
 * @returns {NonNullable<Config[K]>} The choice in effect
 */
export const choiceOf = <K extends ChoiceKey>(
  config: Pick<Config, K> | undefined,
  key: K,
): NonNullable<Config[K]> =>
  (config?.[key] ?? CONFIG_DEFAULTS[key]) as NonNullable<Config[K]>;

/**
 * Whether an on/off setting is on: as the config says, or the card's default.
 * @param {Partial<Record<SwitchKey, boolean>> | undefined} config - Either card's config
 * @param {SwitchKey} key - The setting
 * @returns {boolean} Whether it is on
 */
export const switchOf = (
  config: Partial<Record<SwitchKey, boolean>> | undefined,
  key: SwitchKey,
): boolean => config?.[key] ?? CONFIG_SWITCHES[key];

/**
 * Leaves out, in place, every choice and switch a config sets to what the
 * card assumes anyway, or clears, so a saved config holds only what was
 * chosen.
 * @param {object} config - Either card's config
 */
export const dropDefaults = (config: object): void => {
  const settings = config as Record<string, unknown>;
  const defaults: Record<string, unknown> = {
    ...CONFIG_DEFAULTS,
    ...CONFIG_SWITCHES,
  };
  for (const key of Object.keys(defaults)) {
    const value = settings[key];
    if (value === undefined || value === defaults[key]) delete settings[key];
  }
};
