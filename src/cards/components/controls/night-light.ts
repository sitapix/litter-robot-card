import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import {
  PendingSetting,
  SettingLine,
  TYPING_SETTLES_MS,
} from '@cards/components/pending-setting';
import { localize } from '@common/localize';
import { capitalizeFirstLetter } from '@hass/common/string/capitalize-first-letter';
import { isUnavailableState } from '@hass/data/entity/entity';
import { moreInfo } from '@hass/events/more-info';
import type { HassEntity } from '@hass/ws/types';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { groupStyles } from './group-styles';
import { nightLightStyles } from './night-light-styles';

/** How bright a lit light is, in whole percent; nothing while it is off or does not say. */
const brightnessPercent = (light: HassEntity): number | undefined => {
  const brightness = light.attributes['brightness'];
  return light.state === 'on' &&
    typeof brightness === 'number' &&
    brightness >= 0 &&
    brightness <= 255
    ? Math.round((brightness * 100) / 255)
    : undefined;
};

/** The light's colour as `#rrggbb`, when it reports one a colour well can show. */
const hexColor = (light: HassEntity): string | undefined => {
  const rgb = light.attributes['rgb_color'];
  return Array.isArray(rgb) &&
    rgb.length === 3 &&
    rgb.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
    ? `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`
    : undefined;
};

/** A colour well's `#rrggbb` as the three numbers the light takes. */
const rgbOf = (hex: string): number[] =>
  [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));

/** What the panel sets on the light: its brightness in percent, its colour as `#rrggbb`. */
interface LightLook {
  brightness?: number;
  color?: string;
}

@customElement('litter-robot-night-light')
export class LitterRobotNightLight extends HassElement {
  static override readonly styles = [groupStyles, nightLightStyles];

  @property({ attribute: false }) entity = '';
  @property({ attribute: false }) modeEntity?: string | null;
  @property({ attribute: false }) presetEntity?: string | null;
  /** Where the brightness slider is being dragged, before it is let go. */
  @state() private _dragging: number | undefined;
  /** The light takes one command at a time, whether to its mode or its look. */
  private readonly _line = new SettingLine();
  private readonly _look = new PendingSetting<LightLook>(this, {
    entity: () => this.entity,
    reported: (light) => {
      const brightness = brightnessPercent(light);
      const color = hexColor(light);
      return {
        ...(brightness !== undefined && { brightness }),
        ...(color && { color }),
      };
    },
    // the slider and the colour well each set their own part of the look
    merge: (earlier, later) => ({ ...earlier, ...later }),
    send: ({ brightness, color }, entity) =>
      this.hass.callService('light', 'turn_on', {
        entity_id: entity,
        ...(brightness === undefined ? {} : { brightness_pct: brightness }),
        ...(color === undefined ? {} : { rgb_color: rgbOf(color) }),
      }),
    // A slider reports every step of an arrow key held down. Each would be
    // its own command to the robot, so the change waits until the stepping
    // rests.
    settleMs: TYPING_SETTLES_MS / 2,
    line: () => this._line,
  });

  private _change(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    this._dragging = undefined;
    if (this.stateOf(this.entity)?.state !== 'on') return;
    this._look.set(
      input.type === 'range'
        ? { brightness: input.valueAsNumber }
        : { color: input.value },
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._dragging = undefined;
  }

  /** Draws again only when one of its own three entities changed. */
  protected override get watched() {
    return [this.entity, this.modeEntity, this.presetEntity];
  }

  /** The brightness slider, at a level in percent. */
  private _renderBrightness(level: number, disabled: boolean): TemplateResult {
    return html`<label class="setting"
      ><span>${localize('light.brightness')}</span
      ><span class="level"
        ><input
          type="range"
          min="1"
          max="100"
          style=${`--share:${(level - 1) / 99}`}
          aria-valuetext=${`${level}%`}
          .value=${live(String(level))}
          ?disabled=${disabled}
          @input=${(event: Event) => {
            this._dragging = (
              event.currentTarget as HTMLInputElement
            ).valueAsNumber;
          }}
          @change=${this._change}
        /><output>${level}%</output></span
      ></label
    >`;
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
    const look = this._look.shown(light);
    // stays enabled while sending, so keyboard focus survives the change
    const disabled = this._look.blocked || light.state !== 'on';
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
          .line=${this._line}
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
            : this._renderBrightness(
                this._dragging ?? look.brightness ?? percent,
                disabled,
              )
        }
        ${
          color && light.state === 'on'
            ? html`<label class="setting"
                ><span>${localize('light.color')}</span
                ><input
                  type="color"
                  .value=${live(look.color ?? color)}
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
        ${this._look.failed ? html`<div role="status" class="error">${localize('light.save_failed')}</div>` : nothing}
      </div>
    </details>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-night-light': LitterRobotNightLight;
  }
}
