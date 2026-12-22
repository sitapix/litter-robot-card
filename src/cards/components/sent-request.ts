import type { RequestPhase } from '@common/action-reading';
import type { ReactiveController, ReactiveControllerHost } from 'lit';

interface SendOptions {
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
 * An action button uses it as it is; a setting goes through `PendingSetting`,
 * which keeps the value on show around it.
 */
export class SentRequest implements ReactiveController {
  phase: RequestPhase = 'idle';
  private _generation = 0;
  private _hold?: ReturnType<typeof setTimeout>;
  private _released: (() => void) | undefined;

  constructor(
    host: ReactiveControllerHost,
    private readonly _update = () => host.requestUpdate(),
  ) {
    host.addController(this);
  }

  hostDisconnected(): void {
    this.reset();
  }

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
  }

  /**
   * Waits for a second tap before anything is sent, and gives up on it.
   * @param {number} ms - How long to wait
   */
  protected ask(ms: number): void {
    this.reset();
    this._set('confirm');
    this._hold = setTimeout(() => this.reset(), ms);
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
  }

  private _set(phase: RequestPhase): void {
    this.phase = phase;
    this._update();
  }
}
