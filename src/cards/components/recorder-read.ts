import { calendarDay, watchDay } from '@common/day';
import { recorderTimeZone } from '@common/frontend-hass';
import { entitiesChanged } from '@common/hass-changed';
import { sharedRequest } from '@common/shared-request';
import type { RecorderView } from '@delegates/utils/recorder-views';
import type { HomeAssistant } from '@hass/types';
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** An element that shows a view of the recorder, and the `hass` it reads through. */
type RecorderHost = ReactiveControllerHost & {
  readonly hass?: HomeAssistant;
};

/** A question as it stands: who asked, what, and the name it is shared by. */
interface Asking<Asked, Question> {
  hass: HomeAssistant;
  asked: Asked;
  question: Question;
  key: string;
}

/**
 * One view's read of the recorder, kept current for the element that shows
 * it. The element says what it asks for and draws what comes back: the
 * value, the error, whether a read is on its way, and a way to try again.
 *
 * A new question is read at once, and so is one asked through a new
 * connection. News from the view's sensors is read once they are still and
 * again once the recorder has written it. The day turning makes a new
 * question, even on a dashboard nobody touches. A refresh keeps the last
 * answer only for the same question. Of two reads only the later one is kept.
 */
export class RecorderRead<Asked, Question, Value>
  implements ReactiveController
{
  private _value: Value | undefined;
  private _error?: unknown;
  private _pending = false;

  /** The name of the question last asked; unset when the next is read at once */
  private _key: string | undefined;

  /** The `hass` last looked at, to hear news against */
  private _seen: HomeAssistant | undefined;

  /** Counts reads, so an answer to an older one is dropped */
  private _reads = 0;

  private _connected = false;
  private _settle?: ReturnType<typeof setTimeout>;
  private _confirm?: ReturnType<typeof setTimeout>;
  private _dayCheck: ReturnType<typeof setInterval> | undefined;

  /**
   * @param {RecorderHost} _host - The element that shows the view
   * @param {RecorderView<Asked, Question, Value>} _view - What it reads, and when that goes stale
   * @param {() => Asked | undefined} _asked - What the element asks for now; undefined while it wants nothing read
   */
  constructor(
    private readonly _host: RecorderHost,
    private readonly _view: RecorderView<Asked, Question, Value>,
    private readonly _asked: () => Asked | undefined,
  ) {
    _host.addController(this);
  }

  /** The last answer to the current question. */
  get value(): Value | undefined {
    return this._value;
  }

  /** Why the last read failed; unset once one succeeds. */
  get error(): unknown {
    return this._error;
  }

  /** Whether a read is on its way. */
  get pending(): boolean {
    return this._pending;
  }

  /** Reads again now, calling off any read still waiting. */
  retry(): void {
    this._schedule();
  }

  /**
   * Whether a new `hass` bears on the read: a state it depends on, the
   * connection it goes through, or the server's time zone, which decides the
   * day. The host adds this to its own `hassChanged`, so such a `hass`
   * reaches the read.
   * @param {HomeAssistant} previous - The `hass` before
   * @returns {boolean} True when the read may be stale
   */
  hassChanged(previous: HomeAssistant): boolean {
    const hass = this._host.hass;
    const asked = this._asked();
    if (!hass || asked === undefined) return false;
    return entitiesChanged(previous, hass, this._view.sensors(asked));
  }

  hostConnected(): void {
    this._connected = true;
    // A reconnected element can have the same properties as before.
    this._host.requestUpdate();
  }

  hostDisconnected(): void {
    this._connected = false;
    this._stop();
    this._stopWatchingDay();
    // news that came while the view was away went unheard
    if (this._view.news) {
      this._key = undefined;
      this._seen = undefined;
    }
  }

  hostUpdate(): void {
    if (!this._connected) return;
    // Keep the previous counter even while there is nothing to read.
    // The first visit can both start a new question and need confirmation.
    const seen = this._seen;
    this._seen = this._host.hass;
    const asking = this._ask();
    if (!asking) {
      this._drop();
      return;
    }
    // A dashboard left open overnight changes no sensor, so nothing else
    // would make the view look at the date again.
    this._dayCheck ??= watchDay(
      () => {
        const hass = this._host.hass;
        return hass && calendarDay(Date.now(), recorderTimeZone(hass));
      },
      () => this._host.requestUpdate(),
    );
    const { hass, asked, key } = asking;
    const news =
      seen &&
      hass.connection === seen.connection &&
      this._view.news?.heard(seen, hass, asked)
        ? this._view.news
        : undefined;
    if (key !== this._key || hass.connection !== seen?.connection) {
      // Only a refresh of the same list may keep old rows on screen.
      // Pet positions, the robot or even the day can now mean something else.
      this._value = undefined;
      this._error = undefined;
      this._schedule(0, news?.confirmMs);
    } else if (news) {
      this._schedule(news.settleMs, news.confirmMs);
    }
    this._key = key;
  }

  /**
   * Reads now, or once the sensors have been still for `settle` ms, and once
   * more `confirm` ms after that. A read still waiting is called off.
   * @param {number} settle - How long to wait first, in ms
   * @param {number} confirm - How long after the read to read again, in ms; 0 for no second read
   */
  private _schedule(settle = 0, confirm = 0): void {
    this._stop();
    const read = () => {
      void this._read();
      if (confirm) this._confirm = setTimeout(() => void this._read(), confirm);
    };
    if (settle) this._settle = setTimeout(read, settle);
    else read();
  }

  /** Reads what the element asks for now, and keeps the answer unless a newer read went out. */
  private async _read(): Promise<void> {
    const asking = this._ask();
    if (!asking) return;
    const { hass, question, key } = asking;
    const made = ++this._reads;
    this._pending = true;
    this._host.requestUpdate();
    let value: Value | undefined;
    let error: unknown;
    try {
      value = await sharedRequest(hass.connection, key, this._view.keepMs, () =>
        this._view.read(hass, question),
      );
    } catch (failure) {
      error = failure;
    }
    if (made !== this._reads) return;
    this._value = value;
    this._error = error;
    this._pending = false;
    this._host.requestUpdate();
  }

  /** The question the element asks now, named; undefined when there is nothing to read. */
  private _ask(): Asking<Asked, Question> | undefined {
    const hass = this._host.hass;
    const asked = this._asked();
    if (!hass || asked === undefined) return undefined;
    const question = this._view.question(hass, asked);
    if (question === undefined) return undefined;
    return {
      hass,
      asked,
      question,
      key: JSON.stringify([this._view.name, question]),
    };
  }

  /** Asked for nothing: forgets the last read and drops one on its way. */
  private _drop(): void {
    this._stop();
    this._reads++;
    this._key = undefined;
    this._stopWatchingDay();
    this._value = undefined;
    this._error = undefined;
    this._pending = false;
  }

  private _stopWatchingDay(): void {
    clearInterval(this._dayCheck);
    this._dayCheck = undefined;
  }

  private _stop(): void {
    clearTimeout(this._settle);
    clearTimeout(this._confirm);
  }
}
