import {
  controlSymbol,
  type ControlSymbol,
} from '@cards/components/control-symbol';
import { SentRequest } from '@cards/components/sent-request';
import { haptic } from '@common/haptic';
import {
  canLitterRobotCycle,
  isLitterRobotDrawerStatus,
  isLitterRobotReachable,
  isLitterRobotWaitingToCycle,
  litterRobotCycleLabel,
  litterRobotCycleLabels,
  litterRobotEffectiveStatus,
  litterRobotStatusPresentation,
} from '@common/litterrobot-status';
import { localize, type TranslationKey } from '@common/localize';
import { UNAVAILABLE } from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { statusPanelItemStyles as styles } from './styles';

type StatusPanelItemType =
  'vacuum' | 'reset' | 'reset_waste_drawer' | 'change_filter';

interface Action {
  icon: ControlSymbol;
  label: TranslationKey;
  sent: TranslationKey;
  retry: TranslationKey;
  domain: string;
  service: string;
}

const PRESS = { domain: 'button', service: 'press' };
const ACTIONS: Record<StatusPanelItemType, Action> = {
  vacuum: {
    icon: 'play',
    label: 'action.cycle',
    sent: 'action.cycle.sent',
    retry: 'action.cycle.retry',
    domain: 'vacuum',
    service: 'start',
  },
  reset: {
    icon: 'reset',
    label: 'action.reset',
    sent: 'action.reset.sent',
    retry: 'action.reset.retry',
    ...PRESS,
  },
  change_filter: {
    icon: 'check',
    label: 'action.filter',
    sent: 'action.filter.sent',
    retry: 'action.filter.retry',
    ...PRESS,
  },
  reset_waste_drawer: {
    icon: 'drawer',
    label: 'action.drawer',
    sent: 'action.drawer.sent',
    retry: 'action.drawer.retry',
    ...PRESS,
  },
};

/** How long a press must last to count as a hold. */
export const HOLD_MS = 500;

/** How far a press may wander, in px, and still be a hold. */
const HOLD_SLOP = 10;
/** How long a button says its request went, in ms. */
const SENT_MS = 1500;
/** The longest a robot is given to report a cycle it was asked for, in ms. */
const CYCLE_REPORT_MS = 25_000;

/**
 * One action button: tap runs the action, hold opens the entity's more-info
 * dialog. Long presses do not fire `contextmenu` in every webview, so the
 * hold is timed from the pointer events.
 */
@customElement('litter-robot-status-panel-item')
export class LitterRobotStatusPanelItem extends SubscribeEntityStateMixin(
  HassConfigMixin(LitElement),
) {
  static override readonly styles = styles;

  @property({ attribute: false })
  override entity: string = '';

  @property({ type: String, reflect: true, attribute: 'item-type' })
  itemType: StatusPanelItemType = 'reset';

  /**
   * The device-reported state is independent of an action request.
   */
  @property({ attribute: false })
  statusEntity: string | null = null;

  /** The robot's `online` sensor: off the cloud, its status is not to be trusted. */
  @property({ attribute: false })
  onlineEntity: string | null = null;

  private readonly _request = new SentRequest(this);
  private _holdTimer?: ReturnType<typeof setTimeout>;
  private _held = false;
  private _pressedAt?: { x: number; y: number };

  override connectedCallback(): void {
    this.entities = [this.statusEntity, this.onlineEntity].filter(
      (id): id is string => !!id,
    );
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelHold();
  }

  private _statusAtTap?: string;

  /**
   * What the button said about a request stops being true once the robot
   * reports something new: a "Requested" has been answered, and a "couldn't
   * send" may have gone through after all.
   */
  protected override willUpdate(): void {
    const { phase } = this._request;
    if (
      (phase === 'sent' || phase === 'error') &&
      this._robotStatus !== this._statusAtTap
    ) {
      this._request.reset();
    }
  }

  private _stateOf(id: string | null): string | undefined {
    return id
      ? (this.states[id]?.state ?? this.hass.states?.[id]?.state)
      : undefined;
  }

  private get _robotStatus(): string | undefined {
    return litterRobotEffectiveStatus(
      this._stateOf(this.statusEntity),
      this._stateOf(this.onlineEntity),
    );
  }

  private get _cycleLabel(): string | undefined {
    return this.itemType === 'vacuum'
      ? litterRobotCycleLabel(this._robotStatus)
      : undefined;
  }

  private get _unavailable(): boolean {
    const status = this._robotStatus;
    return (
      (this.state?.state ?? this.hass.states?.[this.entity]?.state) ===
        UNAVAILABLE ||
      !isLitterRobotReachable(status) ||
      (this.itemType === 'vacuum' && !canLitterRobotCycle(status))
    );
  }

  private get _locked(): boolean {
    return this._request.pending || !!this._cycleLabel || this._unavailable;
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

  /** A press that travels is a drag (of the sheet, say), not a hold. */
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
    if (this._locked) return;
    this._statusAtTap = this._robotStatus;
    const { domain, service } = ACTIONS[this.itemType];
    const entity = this.entity;
    haptic('light');
    await this._request.send(
      () => this.hass.callService(domain, service, { entity_id: entity }),
      {
        // A cycle takes the robot a while to report. Until it does, the
        // button stays on "Requested": going back to "Start cycle" at once
        // reads as if nothing happened, and invites a second request.
        holdMs: this.itemType === 'vacuum' ? CYCLE_REPORT_MS : SENT_MS,
        current: () => entity === this.entity,
        // played with the checkmark it confirms, not after it
        settled: (failed) => haptic(failed ? 'failure' : 'success'),
      },
    );
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.entity) return nothing;
    const { icon, ...keys } = ACTIONS[this.itemType];
    const action = {
      icon,
      label: localize(keys.label),
      sent: localize(keys.sent),
      retry: localize(keys.retry),
    };
    const sending = localize('action.sending');
    const captions = [action.label, sending, action.sent, action.retry];
    if (this.itemType === 'vacuum') captions.push(...litterRobotCycleLabels());
    const primaryAction = isLitterRobotDrawerStatus(this._robotStatus)
      ? 'reset_waste_drawer'
      : 'vacuum';
    const locked = this._locked;
    const { phase } = this._request;
    const sent = phase === 'sent';
    const failed = phase === 'error';
    const cycleLabel = this._cycleLabel;
    // waiting to clean is a countdown, not work under way
    const waiting =
      this.itemType === 'vacuum' &&
      isLitterRobotWaitingToCycle(this._robotStatus);
    const busy = phase === 'sending' || (!!cycleLabel && !waiting);
    const label =
      cycleLabel ||
      {
        idle: action.label,
        sending,
        sent: action.sent,
        error: action.retry,
      }[phase];
    const announcement = {
      idle: '',
      sending: `${action.label}. ${sending}`,
      sent: action.sent,
      error: localize('action.failed'),
    }[phase];
    return html`
      <button
        type="button"
        class="action ${busy ? 'busy' : ''}"
        aria-busy=${busy}
        aria-disabled=${locked}
        ?data-primary=${!locked && this.itemType === primaryAction}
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
            ${
              waiting
                ? html`<ha-icon
                    icon=${litterRobotStatusPresentation(this._robotStatus).icon}
                    aria-hidden="true"
                  ></ha-icon>`
                : controlSymbol(sent && !cycleLabel ? 'check' : action.icon)
            }
          </span>
          <span class="action-label">${label}</span>
        </span>
      </button>
      <span role="status" class=${failed ? 'request-error' : 'sr-only'}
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
