/**
 * What each Litter Robot `status_code` means for the card: how serious it is,
 * the sign that goes with it, how it is worded, and what the owner can do
 * about it. Codes match the options in Home Assistant's
 * `homeassistant/components/litterrobot/sensor.py`. A code the integration
 * adds later needs one row here and nothing anywhere else.
 */

/**
 * How much a state asks of the owner: nothing, nothing but it is worth
 * noticing (the robot is busy), something to do, or something broken.
 */
import type { DutyReport } from '@/types/types';
import type { HassEntities } from '@hass/ws/types';
import { stateIn } from './duty-entities';
import { localize, localizeIn, type TranslationKey } from './localize';

export type Severity = 'none' | 'info' | 'warning' | 'error';

/**
 * The card's own sign for a status. `none` draws no sign at all; a status
 * with no sign of its own falls back to its Home Assistant icon.
 */
export type StatusSign = 'none' | 'cycle' | 'paw' | 'offline' | 'fault';

/** Where a robot is in a clean cycle, for the statuses that are part of one. */
type CyclePhase = 'waiting' | 'cycling';

export interface LitterRobotStatusPresentation {
  /** Home Assistant's icon for the status */
  icon: string;
  severity: Severity;
  sign?: StatusSign;
}

interface StatusDescriptor extends LitterRobotStatusPresentation {
  /**
   * Plain English for a status whose stock wording is engineering shorthand
   * ("Cat sensor timing", "Dump + home position fault"). The words are the
   * ones the Whisker app uses for its newer robots.
   */
  plain?: TranslationKey;

  /** The remaining clean cycles reported by a Litter-Robot 3. */
  countdown?: TranslationKey;

  /** Set while a clean cycle is under way, or about to be */
  cycle?: { phase: CyclePhase; label: TranslationKey };

  /** The robot is where a cycle that ran to its end leaves it */
  settled?: true;

  /** The robot is idle with nothing to report */
  ready?: true;

  /** The status itself says, in words, that the waste drawer is full */
  drawerFull?: true;

  /** A cycle cannot be asked for in this state */
  noCycle?: true;

  /** The cat sensor is active or faulted. A reset can also start a cycle. */
  catSensor?: true;

  /** The globe is turning in a clean cycle */
  turning?: true;

  /** A clean cycle is interrupted, and the robot carries on with it by itself */
  resumes?: true;

  /** Idle in a way a sleep window explains: inside one, the robot is asleep */
  sleeps?: true;

  /** The robot cannot be reached at all */
  unreachable?: true;

  /** The hardware alert that says the same thing as this status, when one does */
  saidBy?: 'bonnet_removed';

  /** The next step for the owner, when the status leaves one */
  advice?: TranslationKey;
}

const UNAVAILABLE: StatusDescriptor = {
  icon: 'mdi:help-circle-outline',
  severity: 'none',
};

const DRAWER_WARN: StatusDescriptor = {
  icon: 'mdi:trash-can-outline',
  severity: 'warning',
  plain: 'status.drawer_almost_full',
  settled: true,
  advice: 'advice.drawer_soon',
};

const DRAWER_FULL: StatusDescriptor = {
  icon: 'mdi:delete-alert',
  severity: 'error',
  sign: 'fault',
  drawerFull: true,
  noCycle: true,
  advice: 'advice.drawer_full',
};

const PINCH: StatusDescriptor = {
  icon: 'mdi:hand-back-left-off',
  severity: 'warning',
  noCycle: true,
  plain: 'status.pinch',
  advice: 'advice.pinch',
};

const CAT_SENSOR_FAULT: StatusDescriptor = {
  icon: 'mdi:alert-octagon',
  severity: 'error',
  sign: 'fault',
  catSensor: true,
  advice: 'advice.cat_sensor',
};

const POSITION_FAULT: StatusDescriptor = {
  icon: 'mdi:alert-octagon',
  severity: 'error',
  sign: 'fault',
  noCycle: true,
  plain: 'status.position_fault',
  advice: 'advice.position',
};

const STATUS_TABLE: Record<string, StatusDescriptor> = {
  rdy: {
    icon: 'mdi:check-circle-outline',
    severity: 'none',
    sign: 'none',
    settled: true,
    ready: true,
    sleeps: true,
  },
  ccc: {
    icon: 'mdi:check-circle',
    severity: 'none',
    sign: 'none',
    settled: true,
    ready: true,
  },
  ccp: {
    icon: 'mdi:autorenew',
    severity: 'info',
    sign: 'cycle',
    plain: 'status.cleaning',
    cycle: { phase: 'cycling', label: 'cycle.cycling' },
    turning: true,
  },
  cd: { icon: 'mdi:cat', severity: 'info', sign: 'paw', catSensor: true },
  /** the wait after a visit, before the globe starts moving */
  cst: {
    icon: 'mdi:timer-outline',
    severity: 'info',
    plain: 'status.waiting',
    cycle: { phase: 'waiting', label: 'cycle.waiting' },
  },
  ec: {
    icon: 'mdi:broom',
    severity: 'info',
    plain: 'status.emptying',
    cycle: { phase: 'cycling', label: 'cycle.emptying' },
  },
  p: {
    icon: 'mdi:pause-circle',
    severity: 'warning',
    advice: 'advice.paused',
  },
  df1: { ...DRAWER_WARN, countdown: 'status.two_cycles_left' },
  df2: { ...DRAWER_WARN, countdown: 'status.one_cycle_left' },
  dfs: { ...DRAWER_FULL, settled: true },
  sdf: { ...DRAWER_FULL, plain: 'status.drawer_full' },
  pd: PINCH,
  spf: PINCH,
  br: {
    icon: 'mdi:archive-off-outline',
    severity: 'error',
    noCycle: true,
    advice: 'advice.bonnet',
    saidBy: 'bonnet_removed',
  },
  csf: CAT_SENSOR_FAULT,
  scf: { ...CAT_SENSOR_FAULT, plain: 'status.cat_sensor_fault' },
  /** a cat came back mid-cycle: a warning, since the robot carries on */
  csi: {
    icon: 'mdi:motion-sensor-off',
    severity: 'warning',
    catSensor: true,
    resumes: true,
    plain: 'status.interrupted',
    advice: 'advice.interrupted',
  },
  dhf: POSITION_FAULT,
  dpf: POSITION_FAULT,
  hpf: POSITION_FAULT,
  otf: {
    icon: 'mdi:alert-octagon',
    severity: 'error',
    sign: 'fault',
    noCycle: true,
    plain: 'status.overloaded',
    advice: 'advice.overloaded',
  },
  off: { icon: 'mdi:power-standby', severity: 'none', noCycle: true },
  offline: {
    icon: 'mdi:cloud-off-outline',
    severity: 'warning',
    sign: 'offline',
    noCycle: true,
    unreachable: true,
    advice: 'advice.offline',
  },
  /** what Home Assistant reports while the sensor itself has dropped out */
  unavailable: { ...UNAVAILABLE, unreachable: true },
  pwrd: { icon: 'mdi:power-off', severity: 'none', noCycle: true },
  pwru: { icon: 'mdi:power-on', severity: 'info', noCycle: true },
};

type RawState = string | undefined | null;

const describe = (rawState: RawState): StatusDescriptor =>
  STATUS_TABLE[rawState?.toLowerCase() ?? ''] ?? UNAVAILABLE;

/**
 * The status to go by. A robot that has dropped off the cloud reports nothing
 * new, so its last status is not to be trusted: it reads as offline instead.
 * @param rawState - `sensor.status_code` state string from HA
 * @param online - State of the robot's `online` binary sensor, when it has one
 * @returns The status code, in lower case
 */
export const litterRobotEffectiveStatus = (
  rawState: RawState,
  online?: RawState,
): string | undefined =>
  online === 'off' ? 'offline' : rawState?.toLowerCase();

/**
 * The status to go by for a robot, read from its status and online entities.
 * @param duty - The robot's status and online entities
 * @param states - Home Assistant's states
 * @returns The status code, in lower case
 */
export const dutyStatus = (
  duty: Partial<Pick<DutyReport, 'status' | 'online'>>,
  states: HassEntities | undefined,
): string | undefined =>
  litterRobotEffectiveStatus(
    stateIn(states, duty.status),
    stateIn(states, duty.online),
  );

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns the icon, severity and sign for the status
 */
export const litterRobotStatusPresentation = (
  rawState: RawState,
): LitterRobotStatusPresentation => describe(rawState);

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the status itself reports a full waste drawer.
 */
export const isLitterRobotDrawerStatus = (rawState: RawState): boolean =>
  !!describe(rawState).drawerFull;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the status itself reports a drawer that is full or nearly so
 */
export const isLitterRobotDrawerDue = (rawState: RawState): boolean => {
  const status = describe(rawState);
  return !!status.drawerFull || !!status.countdown;
};

/** Every wording an action button can take while a cycle is under way. */
export const litterRobotCycleLabels = (): string[] =>
  Object.values(STATUS_TABLE).flatMap(({ cycle }) =>
    cycle ? [localize(cycle.label)] : [],
  );

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns what the cycle button says while this status holds, if anything
 */
export const litterRobotCycleLabel = (
  rawState: RawState,
): string | undefined => {
  const label = describe(rawState).cycle?.label;
  return label && localize(label);
};

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the robot is waiting to clean, before the globe moves
 */
export const isLitterRobotWaitingToCycle = (rawState: RawState): boolean =>
  describe(rawState).cycle?.phase === 'waiting';

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the globe is turning in a clean cycle
 */
export const isLitterRobotCleaning = (rawState: RawState): boolean =>
  !!describe(rawState).turning;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while a clean cycle is interrupted and will go on by itself
 */
export const isLitterRobotResuming = (rawState: RawState): boolean =>
  !!describe(rawState).resumes;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true where a cycle that ran to its end leaves the robot: ready, or
 * one of the drawer levels it reports straight after emptying into the drawer
 */
export const isLitterRobotSettled = (rawState: RawState): boolean =>
  !!describe(rawState).settled;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the robot is idle with nothing to report
 */
export const isLitterRobotReady = (rawState: RawState): boolean =>
  !!describe(rawState).ready;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while the robot can be reached at all
 */
export const isLitterRobotReachable = (rawState: RawState): boolean =>
  !describe(rawState).unreachable;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true where a robot inside its sleep window reads as asleep
 */
export const canLitterRobotSleep = (rawState: RawState): boolean =>
  !!describe(rawState).sleeps;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns the hardware alert that already says what this status does, if any
 */
export const litterRobotStatusSaidBy = (
  rawState: RawState,
): StatusDescriptor['saidBy'] => describe(rawState).saidBy;

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns true while a clean cycle can be asked for
 */
export const canLitterRobotCycle = (rawState: RawState): boolean => {
  const status = describe(rawState);
  return (
    !status.unreachable && !status.catSensor && !status.noCycle && !status.cycle
  );
};

/** Reset robot can restart motion. Mark drawer empty only resets a reading. */
export const canLitterRobotReset = (rawState: RawState): boolean =>
  !describe(rawState).catSensor;

/**
 * Leave the entire status to Home Assistant if either part is untranslated,
 * so the cycle count is never lost or shown in a different language.
 * @param rawState - `sensor.status_code` state from HA
 * @param language - The viewer's language tag, such as `en` or `en-GB`
 * @returns The status and any countdown, or undefined to defer to Home Assistant
 */
export const litterRobotStatusWords = (
  rawState: unknown,
  language: unknown,
): { words: string; countdown?: string } | undefined => {
  if (typeof rawState !== 'string') return undefined;
  const status = describe(rawState);
  const words = status.plain && localizeIn(language, status.plain);
  if (!words) return undefined;
  if (!status.countdown) return { words };
  const countdown = localizeIn(language, status.countdown);
  return countdown ? { words, countdown } : undefined;
};

/** The status as a single value in the stats list. */
export const litterRobotPlainLabel = (
  rawState: unknown,
  language: unknown,
): string | undefined => {
  const label = litterRobotStatusWords(rawState, language);
  return label?.countdown
    ? `${label.words} (${label.countdown})`
    : label?.words;
};

/**
 * @param severity - How much a state asks of the owner
 * @returns true for a warning or an error: something to do, or something broken
 */
export const needsAttention = (severity: Severity): boolean =>
  severity === 'warning' || severity === 'error';

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @returns the next step for the owner, when the status leaves one
 */
export const litterRobotAdvice = (rawState: RawState): string | undefined => {
  const advice = describe(rawState).advice;
  return advice && localize(advice);
};
