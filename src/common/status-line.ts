import { choiceOf, switchOf } from '@/config/choice';
import type { DutyReport } from '@/types/types';
import { actionEntity } from '@common/action-reading';
import { entityIn, stateIn } from '@common/duty-entities';
import {
  formatTime,
  parseTimestamp,
  viewerLanguage,
} from '@common/frontend-hass';
import { hopperStatusPresentation } from '@common/hopper-status';
import { localize } from '@common/localize';
import { memo } from '@common/memo';
import { stateActive } from '@hass/common/entity/state_active';
import { isUnavailableState } from '@hass/data/entity/entity';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { Config } from '@type/config';
import { litterRobotHelpUrl } from './litterrobot-help';
import {
  canLitterRobotSleep,
  dutyStatus,
  isLitterRobotDrawerStatus,
  isLitterRobotReachable,
  isLitterRobotReady,
  isLitterRobotWaitingToCycle,
  litterRobotAdvice,
  litterRobotStatusPresentation,
  litterRobotStatusSaidBy,
  litterRobotStatusWords,
  needsAttention,
  type Severity,
  type StatusSign,
} from './litterrobot-status';
import { detectModelKey } from './robot-model';

/** The signs a chip can carry, from the card's own set. */
type ChipSymbol = Exclude<StatusSign, 'none'> | 'warning';

/** The sign before a chip's words, in its state's colour. */
type ChipSign =
  | { symbol: ChipSymbol; severity?: Severity }
  | { icon: string; severity: Severity };

/** One thing the card says about the robot, as a chip that opens its entity. */
export interface StatusChip {
  /** What it is about, so each can be told apart */
  kind:
    | 'alert'
    | 'offline'
    | 'sleeping'
    | 'status'
    | 'hopper'
    | 'cleaning'
    | 'filter';

  /** The entity it opens, and names in its tooltip */
  entity: string;

  /** Needs the owner: set in full ink */
  attention: boolean;

  /** Says only that all is well, so it is set quieter than the card's labels */
  quiet?: boolean;

  /** A calm note a size down, under the robot's own line */
  note?: boolean;

  sign?: ChipSign;

  /** The status, in the card's words or Home Assistant's */
  words: string | { state: HassEntity };

  /** How many clean cycles the drawer has room for. */
  countdown?: string;

  /** A reading under the status, with the time in the viewer's format */
  detail?: ReturnType<typeof lastSeenCaption> & { time: Date };

  /** The next step for the owner, said under the chip */
  advice?: { text: string; helpUrl: string | undefined };
}

/** Everything the card's status line says about a robot. */
export interface StatusLine {
  /** The chips, in the order they are read */
  chips: StatusChip[];

  /** Next change the clock alone can make to these words, in epoch ms. */
  refreshAt?: number;

  /** The status to go by: `offline` whatever was last reported, once the robot drops off the cloud */
  status: string | undefined;

  /**
   * "Drawer full" in the status line, a red waste bar and a warning sign are
   * one fact said three times. While the status names the drawer, the words
   * are the cue that does not rely on colour, so the gauge's sign goes. (A
   * drawer that is only filling reads as ready, and the sign stays.)
   */
  wasteCueSaid: boolean;

  /** The robot is out of reach, so its levels are the last it reported */
  stale: boolean;
}

const timeSamples = new Map<string, string[]>();

/** The time keeps room for double digits and for longer phrases such as
 * the French "la semaine dernière", so a tick never moves the levels. */
const lastSeenCaption = (language = 'en') => {
  const [before, after] = localize('card.offline_seen').split('{when}');
  const samples = memo(timeSamples, language, () => {
    const relative = new Intl.RelativeTimeFormat(language.replace('_', '-'), {
      numeric: 'auto',
    });
    return [
      relative.format(-55, 'second'),
      relative.format(-55, 'minute'),
      relative.format(-1, 'week'),
    ];
  });
  return { before, after, samples };
};

const lastSeenDetail = (
  state: string | undefined,
  language = 'en',
): StatusChip['detail'] => {
  if (!state) return undefined;
  const time = new Date(state);
  if (Number.isNaN(time.getTime())) return undefined;
  return { time, ...lastSeenCaption(language) };
};

/**
 * The robot's own chip: that it is offline (and since when), asleep, or its
 * status; none while an alert already says it.
 */
const robotChip = (
  duty: DutyReport,
  hass: HomeAssistant,
  line: 'offline' | 'sleeping' | 'status' | 'none',
): StatusChip | undefined => {
  if (line === 'offline') {
    const detail = lastSeenDetail(
      stateIn(hass.states, duty.last_seen),
      viewerLanguage(hass),
    );
    return {
      kind: 'offline',
      entity:
        stateIn(hass.states, duty.online) === 'off'
          ? duty.online!
          : duty.status!,
      // no cleaning is seen or started from here until it is back
      attention: true,
      sign: { symbol: 'offline', severity: 'warning' },
      words: localize('card.offline'),
      ...(detail && { detail }),
    };
  }
  if (line === 'sleeping') {
    return {
      kind: 'sleeping',
      entity: duty.sleeping!,
      attention: false,
      words: localize('card.sleeping'),
    };
  }
  const state = entityIn(hass.states, duty.status);
  if (line !== 'status' || !state) return undefined;
  const { icon, severity, sign } = litterRobotStatusPresentation(state.state);
  return {
    kind: 'status',
    entity: duty.status!,
    // a status that needs the owner reads in full ink; a calm one stays
    // quiet. Ready is where the robot sits nearly all day, so it is plain
    // grey words with no sign: the card only raises its voice when
    // something changes.
    attention: needsAttention(severity),
    ...(sign === 'none' && { quiet: true }),
    ...(sign !== 'none' && {
      sign: sign ? { symbol: sign, severity } : { icon, severity },
    }),
    ...(litterRobotStatusWords(state.state, viewerLanguage(hass)) ?? {
      words: { state },
    }),
  };
};

/**
 * A LitterHopper that needs the owner: a refill, a jam, a fault. A hopper
 * that is ready, off or removed says nothing, unless the config asks for
 * its state at all times; then it is a quiet note under the robot's line.
 */
const hopperChip = (
  duty: DutyReport,
  hass: HomeAssistant,
  always: boolean,
): StatusChip | undefined => {
  const status = entityIn(hass.states, duty.hopper_status);
  const connected = entityIn(hass.states, duty.hopper_connected);
  const connectionOnly =
    connected &&
    (connected.state === 'off' || !status || isUnavailableState(status.state));
  const entity = connectionOnly
    ? duty.hopper_connected
    : status && duty.hopper_status;
  if (!entity) return undefined;
  const { label, severity } = hopperStatusPresentation(
    status?.state,
    connected?.state,
  );
  const attention = needsAttention(severity);
  if (!attention && !always) return undefined;
  return {
    kind: 'hopper',
    entity,
    attention,
    note: !attention,
    // the same two signs the rest of the card uses: a triangle to act on, an
    // octagon for something broken
    ...(attention && {
      sign: { symbol: severity === 'error' ? 'fault' : 'warning', severity },
    }),
    words: label,
  };
};

const MINUTE = 60_000;

/** Only the active wait or sleep window can give its status a time. */
const timedStatus = (
  kind: StatusChip['kind'],
  duty: DutyReport,
  hass: HomeAssistant,
  now: number,
) => {
  if (kind === 'sleeping') {
    // The sensor can still be reporting the previous night's end.
    const end = parseTimestamp(stateIn(hass.states, duty.sleep_end));
    if (end > now && end - now <= 25 * 60 * MINUTE) {
      return {
        words: localize('card.sleep_until', { time: formatTime(hass, end) }),
        refreshAt: end,
      };
    }
  }
  if (kind !== 'status' || stateIn(hass.states, duty.sleeping) === 'on') return;
  const status = entityIn(hass.states, duty.status);
  if (!status || !isLitterRobotWaitingToCycle(status.state)) return;
  const delay = entityIn(hass.states, duty.cycle_delay);
  const minutes = Number(delay?.state);
  const start = parseTimestamp(status.last_changed);
  // A delay edited during this wait may only apply to the next cycle.
  if (
    !Number.isInteger(minutes) ||
    minutes <= 0 ||
    minutes > 60 ||
    start > now ||
    parseTimestamp(delay?.last_changed) > start
  )
    return;
  const end = start + minutes * MINUTE;
  const remaining = Math.ceil((end - now) / MINUTE);
  if (!(remaining > 0)) return;
  return {
    words: localize('status.cleaning_in', { minutes: remaining }),
    refreshAt: end - (remaining - 1) * MINUTE,
  };
};

/**
 * Decides what the card's status line says about a robot: its hardware
 * alerts, its own line (offline, asleep or its status) with the next step,
 * its hopper, and the reminder to clean it.
 * @param {DutyReport} duty - The robot's resolved entities
 * @param {HomeAssistant} hass - Home Assistant, for its states and language
 * @param {Config} [config] - The card config: the hopper and cleaning settings
 * @param {number} now - Current time in milliseconds since the epoch
 * @returns {StatusLine} The chips, and what the rest of the card needs to know
 */
export const statusLine = (
  duty: DutyReport,
  hass: HomeAssistant,
  config?: Pick<
    Config,
    'hopper_status' | 'cleaning_entity' | 'show_timing' | 'show_filter_reminder'
  >,
  now = Date.now(),
): StatusLine => {
  const stateOf = (id?: string | null) => stateIn(hass.states, id);
  // Power status is on for AC. Off can mean battery or no connection.
  const raisable = [
    [duty.drawer_removed, 'on', 'alert.drawer_removed'],
    [duty.bonnet_removed, 'on', 'alert.bonnet_removed'],
    [duty.laser_dirty, 'on', 'alert.laser_dirty'],
    [duty.power_status, 'off', 'alert.power'],
  ] as const;
  const alerts = raisable.flatMap(([id, raised, label]): StatusChip[] =>
    id && stateOf(id) === raised
      ? [
          {
            kind: 'alert',
            entity: id,
            attention: true,
            sign: { symbol: 'warning', severity: 'warning' },
            words: localize(label),
          },
        ]
      : [],
  );

  const status = dutyStatus(duty, hass.states);
  let refreshAt: number | undefined;
  let filterDue: StatusChip | undefined;
  const filter = duty.next_filter_replacement;
  if (filter && switchOf(config, 'show_filter_reminder')) {
    const due = parseTimestamp(stateOf(filter));
    if (due > now) refreshAt = due;
    else if (due <= now) {
      filterDue = {
        kind: 'filter',
        entity: filter,
        attention: true,
        sign: { symbol: 'warning', severity: 'warning' },
        words: localize('alert.filter'),
      };
    }
  }
  // an alert says more than "ready" beside it would, and a removed bonnet
  // is the same fact as the status that reports it
  const saidBy = litterRobotStatusSaidBy(status);
  const covered =
    ((alerts.length > 0 || !!filterDue) && isLitterRobotReady(status)) ||
    (!!saidBy && alerts.some(({ entity }) => entity === duty[saidBy]));
  // an idle robot inside its sleep window is waiting on purpose
  const sleeping =
    canLitterRobotSleep(status) && stateOf(duty.sleeping) === 'on';
  const line =
    status === 'offline'
      ? 'offline'
      : sleeping
        ? 'sleeping'
        : covered
          ? 'none'
          : 'status';

  const robot = robotChip(duty, hass, line);
  if (robot && switchOf(config, 'show_timing')) {
    const timed = timedStatus(robot.kind, duty, hass, now);
    if (timed) {
      robot.words = timed.words;
      refreshAt = Math.min(refreshAt ?? Infinity, timed.refreshAt);
    }
  }
  const advice = covered
    ? undefined
    : isLitterRobotDrawerStatus(status) &&
        !actionEntity('reset_waste_drawer', duty)
      ? localize('advice.empty_drawer')
      : litterRobotAdvice(status);
  if (robot && advice) {
    robot.advice = {
      text: advice,
      helpUrl: litterRobotHelpUrl(
        status,
        detectModelKey(duty.model, duty.serial_number),
      ),
    };
  }

  const hopper = hopperChip(
    duty,
    hass,
    choiceOf(config, 'hopper_status') === 'always',
  );
  const cleaning = config?.cleaning_entity;
  const dirty = entityIn(hass.states, cleaning);

  return {
    chips: [
      ...alerts,
      ...(robot ? [robot] : []),
      ...(hopper ? [hopper] : []),
      ...(filterDue ? [filterDue] : []),
      ...(cleaning && dirty && stateActive(dirty)
        ? [
            {
              kind: 'cleaning',
              entity: cleaning,
              attention: true,
              sign: { icon: 'mdi:broom', severity: 'warning' },
              words: localize('cleaning.needed'),
            } satisfies StatusChip,
          ]
        : []),
    ],
    status,
    ...(refreshAt !== undefined && { refreshAt }),
    wasteCueSaid: line === 'status' && isLitterRobotDrawerStatus(status),
    stale: !isLitterRobotReachable(status),
  };
};
