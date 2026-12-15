import { renderSign } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import { SentRequest } from '@cards/components/sent-request';
import {
  type ActionDuty,
  type ActionKind,
  type ActionReading,
  actionEntity,
  actionReading,
  actionWatched,
} from '@common/action-reading';
import { haptic } from '@common/haptic';
import { dutyStatus } from '@common/litterrobot-status';
import { moreInfo } from '@hass/events/more-info';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { statusPanelItemStyles as styles } from './styles';

/** How long a press must last to count as a hold. */
export const HOLD_MS = 500;

/** How far a press may wander, in px, and still be a hold. */
const HOLD_SLOP = 10;

/**
 * One action button: tap runs the action, hold opens the entity's more-info
 * dialog. What it shows and whether a tap runs is `actionReading`'s to say;
 * the button keeps its request and times the hold. Long presses do not fire
 * `contextmenu` in every webview, so the hold is timed from the pointer
 * events.
 */
@customElement('litter-robot-status-panel-item')
export class LitterRobotStatusPanelItem extends HassElement {
  static override readonly styles = styles;

  @property({ type: String, reflect: true, attribute: 'item-type' })
  itemType: ActionKind = 'reset';

  /**
   * The robot's entities: the one the button acts on, and the status it
   * reports, which says whether the action can run, independent of the
   * request. Off the cloud (its `online` sensor), that status is not trusted.
   */
  @property({ attribute: false })
  duty: ActionDuty = {};

  private readonly _request = new SentRequest(this);
  private _holdTimer: ReturnType<typeof setTimeout> | undefined;
  private _held = false;
  private _pressedAt?: { x: number; y: number };

  /** What the button shows now, and what a tap sends. */
  private get _reading(): ActionReading {
    return actionReading(
      this.itemType,
      this.duty,
      this.hass?.states,
      this._request.phase,
    );
  }

  /** The entity the button acts on. */
  get entity(): string {
    return actionEntity(this.itemType, this.duty);
  }

  protected override get watched() {
    return actionWatched(this.itemType, this.duty);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelHold();
  }

  private _statusAtTap: string | undefined;

  /**
   * What the button said about a request stops being true once the robot
   * reports something new: a "Requested" has been answered, and a "couldn't
   * send" may have gone through after all.
   */
  protected override willUpdate(): void {
    const { phase } = this._request;
    if (
      (phase === 'sent' || phase === 'error') &&
      dutyStatus(this.duty, this.hass?.states) !== this._statusAtTap
    ) {
      this._request.reset();
    }
  }

  private _startHold(ev: PointerEvent): void {
    this._held = false;
    this._pressedAt = { x: ev.clientX, y: ev.clientY };
    this._cancelHold();
    if (this._request.pending) return;
    this._holdTimer = setTimeout(() => {
      this._held = true;
      haptic('medium');
      moreInfo(this, this.entity);
    }, HOLD_MS);
  }

  private _cancelHold(): void {
    clearTimeout(this._holdTimer);
    this._holdTimer = undefined;
  }

  /** A press that travels is a drag (of the sheet, say) and ends the hold. */
  private _travelled(ev: PointerEvent): void {
    const from = this._pressedAt;
    if (
      from &&
      this._holdTimer !== undefined &&
      Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > HOLD_SLOP
    ) {
      this._cancelHold();
    }
  }

  /**
   * The pointer left before letting go, so no click follows the hold: forget
   * it, or the next press (a key press, say) would be swallowed in its place.
   */
  private _abandonHold(): void {
    this._cancelHold();
    this._held = false;
  }

  private async _tap(): Promise<void> {
    this._cancelHold();
    if (this._held) {
      this._held = false;
      return;
    }
    const { locked, status, entity, call, holdMs } = this._reading;
    if (locked) return;
    this._statusAtTap = status;
    haptic('light');
    await this._request.send(
      () =>
        this.hass.callService(call.domain, call.service, { entity_id: entity }),
      {
        holdMs,
        current: () => entity === this.entity,
        // played with the checkmark it confirms
        settled: (failed) => haptic(failed ? 'failure' : 'success'),
      },
    );
  }

  override render(): TemplateResult | typeof nothing {
    const reading = this._reading;
    if (!this.hass || !reading.entity) return nothing;
    const { label, sign, busy, locked, primary, announcement, captions } =
      reading;
    const { phase } = this._request;
    return html`
      <button
        type="button"
        class="action ${busy ? 'busy' : ''}"
        aria-busy=${busy}
        aria-disabled=${locked}
        ?data-primary=${primary}
        data-phase=${phase}
        @click=${this._tap}
        @pointerdown=${this._startHold}
        @pointermove=${this._travelled}
        @pointerup=${this._cancelHold}
        @pointerleave=${this._abandonHold}
        @pointercancel=${this._abandonHold}
        @contextmenu=${(ev: Event) => ev.preventDefault()}
      >
        <span class="action-size" aria-hidden="true">
          ${captions.map((caption) => html`<span>${caption}</span>`)}
        </span>
        <span class="action-content">
          <span class="action-symbol">
            ${busy ? html`<span class="spinner" aria-hidden="true"></span>` : nothing}
            ${renderSign(sign)}
          </span>
          <span class="action-label">${label}</span>
        </span>
      </button>
      <span
        role="status"
        class=${phase === 'error' ? 'request-error' : 'sr-only'}
        >${announcement}</span
      >
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-status-panel-item': LitterRobotStatusPanelItem;
  }
}
