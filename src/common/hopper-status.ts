import { isUnavailableState } from '@hass/data/entity/entity';
import type { Severity } from './litterrobot-status';
import { localize, type TranslationKey } from './localize';

/** How the header's hopper line reads for each hopper state. */
export interface HopperStatusPresentation {
  label: string;

  /** A warning or an error is a state that needs the owner */
  severity: Severity;
}

/** What a hopper state says, before it is put into the viewer's language. */
interface HopperLine {
  key: TranslationKey;
  severity: Severity;
}

const line = (
  key: TranslationKey,
  severity: Severity = 'none',
): HopperLine => ({
  key,
  severity,
});

const say = ({ key, severity }: HopperLine): HopperStatusPresentation => ({
  label: localize(key),
  severity,
});

const MOTOR_FAULT = line('hopper.motor_fault', 'error');

/** What each `hopper_status` value says. */
const STATUS_TABLE: Record<string, HopperLine> = {
  ready: line('hopper.ready'),
  enabled: line('hopper.ready'),
  litter_low: line('hopper.refill', 'warning'),
  empty: line('hopper.refill', 'warning'),
  jammed: line('hopper.jammed', 'error'),
  offline: line('hopper.offline', 'warning'),
  disabled: line('hopper.off'),
  motor_disconnected: line('hopper.motor_disconnected', 'error'),
  motor_fault_short: MOTOR_FAULT,
  motor_ot_amps: MOTOR_FAULT,
};

const normalizeState = (
  rawState: string | undefined | null,
): string | undefined => {
  if (!rawState) return undefined;

  const state = rawState.toLowerCase();
  return isUnavailableState(state) ? undefined : state;
};

// A disabled or unreachable motor alone does not establish installation.
const FITTED_STATES = new Set([
  'ready',
  'enabled',
  'litter_low',
  'empty',
  'jammed',
  'motor_fault_short',
  'motor_ot_amps',
]);

/** A missing connection entity permits status-based detection. A temporarily
 * unavailable connection entity leaves the last confirmed installation in place. */
export const reportedHopperInstallation = (
  statusState: string | undefined,
  connectedState?: string | null,
): boolean | undefined => {
  if (connectedState !== undefined) {
    const state = normalizeState(connectedState);
    if (state === 'on') return true;
    if (state === 'off') return false;
    return undefined;
  }
  return FITTED_STATES.has(normalizeState(statusState) ?? '')
    ? true
    : undefined;
};

/**
 * Maps `hopper_connected` and `hopper_status` entity states to the line's words and severity.
 *
 * When `hopper_connected` is `off`, the hopper is treated as disconnected regardless
 * of status. When connected (or connection is unknown), status drives refill/fault styling.
 */
export const hopperStatusPresentation = (
  statusState: string | undefined | null,
  connectedState?: string | undefined | null,
): HopperStatusPresentation => {
  const status = normalizeState(statusState);
  const connected = normalizeState(connectedState);

  // the hopper is removed
  if (connected === 'off') return say(line('hopper.disconnected'));
  // connected, with no status yet
  if (connected === 'on' && !status) return say(line('hopper.connected'));
  if (!status) return say(line('hopper.unavailable'));
  return say(STATUS_TABLE[status] ?? line('hopper.unknown'));
};
