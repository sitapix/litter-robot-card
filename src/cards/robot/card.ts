import '@/cards/components/pet-states/pet-states';
import '@/cards/components/stats/stats';
import '@/cards/components/status-panel/status-panel';
import '@/cards/components/toilet-levels/levels';
import '@/cards/components/visit-log/activity-panel';
import '@/cards/components/visit-log/visit-log';
import { choiceOf, switchOf } from '@/config/choice';
import { assertConfig } from '@/config/validate';
import { type RobotView, viewOf } from '@/config/view';
import type { DutyReport, PetReport } from '@/types/types';
import { CardReader } from '@cards/components/card-reader';
import { chipStyles } from '@cards/components/chip-styles';
import { controlSymbol, renderSign } from '@cards/components/control-symbol';
import {
  type DrawnControls,
  RobotControls,
} from '@cards/components/controls/robot-controls';
import { cardTitleStyles, designTokens } from '@cards/components/design-tokens';
import { LocalizedElement } from '@cards/components/localized-element';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { StatusClock } from '@cards/components/status-clock';
import { configElement } from '@cards/editors/config-element';
import { styles } from '@cards/robot/styles';
import { faceActions } from '@common/action-reading';
import { entityIn, visibleLevels } from '@common/duty-entities';
import { DEFAULT_GRID_OPTIONS } from '@common/grid-options';
import { hopperFitted } from '@common/hopper-status';
import { localize } from '@common/localize';
import {
  type StatusChip,
  type StatusLine,
  statusLine,
} from '@common/status-line';
import {
  type RobotSnapshot,
  robotSnapshot,
} from '@delegates/utils/card-snapshot';
import { suggestedRobot } from '@delegates/utils/entity-suggestion';
import { moreInfo } from '@hass/events/more-info';
import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';
import { stateDisplay } from '@hass/render/state-display';
import type { HomeAssistant } from '@hass/types';
import { type Config, PET_METRICS } from '@type/config';
import { type CSSResult, html, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { robotPicture } from './picture';

/** What a card that has not seen Home Assistant yet knows: nothing. */
const EMPTY: RobotSnapshot = {
  pets: [],
  plotted: { weight: [], visits: [] },
  stats: [],
  watched: [],
};

export class LitterRobotCard extends LocalizedElement {
  private readonly _clock = new StatusClock(this);

  /** The card's reading of Home Assistant, from its config. */
  private readonly _reader = new CardReader(this, robotSnapshot);

  /** The card's config */
  private get _config(): Config {
    return this._reader.config as Config;
  }

  /** Home Assistant, as the card last had it */
  private get _hass(): HomeAssistant {
    return this._reader.hass as HomeAssistant;
  }

  /**
   * What the card reads from the registries: the robot, the household's
   * pets, what the graphs plot and the stats. Worked out again only when
   * the registries or the config change.
   */
  private get _snapshot(): RobotSnapshot {
    return this._reader.snapshot ?? EMPTY;
  }

  /** The robot reports a LitterHopper fitted, as it last said */
  private _hopperFitted = false;

  /** The pets the details list: none of them without `show_pets`. */
  private get _listedPets(): PetReport[] {
    return switchOf(this._config, 'show_pets') ? this._snapshot.pets : [];
  }

  /**
   * Whether the viewer has opened or closed the details. `undefined` until
   * they do, so the `details` setting decides the starting state.
   */
  @state()
  private _detailsOpen: boolean | undefined;

  /** The device controls: the button in the title and the panel it opens. */
  private readonly _controls = new RobotControls(this);

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult[] {
    return [designTokens, cardTitleStyles, chipStyles, styles];
  }

  /**
   * Sets up the card configuration
   * @param {Config} config - The card configuration
   */
  setConfig(config: Config) {
    assertConfig(config);
    const changedRobot = config.device_id !== this._config?.device_id;
    if (
      changedRobot ||
      choiceOf(config, 'details') !== choiceOf(this._config, 'details') ||
      choiceOf(config, 'layout') !== choiceOf(this._config, 'layout')
    ) {
      this._detailsOpen = undefined;
    }
    if (changedRobot) this._hopperFitted = false;
    if (this._reader.setConfig(config)) this._followHopper();
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  set hass(hass: HomeAssistant) {
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    this._reader.setHass(hass);
    this._followHopper();
  }

  /** Keeps up with whether the robot reports a LitterHopper fitted. */
  private _followHopper(): void {
    this._hopperFitted = hopperFitted(
      this._snapshot.duty,
      this._reader.hass?.states,
      this._hopperFitted,
    );
  }

  // card configuration
  static getConfigElement() {
    return configElement('litter-robot-card-editor');
  }

  /**
   * The card's height on a masonry dashboard, in rows of about 50px. An
   * estimate, used only to balance columns.
   */
  getCardSize(): number {
    const view = viewOf(this._config);
    if (view.compact) return view.actions ? 3 : 2;
    const face = view.picture === 'none' ? 4 : 6;
    return choiceOf(this._config, 'details') === 'expanded' ? face + 4 : face;
  }

  /**
   * The card's place on a sections dashboard: a section's full width by
   * default, down to half of one. Its height follows the face and its
   * expandable details. The controls cover the face at the same height.
   */
  getGridOptions(): LovelaceGridOptions {
    return DEFAULT_GRID_OPTIONS;
  }

  /**
   * Returns a stub configuration for the card
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  static getStubConfig(
    hass: HomeAssistant,
    unused: string[] = [],
    used: string[] = [],
  ): Config {
    return { device_id: suggestedRobot(hass, unused, used) };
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
        @click=${() => moreInfo(this, entity)}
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
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    const duty = this._snapshot.duty;
    if (!duty) {
      // a card that draws nothing looks like a broken dashboard; say why
      return this._hass
        ? html`<ha-card class="missing">
            <p>${localize('card.missing')}</p>
          </ha-card>`
        : nothing;
    }

    const config = this._config;
    const view = viewOf(config);
    const title = config.title?.trim() || duty.name;
    const line = statusLine(duty, this._hass, config);
    this._clock.next = line.refreshAt;
    const controls = view.controls
      ? this._controls.draw(this._hass, duty, config, !view.actions)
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
        <h2 class="card-title">${title}</h2>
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
        ${this._renderDetails(duty)}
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
    const covered = !!controls?.covers;
    return html`<ha-card
      class=${layout}
      data-buttons=${choiceOf(this._config, 'button_style')}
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
      .hass=${this._hass}
      .duty=${duty}
    ></litter-robot-status-panel>`;
  }

  /**
   * Everything that is not needed at a glance — pets, graphs and stats —
   * sits behind one "Details" row. The body is only rendered while open: a
   * graph card created inside hidden content measures nothing and draws
   * wrong.
   * @param {DutyReport} duty - The device's resolved entities
   * @returns {TemplateResult} The details row and, when open, its content
   */
  private _renderDetails(duty: DutyReport): TemplateResult | typeof nothing {
    const pets = this._listedPets;
    const { plotted, trends } = this._snapshot;
    const stats = this._snapshot.stats.filter(({ entity }) =>
      entityIn(this._hass.states, entity),
    );
    // Each metric keeps its place, so hiding weight cannot move its open
    // state or its mounted graph to visits.
    const graphs = PET_METRICS.map((metric) =>
      renderPetHistory(
        this._hass,
        metric,
        this._config[metric],
        plotted[metric],
      ),
    );
    const hasGraphs = graphs.some((graph) => graph !== nothing);
    const status = entityIn(this._hass.states, duty.status)
      ? duty.status
      : undefined;
    const activity =
      switchOf(this._config, 'show_activity') &&
      (!!status || pets.some((pet) => pet.visits));
    const details = !!(pets.length || hasGraphs || stats.length);
    if (!details && !activity) return nothing;
    const heading = localize(
      activity
        ? details
          ? 'card.activity'
          : 'card.activity_only'
        : 'card.details',
    );
    const sheet = choiceOf(this._config, 'details') === 'sheet';

    const open =
      this._detailsOpen ?? choiceOf(this._config, 'details') === 'expanded';
    const section = (title: string, body: TemplateResult) =>
      html`<section class="pets">
        <h4 class="section-title">${title}</h4>
        ${body}
      </section>`;

    const body = open
      ? html`<div class="details-body">
          ${
            pets.length
              ? section(
                  localize('card.pets'),
                  html`<litter-robot-pet-states
                    .hass=${this._hass}
                    .pets=${pets}
                    .trends=${trends}
                    .showLast=${!activity}
                  ></litter-robot-pet-states>`,
                )
              : nothing
          }
          ${
            activity
              ? html`<section class="activity">
                  <litter-robot-visit-log
                    .hass=${this._hass}
                    .pets=${pets}
                    .statusEntity=${status}
                  ></litter-robot-visit-log>
                </section>`
              : nothing
          }
          ${hasGraphs ? html`<div class="graphs">${graphs}</div>` : nothing}
          ${
            stats.length
              ? html`<section>
                  <h4 class="section-title">${localize('card.stats')}</h4>
                  <litter-robot-stats
                    .hass=${this._hass}
                    .slots=${stats}
                  ></litter-robot-stats>
                </section>`
              : nothing
          }
        </div>`
      : nothing;

    return html`
      <section class="details" aria-labelledby="details-label">
        <h3 class="details-heading">
          <button
            type="button"
            class="details-toggle"
            aria-expanded=${open}
            aria-haspopup=${sheet ? 'dialog' : nothing}
            aria-controls=${sheet && !open ? nothing : 'activity-details'}
            @click=${() => {
              this._detailsOpen = !open;
            }}
          >
            <span class="details-row">
              <span id="details-label">${heading}</span>
              ${controlSymbol('chevron', 14)}
            </span>
          </button>
        </h3>
        ${
          sheet
            ? open
              ? html`<litter-robot-controls-sheet
                  id="activity-details"
                  mode="sheet"
                  .label=${heading}
                  @close-controls=${this._closeDetails}
                  @hass-more-info=${this._leaveDetails}
                  ><litter-robot-activity-panel .heading=${heading}
                    >${body}</litter-robot-activity-panel
                  ></litter-robot-controls-sheet
                >`
              : nothing
            : html`<div id="activity-details" ?hidden=${!open}>${body}</div>`
        }
      </section>
    `;
  }

  // If the last section disappears, restoring its sensor or enabling it
  // again must not open a modal over the dashboard without a tap.
  protected override updated(): void {
    if (
      this._detailsOpen &&
      !this.renderRoot.querySelector('.details-toggle')
    ) {
      this._detailsOpen = undefined;
    }
  }

  // Home Assistant presents more-info outside our modal dialog.
  private _leaveDetails(): void {
    this._detailsOpen = false;
  }

  private _closeDetails(event: Event): void {
    event.stopPropagation();
    this._detailsOpen = false;
    this.renderRoot
      .querySelector<HTMLButtonElement>('.details-toggle')
      ?.focus({ preventScroll: true });
  }
}
