import {
  type ChoiceKey,
  COMPACT_DEFAULTS,
  CONFIG_DEFAULTS,
  CONFIG_SWITCHES,
  type Config,
  GROUP_DEFAULTS,
  ROBOT_CHOICES,
  type RobotConfig,
  type SwitchKey,
} from '@type/config';

/** A config as far as its defaults go: they follow its layout. */
type Laid = Pick<Config, 'layout' | 'robots'>;
export const grouped = (config?: Laid): boolean =>
  (config?.robots?.length ?? 0) > 1;

type Defaults = typeof CONFIG_DEFAULTS & Record<SwitchKey, boolean>;

const DEFAULTS: Defaults = { ...CONFIG_DEFAULTS, ...CONFIG_SWITCHES };
const COMPACT: Defaults = { ...DEFAULTS, ...COMPACT_DEFAULTS };

const GROUP: Defaults = { ...DEFAULTS, ...GROUP_DEFAULTS };
export const defaultsFor = (config: Laid | undefined): Defaults =>
  grouped(config)
    ? GROUP
    : (config?.layout ?? DEFAULTS.layout) === 'compact'
      ? COMPACT
      : DEFAULTS;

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

type RobotChoices = Pick<RobotConfig, (typeof ROBOT_CHOICES)[number]>;

/**
 * A robot's own picture choices: what its row says, or each default.
 * @param {RobotChoices} robot - The robot's settings
 * @returns {Required<RobotChoices>} Every choice in effect
 */
export const robotChoices = (robot: RobotChoices): Required<RobotChoices> =>
  Object.fromEntries(
    ROBOT_CHOICES.map((key) => [key, choiceOf(robot, key)]),
  ) as Required<RobotChoices>;

/**
 * Every choice and switch as it comes to for this config, its layout's
 * defaults filled in: what a part reads when it has no layout to ask.
 * @param {Partial<Defaults> | undefined} config - The card config
 * @returns {Defaults} Each setting in effect
 */
export const settingsOf = (config: Partial<Defaults> | undefined): Defaults => {
  const defaults = defaultsFor(config);
  return Object.fromEntries(
    (Object.keys(defaults) as (keyof Defaults)[]).map((key) => [
      key,
      config?.[key] ?? defaults[key],
    ]),
  ) as Defaults;
};
