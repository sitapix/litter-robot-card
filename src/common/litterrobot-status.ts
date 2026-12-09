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

  /** The globe is turning in a clean cycle */
  turning?: true;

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
  plain: 'status.pinch',
  advice: 'advice.pinch',
};

const CAT_SENSOR_FAULT: StatusDescriptor = {
  icon: 'mdi:alert-octagon',
  severity: 'error',
  sign: 'fault',
  advice: 'advice.cat_sensor',
};

const POSITION_FAULT: StatusDescriptor = {
  icon: 'mdi:alert-octagon',
  severity: 'error',
  sign: 'fault',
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
  cd: { icon: 'mdi:cat', severity: 'info', sign: 'paw', noCycle: true },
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
  df1: DRAWER_WARN,
  df2: DRAWER_WARN,
  dfs: { ...DRAWER_FULL, settled: true },
  sdf: { ...DRAWER_FULL, plain: 'status.drawer_full' },
  pd: PINCH,
  spf: PINCH,
  br: {
    icon: 'mdi:archive-off-outline',
    severity: 'error',
    advice: 'advice.bonnet',
    saidBy: 'bonnet_removed',
  },
  csf: CAT_SENSOR_FAULT,
  scf: { ...CAT_SENSOR_FAULT, plain: 'status.cat_sensor_fault' },
  /** a cat came back mid-cycle: attention, not a hard fault */
  csi: {
    icon: 'mdi:motion-sensor-off',
    severity: 'warning',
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
    plain: 'status.overloaded',
    advice: 'advice.overloaded',
  },
  off: { icon: 'mdi:power-standby', severity: 'none', noCycle: true },
  offline: {
    icon: 'mdi:cloud-off-outline',
    severity: 'none',
    sign: 'offline',
    noCycle: true,
    unreachable: true,
    advice: 'advice.offline',
  },
  /** what Home Assistant reports while the sensor itself has dropped out */
  unavailable: { ...UNAVAILABLE, unreachable: true },
  pwrd: { icon: 'mdi:power-off', severity: 'none' },
  pwru: { icon: 'mdi:power-on', severity: 'info' },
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
export const canLitterRobotCycle = (rawState: RawState): boolean =>
  isLitterRobotReachable(rawState) && !describe(rawState).noCycle;

/**
 * The card's own wording for a status, when it has one. It answers only in
 * a language the card has that wording in, and for a status code it knows:
 * any other language, a code
 * the integration adds later, or a sensor that starts reporting something
 * other than codes all get `undefined`, and the caller shows Home
 * Assistant's own text exactly as before.
 * @param rawState - `sensor.status_code` state from HA
 * @param language - The viewer's language tag, such as `en` or `en-GB`
 * @returns The plain label, or `undefined` to defer to Home Assistant
 */
export const litterRobotPlainLabel = (
  rawState: unknown,
  language: unknown,
): string | undefined => {
  if (typeof rawState !== 'string') return undefined;
  const plain = describe(rawState).plain;
  return plain && localizeIn(language, plain);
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
