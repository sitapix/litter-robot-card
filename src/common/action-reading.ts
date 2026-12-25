import type { DutyReport } from '@/types/types';
import { stateIn } from '@common/duty-entities';
import { UNAVAILABLE } from '@hass/data/entity/entity';
import type { HassEntities } from '@hass/ws/types';
import { isDrawerNearlyFull } from './level-reading';
import {
  canLitterRobotCycle,
  canLitterRobotReset,
  dutyStatus,
  isLitterRobotDrawerDue,
  isLitterRobotDrawerStatus,
  isLitterRobotReachable,
  isLitterRobotWaitingToCycle,
  litterRobotCycleLabel,
  litterRobotCycleLabels,
  litterRobotStatusPresentation,
} from './litterrobot-status';
import { localize, type TranslationKey } from './localize';
import { familyOf, identifyModelKey } from './robot-model';

/** What an action button asks the robot to do. */
export type ActionKind =
  'vacuum' | 'reset' | 'reset_waste_drawer' | 'change_filter';

/** Where a request a control sent stands. `confirm` waits for a second tap. */
export type RequestPhase = 'idle' | 'confirm' | 'sending' | 'sent' | 'error';

/** The robot's identity and the entities its action buttons read. */
export type ActionDuty = Partial<
  Pick<
    DutyReport,
    | 'model'
    | 'serial_number'
    | 'litter_box'
    | 'reset'
    | 'change_filter'
    | 'reset_waste_drawer'
    | 'waste_drawer'
    | 'status'
    | 'online'
  >
>;

/** The card's own symbols an action button draws. */
type ActionSymbol = 'play' | 'reset' | 'drawer' | 'check';

/** One action: the entity it acts on, how it is worded, and what a tap calls. */
interface Action {
  field: 'litter_box' | 'reset' | 'change_filter' | 'reset_waste_drawer';
  symbol: ActionSymbol;
  label: TranslationKey;
  sent: TranslationKey;
  retry: TranslationKey;
  domain: string;
  service: string;

  /** How long a sent request holds the button, in ms */
  holdMs: number;
}

/** How long a button says its request went, in ms. */
const SENT_MS = 1500;

/**
 * The longest a robot is given to report a cycle it was asked for, in ms. A
 * cycle takes the robot a while to report. Until it does, the button stays on
 * "Requested": going back to "Start cycle" at once reads as if nothing
 * happened, and invites a second request.
 */
const CYCLE_REPORT_MS = 25_000;

const PRESS = { domain: 'button', service: 'press', holdMs: SENT_MS };

const ACTIONS: Record<ActionKind, Action> = {
  vacuum: {
    field: 'litter_box',
    symbol: 'play',
    label: 'action.cycle',
    sent: 'action.cycle.sent',
    retry: 'action.cycle.retry',
    domain: 'vacuum',
    service: 'start',
    holdMs: CYCLE_REPORT_MS,
  },
  reset: {
    field: 'reset',
    symbol: 'reset',
    label: 'action.reset',
    sent: 'action.reset.sent',
    retry: 'action.reset.retry',
    ...PRESS,
  },
  change_filter: {
    field: 'change_filter',
    symbol: 'check',
    label: 'action.filter',
    sent: 'action.filter.sent',
    retry: 'action.filter.retry',
    ...PRESS,
  },
  reset_waste_drawer: {
    field: 'reset_waste_drawer',
    symbol: 'drawer',
    label: 'action.drawer',
    sent: 'action.drawer.sent',
    retry: 'action.drawer.retry',
    ...PRESS,
  },
};

/**
 * The entity an action button acts on.
 * @param {ActionKind} kind - What the button asks for
 * @param {ActionDuty} duty - The robot's entities
 * @returns {string} The entity, or an empty string when the card omits the action
 */
export const actionEntity = (kind: ActionKind, duty: ActionDuty): string => {
  const entity = duty[ACTIONS[kind].field];
  if (!entity) return '';
  if (kind === 'reset_waste_drawer') {
    // Home Assistant exposes a reset on the LR5, but the reading can stay
    // unchanged until the robot measures the drawer during its next cycle.
    const model = identifyModelKey(duty.model, duty.serial_number);
    if (model && familyOf(model) === 'lr5') return '';
  }
  return entity;
};

/**
 * The entities an action button's reading comes from.
 * @param {ActionKind} kind - What the button asks for
 * @param {ActionDuty} duty - The robot's entities
 * @returns {(string | null | undefined)[]} Its own entity, and the robot's status and online sensors
 */
export const actionWatched = (
  kind: ActionKind,
  duty: ActionDuty,
): (string | null | undefined)[] => [
  actionEntity(kind, duty),
  duty.status,
  duty.online,
  ...(kind === 'reset_waste_drawer' ? [duty.waste_drawer] : []),
];

/**
 * Whether an action waits for a second tap. None of these can be taken back,
 * and a stray tap is easy on a wall tablet. Emptying a drawer that is due is
 * the job at hand, so it goes at once. Starting a cycle only cleans.
 */
const needsConfirming = (
  kind: ActionKind,
  duty: ActionDuty,
  states: HassEntities | undefined,
  status: string | undefined,
): boolean => {
  if (kind === 'vacuum') return false;
  if (kind !== 'reset_waste_drawer') return true;
  return !(
    isLitterRobotDrawerDue(status) ||
    isDrawerNearlyFull(stateIn(states, duty.waste_drawer))
  );
};

/** The actions on the card's face, in order. */
const FACE_ACTIONS: readonly ActionKind[] = ['vacuum', 'reset_waste_drawer'];

/**
 * The actions the card offers on its face or in device controls.
 * @param {ActionDuty} duty - The robot's entities
 * @returns {ActionKind[]} Their kinds, in the order they are drawn
 */
export const faceActions = (duty: ActionDuty): ActionKind[] =>
  FACE_ACTIONS.filter((kind) => actionEntity(kind, duty));

/** What an action button shows, and what a tap on it sends. */
export interface ActionReading {
  /** The entity the button acts on; empty when the robot has none */
  entity: string;

  /** The service a tap calls on the entity */
  call: { domain: string; service: string };

  /** How long a sent request holds the button, in ms */
  holdMs: number;

  /**
   * The robot's status as the button goes by it: offline when the robot is
   * off the cloud. Once it changes, what the button said about a request is
   * no longer news.
   */
  status: string | undefined;

  /** The entities the reading comes from, which whatever draws it watches */
  watched: (string | null | undefined)[];

  /** Its words: the action, how its request went, or the cycle under way */
  label: string;

  /** Its sign: one of the card's symbols, or Home Assistant's icon for the status */
  sign: { symbol: ActionSymbol } | { icon: string };

  /** Something is under way: the request is being sent, or the robot is cleaning */
  busy: boolean;

  /** A tap does nothing: the request is still out, a cycle is under way, or the robot cannot take it */
  locked: boolean;

  /** The first tap only asks for a second */
  confirm: boolean;

  /** The robot's state calls for this action: it is drawn as the main button */
  primary: boolean;

  /** What a screen reader hears of the request */
  announcement: string;

  /** Every caption the button can come to show, so it keeps the width of the longest */
  captions: string[];
}

/**
 * Everything an action button says and does, from the robot's state and the
 * button's own request. A cycle under way replaces the cycle button's words
 * and locks it; a robot that cannot be reached locks every button; a status
 * that reports a full drawer makes Mark drawer empty the main button, and
 * Start cycle otherwise.
 * @param {ActionKind} kind - What the button asks for
 * @param {ActionDuty} duty - The robot's entities
 * @param {HassEntities | undefined} states - Home Assistant's states
 * @param {RequestPhase} phase - Where the button's own request stands
 * @returns {ActionReading} What to draw, and what a tap sends
 */
export const actionReading = (
  kind: ActionKind,
  duty: ActionDuty,
  states: HassEntities | undefined,
  phase: RequestPhase,
): ActionReading => {
  const action = ACTIONS[kind];
  const entity = actionEntity(kind, duty);
  const status = dutyStatus(duty, states);

  const cycleLabel =
    kind === 'vacuum' ? litterRobotCycleLabel(status) : undefined;
  // A countdown locks the button without showing a spinner.
  const waiting = kind === 'vacuum' && isLitterRobotWaitingToCycle(status);
  const unavailable =
    !entity ||
    stateIn(states, entity) === UNAVAILABLE ||
    !isLitterRobotReachable(status) ||
    (kind === 'reset' && !canLitterRobotReset(status)) ||
    (kind === 'vacuum' && !canLitterRobotCycle(status));
  const pending = phase === 'sending' || phase === 'sent';
  const locked = pending || unavailable;
  const primaryKind: ActionKind = isLitterRobotDrawerStatus(status)
    ? 'reset_waste_drawer'
    : 'vacuum';

  const label = localize(action.label);
  const sending = localize('action.sending');
  const sent = localize(action.sent);
  const retry = localize(action.retry);
  const confirming = localize('action.confirm');
  // a retry was confirmed the first time
  const confirm =
    phase !== 'error' && needsConfirming(kind, duty, states, status);

  return {
    entity,
    call: { domain: action.domain, service: action.service },
    holdMs: action.holdMs,
    status,
    watched: actionWatched(kind, duty),
    label:
      cycleLabel ||
      { idle: label, confirm: confirming, sending, sent, error: retry }[phase],
    sign: waiting
      ? { icon: litterRobotStatusPresentation(status).icon }
      : { symbol: phase === 'sent' && !cycleLabel ? 'check' : action.symbol },
    busy: phase === 'sending' || (!!cycleLabel && !waiting),
    locked,
    confirm,
    primary: !locked && kind === primaryKind,
    announcement: {
      idle: '',
      confirm: localize('action.confirm_hint', { action: label }),
      sending: `${label}. ${sending}`,
      sent,
      error: localize('action.failed'),
    }[phase],
    captions: [
      label,
      sending,
      sent,
      retry,
      ...(kind === 'vacuum' ? litterRobotCycleLabels() : [confirming]),
    ],
  };
};
