import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * How long a sent value stays on show while the robot has yet to report it.
 * The integration hears back from the cloud, which can take a few seconds;
 * after this the control says what the entity says.
 */
export const SENT_HOLD_MS = 6000;

/** How long a value being typed or stepped must rest, in ms, before it is sent. */
export const TYPING_SETTLES_MS = 800;

/** Where a request a control sent stands. */
export type RequestPhase = 'idle' | 'sending' | 'sent' | 'error';

export interface SendOptions {
  /**
   * How long `sent` lasts, in ms. The robot hears through the cloud and takes
   * a while to report back; until it does, or this runs out, the control goes
   * on showing what was asked for.
   */
  holdMs: number;

  /** False once the control has moved on to something else: the answer is dropped */
  current?: () => boolean;

  /** Called with the answer, on the frame the control shows it */
  settled?: (failed: boolean) => void;

  /** Called when `sent` ends, however it ends */
  released?: () => void;
}

/**
 * One request at a time from a control to the robot: sending, then sent (and
 * held until the robot reports or time runs out) or failed. An answer that
 * arrives after the control was reset, or sent something newer, is dropped.
 */
export class SentRequest implements ReactiveController {
  phase: RequestPhase = 'idle';
  private _generation = 0;
  private _hold?: ReturnType<typeof setTimeout>;
  private _released?: () => void;
  private _deferred?: () => unknown;
  private _settling?: ReturnType<typeof setTimeout>;
  /** A rested value is waiting on the request on its way */
  private _queued = false;

  constructor(private readonly _host: ReactiveControllerHost) {
    _host.addController(this);
  }

  hostDisconnected(): void {
    clearTimeout(this._settling);
    this._deferred = undefined;
    this.reset();
  }

  /**
   * Holds a send back until the value has rested: a field reports every digit
   * and every step, and each would be its own command to the robot. A newer
   * one takes the place of one still waiting.
   * @param {() => unknown} send - Sends what the control now holds
   * @param {number} settleMs - How long the value must rest first
   */
  defer(send: () => unknown, settleMs: number): void {
    this._deferred = send;
    clearTimeout(this._settling);
    this._settling = setTimeout(this.flush, settleMs);
  }

  /** Sends what was held back now, or once the request on its way is answered. */
  flush = (): void => {
    clearTimeout(this._settling);
    const send = this._deferred;
    if (!send) return;
    // the last one is still on its way; this one follows its answer
    this._queued = this.phase === 'sending';
    if (this._queued) return;
    this._deferred = undefined;
    void send();
  };

  /** Whether a request is on its way, or just went. */
  get pending(): boolean {
    return this.phase === 'sending' || this.phase === 'sent';
  }

  /**
   * Sends a request and follows it to its answer.
   * @param {() => Promise<unknown>} call - Makes the request
   * @param {SendOptions} options - How long to hold, and what to do on the way
   */
  async send(
    call: () => Promise<unknown>,
    { holdMs, current, settled, released }: SendOptions,
  ): Promise<void> {
    clearTimeout(this._hold);
    const generation = ++this._generation;
    this._released = released;
    this._set('sending');
    let failed = false;
    try {
      await call();
    } catch {
      failed = true;
    }
    if (generation !== this._generation || current?.() === false) return;
    this._set(failed ? 'error' : 'sent');
    settled?.(failed);
    if (!failed) this._hold = setTimeout(() => this.release(), holdMs);
    if (this._queued) this.flush();
  }

  /** Ends `sent`: the robot has reported, or has had long enough to. */
  release(): void {
    clearTimeout(this._hold);
    if (this.phase !== 'sent') return;
    this._set('idle');
    this._released?.();
  }

  /** Forgets the request altogether; an answer still on its way is dropped. */
  reset(): void {
    clearTimeout(this._hold);
    this._generation++;
    this._set('idle');
    if (this._queued) this.flush();
  }

  private _set(phase: RequestPhase): void {
    this.phase = phase;
    this._host.requestUpdate();
  }
}
