import { haptic } from '@common/haptic';
import { UNAVAILABLE } from '@hass/data/entity/entity';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { SentRequest } from './sent-request';

/**
 * How long a sent value stays on show while the robot has yet to report it.
 * The integration hears back from the cloud, which can take a few seconds;
 * after this the control says what the entity says.
 */
export const SENT_HOLD_MS = 6000;

/** How long a value being typed or stepped must rest, in ms, before it is sent. */
export const TYPING_SETTLES_MS = 800;

/** The element a setting is drawn in, which is handed Home Assistant's `hass`. */
type SettingHost = ReactiveControllerHost & { hass?: HomeAssistant };

export interface SettingOptions<T> {
  /** The entity the setting is for. Given another, the setting starts afresh. */
  entity: () => string;

  /** The value the robot reports, read from its entity. */
  reported: (state: HassEntity) => T;

  /** Asks Home Assistant to put the entity to a value. */
  send: (value: T, entity: string) => Promise<unknown>;

  /** How long, in ms, a value must rest before it is sent; `flush` sends it at once. */
  settleMs: number;

  /**
   * Lays a value over an earlier one; without it the later one replaces it.
   * A setting made of parts (a light's brightness and colour) is set a part
   * at a time: each command carries the parts set since the last one, and
   * the control shows them over what the robot reports.
   */
  merge?: (earlier: T, later: T) => T;

  /** The line the setting shares with others that go to the same device. */
  line?: () => SettingLine | undefined;

  /** Plays the failure haptic when a command fails. */
  failureHaptic?: boolean;
}

/** What a line needs to know of a setting on it. */
interface OnLine {
  readonly busy: boolean;
}

/**
 * Settings that reach a device one command at a time. The night light and
 * the row for its mode both go to the light: while a command from one of
 * them is on its way, the other waits for its answer, its control disabled.
 */
export class SettingLine {
  /** The last command sent on the line, answered or not. */
  answer: Promise<unknown> = Promise.resolve();

  /** Each setting on the line, and the element that draws it. */
  private readonly _settings = new Map<OnLine, ReactiveControllerHost>();

  /**
   * Puts a setting on the line.
   * @param {OnLine} setting - The setting
   * @param {ReactiveControllerHost} host - The element that draws it
   */
  join(setting: OnLine, host: ReactiveControllerHost): void {
    this._settings.set(setting, host);
  }

  /**
   * Takes a setting off the line.
   * @param {OnLine} setting - The setting
   */
  leave(setting: OnLine): void {
    this._settings.delete(setting);
  }

  /**
   * Whether a command from another setting on the line is on its way.
   * @param {OnLine} setting - The setting asking
   * @returns {boolean} True while it has to wait
   */
  busyBesides(setting: OnLine): boolean {
    for (const other of this._settings.keys()) {
      if (other !== setting && other.busy) return true;
    }
    return false;
  }

  /** A command on the line went or was answered: every setting on it draws again. */
  moved(): void {
    for (const host of this._settings.values()) host.requestUpdate();
  }
}

/**
 * A setting on its way to the robot. What is set shows at once and goes once
 * it has rested; a value set while a command is on its way follows that
 * command's answer, the latest one winning. A sent value stays on show until
 * the robot reports the entity anew or the hold runs out, and is dropped if
 * the command fails. An answer for an entity the control no longer shows is
 * ignored. A control taken off the page sends what it still held. Callers say
 * only what to send.
 */
export class PendingSetting<T> implements ReactiveController {
  private readonly _request: SentRequest;
  /** Set and not yet sent: resting, or waiting for the command on its way. */
  private _waiting: T | undefined;
  private _resting: ReturnType<typeof setTimeout> | undefined;
  /** Sent, and on show until the robot reports or the hold runs out. */
  private _sent: T | undefined;
  /** The entity, and its state, as of the host's last update. */
  private _entity?: string;
  private _state: HassEntity | undefined;
  private _line: SettingLine | undefined;
  /** The last command sent for the setting, answered or not. */
  private _answer: Promise<unknown> = Promise.resolve();

  /**
   * @param {SettingHost} _host - The element the setting is drawn in
   * @param {SettingOptions<T>} _options - Which entity, and how to read and send its value
   */
  constructor(
    private readonly _host: SettingHost,
    private readonly _options: SettingOptions<T>,
  ) {
    this._request = new SentRequest(_host);
    _host.addController(this);
  }

  /** Whether a command for the setting is on its way. */
  get busy(): boolean {
    return this._request.phase === 'sending';
  }

  /** Whether the last command failed. It stays so until the next one goes. */
  get failed(): boolean {
    return this._request.phase === 'error';
  }

  /** Whether the setting waits for another on its line, whose command is on its way. */
  get blocked(): boolean {
    return !!this._line?.busyBesides(this);
  }

  /**
   * The value the control shows: what was set or sent, over what the robot
   * reports.
   * @param {HassEntity} state - The entity as the robot last reported it
   * @returns {T} The value to show
   */
  shown(state: HassEntity): T {
    return this._over(this._options.reported(state), this._sent, this._waiting);
  }

  /**
   * Shows a value at once and sends it once it has rested: a field reports
   * every digit and every step, and each would be its own command to the
   * robot. It takes the place of a value still waiting.
   * @param {T} value - The value to put the entity to, or the parts of it that changed
   */
  set(value: T): void {
    this._waiting =
      this._waiting === undefined ? value : this._merge(this._waiting, value);
    clearTimeout(this._resting);
    this._resting = setTimeout(this.flush, this._options.settleMs);
    this._host.requestUpdate();
  }

  /** Sends what was set now, or once the command on its way is answered. */
  flush = (): void => {
    clearTimeout(this._resting);
    this._resting = undefined;
    void this._next();
  };

  hostConnected(): void {
    this._joinLine();
  }

  hostUpdate(): void {
    const entity = this._options.entity();
    const state = this._host.hass?.states?.[entity];
    if (entity !== this._entity) {
      // what was set for one entity is not for another
      if (this._entity !== undefined) this._forget();
    } else if (state !== this._state) {
      // the robot has reported: from now on the control says what it says
      this._request.release();
    }
    this._entity = entity;
    this._state = state;
    this._joinLine();
    // a value waiting on the line goes once the line has every setting draw again
    void this._next();
  }

  hostDisconnected(): void {
    this._sendHeld();
    this._forget();
    this._line?.leave(this);
    this._line = undefined;
  }

  /** Sends the value waiting, unless it is resting or a command is on its way. */
  private async _next(): Promise<void> {
    const value = this._waiting;
    if (
      value === undefined ||
      this._resting !== undefined ||
      this.busy ||
      this.blocked
    ) {
      return;
    }
    this._waiting = undefined;
    const entity = this._options.entity();
    if (!this._isNews(value, entity)) {
      // the robot is away, or already has this value: show its real state
      this._host.requestUpdate();
      return;
    }
    this._sent =
      this._sent === undefined ? value : this._merge(this._sent, value);
    const answered = this._request.send(() => this._send(value, entity), {
      holdMs: SENT_HOLD_MS,
      current: () => this._options.entity() === entity,
      settled: (failed) => {
        if (!failed) return;
        if (this._options.failureHaptic) haptic('failure');
        this._sent = undefined;
      },
      released: () => {
        this._sent = undefined;
      },
    });
    this._line?.moved();
    await answered;
    this._line?.moved();
    // a value set while this one was on its way follows it
    await this._next();
  }

  /** Whether the robot can be reached and has yet to be asked for a value. */
  private _isNews(value: T, entity: string): boolean {
    const state = this._host.hass?.states?.[entity];
    return (
      !!state &&
      state.state !== UNAVAILABLE &&
      value !== this._over(this._options.reported(state), this._sent)
    );
  }

  /** Sends a command, and keeps its answer for whatever has to follow it. */
  private _send(value: T, entity: string): Promise<unknown> {
    const answer = this._options.send(value, entity);
    this._follow(answer);
    return answer;
  }

  private _follow(answer: Promise<unknown>): void {
    const settled = Promise.resolve(answer).catch(() => {});
    this._answer = settled;
    if (this._line) this._line.answer = settled;
  }

  /**
   * Sends a value still resting or waiting as the control leaves the page:
   * closing the panel must not lose what was just set. It follows any command
   * on its way. Nothing is left to draw a failure on: Home Assistant shows its
   * own message for a call that fails.
   */
  private _sendHeld(): void {
    const value = this._waiting;
    const entity = this._entity;
    if (
      value === undefined ||
      entity === undefined ||
      entity !== this._options.entity() ||
      !this._isNews(value, entity)
    )
      return;
    const before = Promise.all([this._answer, this._line?.answer]);
    this._follow(
      before.then(() => this._options.send(value, entity)).catch(() => {}),
    );
  }

  /** Drops what was set and sent; an answer still on its way is ignored. */
  private _forget(): void {
    clearTimeout(this._resting);
    this._resting = undefined;
    this._waiting = undefined;
    this._sent = undefined;
    this._request.reset();
    this._line?.moved();
  }

  /** Moves the setting onto the line it is given now, off any other. */
  private _joinLine(): void {
    const line = this._options.line?.();
    if (line === this._line) return;
    this._line?.leave(this);
    line?.join(this, this._host);
    this._line = line;
  }

  private _merge(earlier: T, later: T): T {
    return this._options.merge ? this._options.merge(earlier, later) : later;
  }

  /** Lays each value given over the one before it. */
  private _over(reported: T, ...layers: (T | undefined)[]): T {
    return layers.reduce<T>(
      (shown, layer) =>
        layer === undefined ? shown : this._merge(shown, layer),
      reported,
    );
  }
}
