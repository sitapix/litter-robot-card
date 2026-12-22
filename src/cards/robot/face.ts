import '@/cards/components/status-panel/status-panel';
import '@/cards/components/toilet-levels/levels';

import { choiceOf } from '@/config/choice';
import type { RobotView } from '@/config/view';
import type { DutyReport } from '@/types/types';
import { chipStyles } from '@cards/components/chip-styles';
import { renderSign } from '@cards/components/control-symbol';
import {
  type DrawnControls,
  RobotControls,
} from '@cards/components/controls/robot-controls';
import { cardTitleStyles } from '@cards/components/design-tokens';
import { HassElement } from '@cards/components/hass-element';
import type { LocalizedElement } from '@cards/components/localized-element';
import { StatusClock } from '@cards/components/status-clock';
import { ActionRequests } from '@cards/components/status-panel/action-requests';
import { styles } from '@cards/robot/styles';
import { faceActions } from '@common/action-reading';
import { visibleLevels } from '@common/duty-entities';
import { hopperFitted } from '@common/hopper-status';
import { localize } from '@common/localize';
import {
  type StatusChip,
  type StatusLine,
  statusLine,
} from '@common/status-line';
import type { RobotReading } from '@delegates/utils/card-snapshot';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import { stateDisplay } from '@hass/render/state-display';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { robotPicture } from './picture';

/**
 * A robot's face, drawn from its reading: the whole card for one robot, or
 * one row of a grouped card. It keeps the robot's controls, its status clock
 * and whether it last reported a LitterHopper fitted.
 */
export class RobotFace {
  private readonly _clock: StatusClock;
  private readonly _requests: ActionRequests;
  private readonly _controls: RobotControls;
  private _hass!: HomeAssistant;
  private _config!: Config;
  private _rows = false;
  private _hopperFitted = false;
  private _device: string | undefined;
  constructor(private readonly _host: LocalizedElement) {
    this._clock = new StatusClock(_host);
    this._requests = new ActionRequests(_host);
    this._controls = new RobotControls(_host, this._requests);
  }

  /**
   * Renders the status line shared by the full and compact layouts: each chip
   * `statusLine` decides on, in its order, with the robot's next step under
   * its own.
   * @param {StatusLine} line - What the card says about the robot
   * @param {boolean} compact - Keep long instructions off the compact face
   * @returns {TemplateResult} The rendered status line
   */
  private _renderStatus(line: StatusLine, compact: boolean): TemplateResult {
    return html`<div class="card-title-status">
      ${line.chips.map((chip) => this._renderChip(chip, compact))}
    </div>`;
  }

  /**
   * Renders one chip: its sign in its state's colour, its words in ink, and
   * a tap that opens its entity.
   * @param {StatusChip} chip - The chip
   * @param {boolean} compact - Show the advice in the tooltip only
   * @returns {TemplateResult} The chip, and any advice under it
   */
  private _renderChip(
    {
      kind,
      entity,
      attention,
      quiet,
      note,
      sign,
      words,
      countdown,
      detail,
      advice,
    }: StatusChip,
    compact: boolean,
  ): TemplateResult {
    return html`<button
        type="button"
        class=${classMap({
          chip: true,
          attention,
          quiet: !!quiet,
          note: !!note,
        })}
        data-chip=${kind}
        title=${compact && advice ? advice.text : moreInfoTooltip(this._hass, entity)}
        aria-description=${compact ? (advice?.text ?? nothing) : nothing}
        @click=${() => moreInfo(this._host, entity)}
      >
        <span class="chip-label">
          ${
            sign
              ? html`<span
                  class="chip-sign"
                  aria-hidden="true"
                  data-severity=${sign.severity ?? nothing}
                  >${renderSign(sign)}</span
                >`
              : nothing
          }
          <span>
            ${typeof words === 'string' ? words : stateDisplay(this._hass, words.state)}
            ${countdown ? html`<span class="chip-detail">${countdown}</span>` : nothing}
          </span>
        </span>
        ${detail ? this._renderCaption(detail) : nothing}
      </button>
      ${advice && !compact ? this._renderAdvice(advice) : nothing}`;
  }

  /** Keep the displayed time steady as it ticks. */
  private _renderCaption({
    before,
    after,
    samples,
    time,
  }: NonNullable<StatusChip['detail']>): TemplateResult {
    return html`<span class="chip-detail"
      >${before}<span class="chip-time">
        ${samples.map((sample) => html`<span aria-hidden="true">${sample}</span>`)}
        <hui-timestamp-display .ts=${time} format="relative"></hui-timestamp-display> </span
      >${after}</span
    >`;
  }

  /**
   * Renders the next step for a status that needs the owner, with the way
   * out to its support article.
   * @param {object} advice - What to do, and where to read more
   * @returns {TemplateResult} The advice
   */
  private _renderAdvice(
    advice: NonNullable<StatusChip['advice']>,
  ): TemplateResult {
    return html`<div class="status-advice">
      <p>${advice.text}</p>
      ${
        advice.helpUrl
          ? html`<a
              class="help"
              href=${advice.helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label=${localize('card.learn_more_label')}
              >${localize('card.learn_more')}</a
            >`
          : nothing
      }
    </div>`;
  }

  /**
   * Renders the advice a second time, as a band across the card under the
   * levels. Beside a large or medium picture the styles show this one and
   * hide the one under the status: there the advice would make the column
   * beside the picture taller than the picture, and leave a hole under it.
   * @param {StatusLine} line - What the card says about the robot
   * @returns {TemplateResult | typeof nothing} The band, or nothing when no status has advice
   */
  private _renderAdviceBand(line: StatusLine): TemplateResult | typeof nothing {
    const advised = line.chips.filter(({ advice }) => advice);
    // away from its status, each carries that status's sign, so it is read
    // as the next step for it and not as a caption to the buttons under it
    return advised.length
      ? html`<div class="advice-band">
          ${advised.map(
            ({ advice, sign }) =>
              html`<div class="advised">
                ${
                  sign
                    ? html`<span
                        class="chip-sign"
                        aria-hidden="true"
                        data-severity=${sign.severity ?? nothing}
                        >${renderSign(sign)}</span
                      >`
                    : nothing
                }
                ${this._renderAdvice(advice!)}
              </div>`,
          )}
        </div>`
      : nothing;
  }

  /**
   * Renders the robot's picture: its photo, as `robotPicture` decides it.
   * @param {DutyReport} duty - The resolved duty report
   * @returns {TemplateResult} The picture
   */
  private _renderPhoto(duty: DutyReport): TemplateResult {
    const { src } = robotPicture(duty, this._config, this._hopperFitted);
    return html`<img src=${src} alt="" loading="lazy" draggable="false" />`;
  }

  /**
   * Draws the robot, or says that it is missing.
   * @param {HomeAssistant} hass - The Home Assistant instance
   * @param {RobotReading} reading - What this robot draws from
   * @param {TemplateResult | typeof nothing} details - What a single card places under the face
   * @returns {TemplateResult} The face
   */
  draw(
    hass: HomeAssistant,
    reading: RobotReading,
    details: TemplateResult | typeof nothing = nothing,
  ): TemplateResult {
    const { config, duty, view, name: title } = reading;
    this._hass = hass;
    this._config = config;
    this._rows = view.rows;
    this._requests.observe(duty, hass.states);
    // a hopper reading that drops out keeps the picture, for the same robot
    const device = config.device_id;
    this._hopperFitted = hopperFitted(
      duty,
      hass.states,
      this._device === device && this._hopperFitted,
    );
    this._device = device;
    if (!duty)
      return view.rows
        ? html`<div class="missing"><p>${localize('card.row_missing', { name: title })}</p></div>`
        : html`<ha-card class="missing"><p>${localize('card.missing')}</p></ha-card>`;
    const line = statusLine(duty, this._hass, config);
    this._clock.next = line.refreshAt;
    const controls = view.controls
      ? this._controls.draw(this._hass, reading)
      : undefined;
    const actions = view.actions ? this._renderActions(duty) : nothing;
    const { count: gaugeCount, sensors } = visibleLevels(
      duty,
      this._hass.states,
    );
    const levels = gaugeCount
      ? this._renderLevels(sensors, line, view)
      : nothing;
    const heading = html`
      <div class="heading">
        <h2 class="card-title" id="robot-name">${title}</h2>
        ${controls?.trigger}
        ${line.chips.length ? this._renderStatus(line, view.compact) : nothing}
      </div>
    `;

    if (view.compact) {
      const picture = view.picture !== 'none';
      return this._renderCard(
        html`
          ${picture ? html`<div class="compact-image">${this._renderPhoto(duty)}</div>` : nothing}
          ${heading} ${levels} ${actions}
        `,
        controls,
        picture ? 'compact with-image' : 'compact',
      );
    }

    // Both sizes use the same side column. Only the large photo can trail.
    const side =
      view.picture === 'large'
        ? choiceOf(config, 'picture_side')
        : view.picture === 'medium'
          ? 'start'
          : undefined;
    const hero = classMap({
      hero: true,
      side: !!side,
      start: side === 'start',
      end: side === 'end',
      medium: view.picture === 'medium',
      large: view.picture === 'large',
      tanks: view.tanks,
    });

    return this._renderCard(
      html`
        <div class=${hero} data-gauges=${gaugeCount}>
          ${
            view.picture === 'none'
              ? nothing
              : html`<div class="robot-image-stack">
                  <div class="robot-photo-fit">
                    <div class="robot-photo">${this._renderPhoto(duty)}</div>
                  </div>
                </div>`
          }
          ${heading} ${levels}
          ${side ? this._renderAdviceBand(line) : nothing}
          ${actions}
        </div>
        ${details}
      `,
      controls,
    );
  }

  private _renderLevels(
    duty: Pick<DutyReport, 'litter_level' | 'litter_state' | 'waste_drawer'>,
    line: StatusLine,
    view: RobotView,
  ): TemplateResult {
    return html`<litter-robot-levels
      .hass=${this._hass}
      .duty=${duty}
      .wasteCueSaid=${line.wasteCueSaid}
      .stale=${line.stale}
      .tanks=${view.tanks}
      .layout=${view.levels}
    ></litter-robot-levels>`;
  }

  private _renderCard(
    face: TemplateResult,
    controls: DrawnControls | undefined,
    layout = '',
  ) {
    // in a popover or a sheet the controls stand over the dashboard, and the
    // card's own face stays as it is underneath
    const buttons = choiceOf(this._config, 'button_style');
    if (this._rows)
      return html`<div
        class=${layout}
        data-buttons=${buttons}
        role="group"
        aria-labelledby="robot-name"
      >
        <div class="card-face">${face}</div>
        ${controls?.panel}
      </div>`;
    const covered = !!controls?.covers;
    return html`<ha-card
      class=${layout}
      data-buttons=${buttons}
      ?data-controls-open=${covered}
    >
      <div class="card-face" ?inert=${covered}>${face}</div>
      ${controls?.panel}
    </ha-card>`;
  }

  /**
   * The actions available directly on the card.
   * @param {DutyReport} duty - The device's resolved entities
   * @returns {TemplateResult} The action buttons
   */
  private _renderActions(duty: DutyReport): TemplateResult | typeof nothing {
    if (!faceActions(duty).length) return nothing;
    return html`<litter-robot-status-panel
      .requests=${this._requests}
      .hass=${this._hass}
      .duty=${duty}
    ></litter-robot-status-panel>`;
  }
}

/** Each row owns its controls, last hopper reading and status clock. */
@customElement('litter-robot-row')
export class RobotRow extends HassElement {
  static override readonly styles = [cardTitleStyles, chipStyles, styles];
  @property({ attribute: false }) reading!: RobotReading;
  private readonly _face = new RobotFace(this);
  protected override get watched() {
    return this.reading.watched;
  }
  override render() {
    return this._face.draw(this.hass, this.reading);
  }
}
