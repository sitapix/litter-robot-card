import { CONFIG_DEFAULTS, type ChoiceKey, type Config } from '@type/config';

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
