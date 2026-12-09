import { controlSymbol } from '@cards/components/control-symbol';
import {
  SENT_HOLD_MS,
  SentRequest,
  TYPING_SETTLES_MS,
} from '@cards/components/sent-request';
import { entitiesChanged, soleHassChange } from '@common/hass-changed';
import { localize } from '@common/localize';
import { capitalizeFirstLetter } from '@hass/common/string/capitalize-first-letter';
import { isUnavailableState } from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import type { HomeAssistant } from '@hass/types';
import type { HassEntity } from '@hass/ws/types';
import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { groupStyles } from './group-styles';
import { nightLightStyles } from './night-light-styles';

/** How bright a lit light is, in whole percent; nothing while it is off or does not say. */
const brightnessPercent = (light: HassEntity): number | undefined => {
  const brightness = light.attributes.brightness;
  return light.state === 'on' &&
    typeof brightness === 'number' &&
    brightness >= 0 &&
    brightness <= 255
    ? Math.round((brightness * 100) / 255)
    : undefined;
};

/** The light's colour as `#rrggbb`, when it reports one a colour well can show. */
const hexColor = (light: HassEntity): string | undefined => {
  const rgb = light.attributes.rgb_color;
  return Array.isArray(rgb) &&
    rgb.length === 3 &&
    rgb.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
    ? '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('')
    : undefined;
};

/** A colour well's `#rrggbb` as the three numbers the light takes. */
const rgbOf = (hex: string): number[] =>
  [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));

@customElement('litter-robot-night-light')
export class LitterRobotNightLight extends LitElement {
  static override readonly styles = [groupStyles, nightLightStyles];

  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) entity = '';
  @property({ attribute: false }) modeEntity?: string | null;
  @property({ attribute: false }) presetEntity?: string | null;
  @state() private _modePending = false;
  @state() private _brightness?: number;
  @state() private _color?: string;
  /** Changes made since the last send. */
  private _queued?: Record<string, unknown>;
  private readonly _request = new SentRequest(this);

  private get _sending(): boolean {
    return this._request.phase === 'sending';
  }

  /**
   * A slider reports every step of an arrow key held down. Each would be its
   * own command to the robot, so the change waits until the stepping rests.
   */
  private _change(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    if (this._modePending || this.hass.states[this.entity]?.state !== 'on')
      return;
    if (input.type === 'range') {
      this._brightness = input.valueAsNumber;
      this._queued = { ...this._queued, brightness_pct: input.valueAsNumber };
    } else {
      this._color = input.value;
      this._queued = { ...this._queued, rgb_color: rgbOf(input.value) };
    }
    this._request.defer(this._sendQueued, TYPING_SETTLES_MS / 2);
  }

  private _sendQueued = async (): Promise<void> => {
    const setting = this._queued;
    const entity = this.entity;
    if (!setting) return;
    this._queued = undefined;
    const forget = () => {
      // a newer change is waiting: what is shown is that one, so keep it
      if (this._queued) return;
      this._brightness = undefined;
      this._color = undefined;
    };
    await this._request.send(
      () =>
        this.hass.callService('light', 'turn_on', {
          entity_id: entity,
          ...setting,
        }),
      {
        // The slider stays where it was let go until the light reports back,
        // rather than jumping to the old level and then to the new one.
        holdMs: SENT_HOLD_MS,
        current: () => entity === this.entity,
        settled: (failed) => {
          if (failed) forget();
        },
        released: forget,
      },
    );
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._queued = undefined;
    this._color = undefined;
    this._brightness = undefined;
  }

  /** Draws again only when one of its own three entities changed. */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const previous = soleHassChange(changed);
    if (!previous || !this.hass) return true;
    return entitiesChanged(previous, this.hass, [
      this.entity,
      this.modeEntity,
      this.presetEntity,
    ]);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    const previous = changed.get('hass');
    if (
      previous &&
      previous.states?.[this.entity] !== this.hass?.states?.[this.entity]
    ) {
      this._request.release();
    }
  }

  override render() {
    const light = this.hass?.states?.[this.entity];
    if (!light) return nothing;
    const mode = this.modeEntity
      ? this.hass.states[this.modeEntity]
      : undefined;
    const reportedMode = mode && !isUnavailableState(mode.state) ? mode : light;
    const modeText =
      this.hass.formatEntityState?.(reportedMode) ??
      capitalizeFirstLetter(reportedMode.state);
    const percent = brightnessPercent(light);
    const color = hexColor(light);
    // not disabled while sending: that would drop keyboard focus mid-change
    const disabled = this._modePending || light.state !== 'on';
    return html`<details>
      <summary>
        <span>${localize('controls.night_light')}</span>
        <span class="summary-value">${modeText}</span>
        ${controlSymbol('chevron', 14)}
      </summary>
      <div class="group-body">
        <litter-robot-controls-entity-row
          .hass=${this.hass}
          .entity=${mode ? this.modeEntity : this.entity}
          .label=${localize(mode ? 'light.mode' : 'light.power')}
          .disabled=${this._sending}
          @setting-pending=${(event: CustomEvent<boolean>) => {
            this._modePending = event.detail;
          }}
        ></litter-robot-controls-entity-row>
        ${
          percent === undefined
            ? this.presetEntity && this.hass.states[this.presetEntity]
              ? html`<litter-robot-controls-entity-row
                  .hass=${this.hass}
                  .entity=${this.presetEntity}
                  .label=${localize('light.preset')}
                ></litter-robot-controls-entity-row>`
              : nothing
            : html`<label class="setting"
                ><span>${localize('light.brightness')}</span
                ><span class="level"
                  ><input
                    type="range"
                    min="1"
                    max="100"
                    style=${`--share:${((this._brightness ?? percent) - 1) / 99}`}
                    aria-valuetext=${`${this._brightness ?? percent}%`}
                    .value=${live(String(this._brightness ?? percent))}
                    ?disabled=${disabled}
                    @input=${(event: Event) => {
                      this._brightness = (
                        event.currentTarget as HTMLInputElement
                      ).valueAsNumber;
                    }}
                    @change=${this._change}
                  /><output>${this._brightness ?? percent}%</output></span
                ></label
              >`
        }
        ${
          color && light.state === 'on'
            ? html`<label class="setting"
                ><span>${localize('light.color')}</span
                ><input
                  type="color"
                  .value=${live(this._color ?? color)}
                  ?disabled=${disabled}
                  @change=${this._change}
              /></label>`
            : html`<button
                type="button"
                class="setting"
                @click=${() => moreInfo(this, this.entity)}
              >
                ${localize('light.more')}
              </button>`
        }
        ${this._request.phase === 'error' ? html`<div role="status" class="error">${localize('light.save_failed')}</div>` : nothing}
      </div>
    </details>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-night-light': LitterRobotNightLight;
  }
}
