import type { DutyReport } from '@/types/types';
import { localize } from '@common/localize';
import type { HomeAssistant } from '@hass/types';
import { litterRobotHelpUrl } from './litterrobot-help';
import {
  canLitterRobotSleep,
  isLitterRobotDrawerStatus,
  isLitterRobotReady,
  litterRobotAdvice,
  litterRobotEffectiveStatus,
  litterRobotStatusSaidBy,
} from './litterrobot-status';
import { detectModelKey } from './robot-model';

/** Something about the robot's hardware that the owner has to put right. */
export interface RobotAlert {
  /** The sensor that raised it */
  id: string;
  label: string;
}

/** What the card says about a robot at a glance. */
export interface RobotHeadline {
  /** Hardware alerts that are raised, in the order they are listed */
  alerts: RobotAlert[];

  /** The status to go by: `offline` whatever was last reported, once the robot drops off the cloud */
  status: string | undefined;

  /**
   * Which line stands for the robot itself: that it is offline, that it is
   * asleep, its status, or nothing because an alert already says it.
   */
  line: 'offline' | 'sleeping' | 'status' | 'none';

  /** The next step for the owner, when the status leaves one */
  advice?: string;

  /** Whisker's article about the fault, when there is one for this robot */
  helpUrl?: string;

  /**
   * "Drawer full" in the status line, a red waste bar and a warning sign are
   * one fact said three times. While the status names the drawer, the words
   * are the cue that does not rely on colour, so the gauge's sign goes. (A
   * drawer that is only filling reads as ready, and the sign stays.)
   */
  wasteCueSaid: boolean;
}

/**
 * Decides what the card's header says about a robot.
 * @param {DutyReport} duty - The robot's resolved entities
 * @param {HomeAssistant['states']} states - Home Assistant's states
 * @returns {RobotHeadline} The alerts, the robot's own line and its advice
 */
export const robotHeadline = (
  duty: DutyReport,
  states: HomeAssistant['states'] | undefined,
): RobotHeadline => {
  const stateOf = (id?: string | null) =>
    id ? states?.[id]?.state : undefined;
  // each alert names the state that raises it: mains power is the one
  // sensor here that reports trouble by turning off
  const raisable = [
    [duty.drawer_removed, 'on', 'alert.drawer_removed'],
    [duty.bonnet_removed, 'on', 'alert.bonnet_removed'],
    [duty.laser_dirty, 'on', 'alert.laser_dirty'],
    [duty.power_status, 'off', 'alert.battery'],
  ] as const;
  const alerts = raisable.flatMap(([id, raised, label]) =>
    id && stateOf(id) === raised ? [{ id, label: localize(label) }] : [],
  );

  const status = litterRobotEffectiveStatus(
    stateOf(duty.status),
    stateOf(duty.online),
  );
  // an alert says more than "ready" beside it would, and a removed bonnet
  // is the same fact as the status that reports it
  const saidBy = litterRobotStatusSaidBy(status);
  const covered =
    alerts.length > 0 &&
    (isLitterRobotReady(status) ||
      (!!saidBy && alerts.some(({ id }) => id === duty[saidBy])));
  // an idle robot inside its sleep window is waiting on purpose
  const sleeping =
    canLitterRobotSleep(status) && stateOf(duty.sleeping) === 'on';

  const line =
    stateOf(duty.online) === 'off'
      ? 'offline'
      : sleeping
        ? 'sleeping'
        : covered
          ? 'none'
          : 'status';
  const advice = covered ? undefined : litterRobotAdvice(status);

  return {
    alerts,
    status,
    line,
    advice,
    helpUrl: advice
      ? litterRobotHelpUrl(
          status,
          detectModelKey(duty.model, duty.serial_number),
        )
      : undefined,
    wasteCueSaid: line === 'status' && isLitterRobotDrawerStatus(status),
  };
};
