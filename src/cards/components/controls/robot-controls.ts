import { controlsLabel } from '@/cards/components/controls/controls-entity';
import '@/cards/components/controls/controls-sheet';
import { choiceOf } from '@/config/choice';
import type { ActionRequests } from '@cards/components/status-panel/action-requests';
import { deviceControls } from '@common/device-controls';
import type { RobotReading } from '@delegates/utils/card-snapshot';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import {
  html,
  nothing,
  type ReactiveController,
  type ReactiveControllerHost,
  type TemplateResult,
} from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { createRef, ref } from 'lit/directives/ref.js';

type ControlsEntity = HTMLElementTagNameMap['litter-robot-controls-entity'];

/** What the controls read from a card's config. */
type ControlsConfig = Pick<Config, 'device_id' | 'controls_style'>;

/** The controls, for the card to place. */
export interface DrawnControls {
  /** The button in the card's title that opens the panel */
  trigger: TemplateResult;

  /** The panel while open, as the card's last child: in the card, or in a layer over the dashboard */
  panel: TemplateResult | typeof nothing;

  /** Whether the panel stands over the card's face, which is then out of reach */
  covers: boolean;
}

/**
 * A robot's device controls, for the card that shows them: the button in
 * its title, and the panel that button opens, either over the card or over
 * the dashboard as a popover or a sheet, as `controls_style` says.
 *
 * It keeps whether they are open and what opened them, and hands focus back
 * to the button when they close. The card asks for them once a render,
 * places the two, and learns only whether the panel covers its face.
 * Controls a card did not ask for, because it hid them or lost its robot,
 * close: they do not come back open.
 */
export class RobotControls implements ReactiveController {
  private _open = false;
  private _drawn = false;
  private _device: string | undefined;
  private readonly _trigger = createRef<ControlsEntity>();

  constructor(
    private readonly _host: ReactiveControllerHost,
    private readonly _requests: ActionRequests,
  ) {
    _host.addController(this);
  }

  hostUpdate(): void {
    this._drawn = false;
  }

  hostUpdated(): void {
    if (!this._drawn) this._open = false;
  }

  /**
   * The controls as the card draws them now. A card that does not ask in an
   * update has closed them.
   * @param {HomeAssistant} hass - The Home Assistant instance
   * @param {RobotReading} reading - The robot whose controls these are. The
   * panel lists the action buttons while the face hides them, and names the
   * robot in its heading on a grouped card.
   * @returns {DrawnControls | undefined} The button and panel, or nothing when the robot has no controls
   */
  draw(hass: HomeAssistant, reading: RobotReading): DrawnControls | undefined {
    const { duty, config, view, name } = reading;
    const controls = duty && deviceControls(duty, hass.states, !view.actions);
    if (!controls) return undefined;

    this._drawn = true;
    const open = this._for(config);
    const style = choiceOf(config, 'controls_style');
    const label = controlsLabel(name);
    const trigger = html`${keyed(
      config.device_id,
      html`<litter-robot-controls-entity
        ${ref(this._trigger)}
        .label=${label}
        .expanded=${open}
        @open-controls=${this._opened}
      ></litter-robot-controls-entity>`,
    )}`;
    if (!open) return { trigger, panel: nothing, covers: false };

    const inCard = style === 'card';
    const panel = keyed(
      config.device_id,
      html`<litter-robot-controls-entity
        panel
        .heading=${view.rows ? label : undefined}
        .label=${label}
        .hass=${hass}
        .duty=${duty}
        .requests=${this._requests}
        .controls=${controls}
        @close-controls=${inCard ? this._closed : undefined}
      ></litter-robot-controls-entity>`,
    );
    return {
      trigger,
      covers: inCard,
      // a sheet asked to close goes on its way first, then says it has gone
      panel: inCard
        ? html`${panel}`
        : html`${keyed(
            style,
            html`<litter-robot-controls-sheet
              .label=${label}
              .anchor=${this._trigger.value}
              .mode=${style}
              @close-controls=${this._closed}
              >${panel}</litter-robot-controls-sheet
            >`,
          )}`,
    };
  }

  /** Whether the controls are open for the robot the card now shows. */
  private _for(config: ControlsConfig): boolean {
    if (config.device_id !== this._device) {
      this._device = config.device_id;
      this._open = false;
    }
    return this._open;
  }

  private readonly _opened = (event: Event): void => {
    // the card's own: nothing outside it listens
    event.stopPropagation();
    this._open = true;
    this._host.requestUpdate();
  };

  private readonly _closed = async (event: Event): Promise<void> => {
    event.stopPropagation();
    this._open = false;
    this._host.requestUpdate();
    await this._host.updateComplete;
    this._trigger.value?.focusTrigger();
  };
}
