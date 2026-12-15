import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Wakes an open dashboard only when a status is due to change by itself. */
export class StatusClock implements ReactiveController {
  next: number | undefined;
  private _at: number | undefined;
  private _timer?: ReturnType<typeof setTimeout>;
  private _connected = false;

  constructor(private readonly _host: ReactiveControllerHost) {
    _host.addController(this);
  }

  hostConnected(): void {
    this._connected = true;
    this._host.requestUpdate();
  }

  hostUpdate(): void {
    this.next = undefined;
  }

  hostUpdated(): void {
    if (!this._connected || this._at === this.next) return;
    this._cancel();
    if (this.next === undefined) return;
    this._at = this.next;
    // A filter can be due months from now, beyond a browser timer's range.
    const wait = Math.min(86_400_000, Math.max(0, this.next - Date.now()));
    this._timer = setTimeout(this._wake, wait);
    document.addEventListener('visibilitychange', this._visible);
  }

  hostDisconnected(): void {
    this._connected = false;
    this._cancel();
  }

  private readonly _visible = () => {
    if (!document.hidden) this._wake();
  };

  private readonly _wake = () => {
    this._cancel();
    this._host.requestUpdate();
  };

  private _cancel(): void {
    clearTimeout(this._timer);
    this._at = undefined;
    document.removeEventListener('visibilitychange', this._visible);
  }
}
