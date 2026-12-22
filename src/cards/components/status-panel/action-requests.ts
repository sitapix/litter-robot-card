import { SentRequest } from '@cards/components/sent-request';
import {
  type ActionDuty,
  type ActionKind,
  type ActionReading,
  actionEntity,
} from '@common/action-reading';
import { haptic } from '@common/haptic';
import { dutyStatus } from '@common/litterrobot-status';
import type { HomeAssistant } from '@hass/types';
import type { HassEntities } from '@hass/ws/types';
import type { ReactiveControllerHost } from 'lit';

/** How long a button waits for the tap that confirms it, in ms. */
export const CONFIRM_MS = 5000;

/** A second tap this soon is the end of a double tap, not an answer, in ms. */
export const DOUBLE_TAP_MS = 400;

/** The face owns the request. Only the button showing it needs to redraw. */
export class ActionRequest extends SentRequest {
  button: ReactiveControllerHost | undefined;
  private _target = '';
  private _status: string | undefined;
  private _askedAt = 0;

  constructor(host: ReactiveControllerHost) {
    super(host, () => this.button?.requestUpdate());
  }

  /** A new target starts fresh. A new status answers the old request. */
  observe(entity: string, status: string | undefined): void {
    if (this.phase === 'idle') return;
    if (
      entity !== this._target ||
      (this.phase !== 'sending' && status !== this._status)
    )
      this.reset();
  }

  async run(
    hass: HomeAssistant,
    { entity, call, status, holdMs, locked, confirm }: ActionReading,
  ): Promise<void> {
    if (locked || this.pending) return;
    this._target = entity;
    this._status = status;
    if (confirm) {
      const now = Date.now();
      if (this.phase !== 'confirm') {
        this._askedAt = now;
        haptic('warning');
        this.ask(CONFIRM_MS);
        return;
      }
      if (now - this._askedAt < DOUBLE_TAP_MS) return;
    }
    haptic('light');
    await this.send(
      () => hass.callService(call.domain, call.service, { entity_id: entity }),
      {
        holdMs,
        settled: (failed) => haptic(failed ? 'failure' : 'success'),
      },
    );
  }
}

/** One request per action on this robot, even while its menu is closed. */
export class ActionRequests {
  private readonly _requests = new Map<ActionKind, ActionRequest>();

  constructor(private readonly _host: ReactiveControllerHost) {}

  get(kind: ActionKind): ActionRequest {
    let request = this._requests.get(kind);
    if (!request) {
      request = new ActionRequest(this._host);
      this._requests.set(kind, request);
    }
    return request;
  }

  observe(duty: ActionDuty = {}, states?: HassEntities): void {
    const status = dutyStatus(duty, states);
    for (const [kind, request] of this._requests)
      request.observe(actionEntity(kind, duty), status);
  }
}
