import '@/cards/components/cleaning/cleaning';
import '@/cards/components/controls/controls-entity';
import '@/cards/components/controls/controls-sheet';
import '@/cards/components/hopper/hopper';
import '@/cards/components/pet-states/pet-states';
import '@/cards/components/stats/stats';
import '@/cards/components/status-panel/status-panel';
import '@/cards/components/status/status';
import '@/cards/components/toilet-levels/levels';
import '@/cards/components/visit-log/visit-log';
import { choiceOf, switchOf } from '@/config/choice';
import { assertConfig } from '@/config/validate';
import { viewOf } from '@/config/view';
import type { DutyReport, PetReport } from '@/types/types';
import { chipStyles } from '@cards/components/chip-styles';
import { controlSymbol } from '@cards/components/control-symbol';
import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { styles } from '@cards/robot/styles';
import { dutyEntityIds } from '@common/duty-entities';
import { viewerLanguage } from '@common/frontend-hass';
import { DEFAULT_GRID_OPTIONS } from '@common/grid-options';
import { entitiesChanged } from '@common/hass-changed';
import { reportedHopperInstallation } from '@common/hopper-status';
import { isLitterRobotCleaning } from '@common/litterrobot-status';
import { localize, setLanguage } from '@common/localize';
import { LITTERROBOT_PLATFORM, makeupChanged } from '@common/pet-entities';
import { robotHeadline, type RobotHeadline } from '@common/robot-headline';
import { accessoryFamily, artworkChoice } from '@common/robot-model';
import { resolveStatSlots, type StatSlot } from '@common/stat-slots';
import {
  graphEntities,
  graphPresentation,
} from '@delegates/utils/graph-config';
import { herdKitties } from '@delegates/utils/herd-kitties';
import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import { moreInfo } from '@hass/events/more-info';
import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';
import { stateDisplay } from '@hass/render/state-display';
import type { HomeAssistant } from '@hass/types';
import { PET_METRICS, type Config, type PetMetric } from '@type/config';
import equal from 'fast-deep-equal';
import {
  html,
  LitElement,
  nothing,
  type CSSResult,
  type TemplateResult,
} from 'lit';
import { state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { resolveGlobeMotion, resolveRamp, resolveRobotImage } from './artwork';
import './globe-motion';

export class LitterRobotCard extends LitElement {
  /**
   * Card configuration object
   */
  private _config!: Config;

  /**
   * Duty report object
   */
  @state()
  private _duty: DutyReport | undefined;

  private _reportedHopper = false;

  /**
   * The household's pets, listed in the details
   */
  @state()
  private _pets: PetReport[] = [];

  /** The pets the details list: none of them without `show_pets`. */
  private get _listedPets(): PetReport[] {
    return switchOf(this._config, 'show_pets') ? this._pets : [];
  }

  /** The sensors each graph plots: configured, else the pets'. */
  private _plotted: Record<PetMetric, string[]> = { weight: [], visits: [] };

  /**
   * Whether the viewer has opened or closed the details. `undefined` until
   * they do, so the `details` setting decides the starting state.
   */
  @state()
  private _detailsOpen?: boolean;

  @state() private _controlsOpen = false;
  private _controlsAnchor?: HTMLElement;

  /**
   * Every entity the card or one of its parts draws from. The card hands its
   * parts its `hass` when it draws, so it draws again for any of them; each
   * part then draws again only for its own.
   */
  private _watched: (string | null | undefined)[] = [];

  /**
   * The stats in the details. Kept while they are the same, so the stats
   * draw again only for their own entities.
   */
  private _stats: StatSlot[] = [];

  /**
   * Home Assistant instance
   */
  private _hass!: HomeAssistant;

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult[] {
    return [iosTokens, cardTitleStyles, chipStyles, styles];
  }

  /**
   * Sets up the card configuration
   * @param {Config} config - The card configuration
   */
  setConfig(config: Config) {
    assertConfig(config);
    if (!equal(config, this._config)) {
      const changedDevice = this._config?.device_id !== config.device_id;
      this._config = config;
      if (changedDevice) {
        this._detailsOpen = undefined;
        this._reportedHopper = false;
      }
      if (changedDevice || !viewOf(config).actions) this._controlsOpen = false;
      if (this._hass) this.hass = this._hass;
      this.requestUpdate();
    }
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  set hass(hass: HomeAssistant) {
    const previous = this._hass;
    this._hass = hass;
    // the words change with the viewer's language, whatever else did not
    if (setLanguage(viewerLanguage(hass))) this.requestUpdate();
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    if (makeupChanged(previous, hass)) this._resolve(hass);
    const connected = this._duty?.hopper_connected;
    const status = this._duty?.hopper_status;
    this._reportedHopper =
      connected || status
        ? (reportedHopperInstallation(
            status ? hass.states[status]?.state : undefined,
            connected ? (hass.states[connected]?.state ?? null) : undefined,
          ) ?? this._reportedHopper)
        : false;
    if (previous && entitiesChanged(previous, hass, this._watched))
      this.requestUpdate();
  }

  /**
   * Works out the robot and the household's pets. Both come from the
   * registries, so this runs when those change, not on every state change.
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  private _resolve(hass: HomeAssistant): void {
    const scoopedDuty = scoopDroppings(hass, this._config);
    if (!scoopedDuty) this._controlsOpen = false;
    if (!equal(scoopedDuty, this._duty)) this._duty = scoopedDuty;

    // the mini layout shows no pets; without `show_pets` only a graph still
    // needs them, for its sensors and avatars
    const config = this._config;
    const wantsPets =
      !!scoopedDuty &&
      !viewOf(config).mini &&
      (switchOf(config, 'show_pets') ||
        PET_METRICS.some(
          (metric) => graphPresentation(config[metric]) !== 'off',
        ));
    const herded = wantsPets ? herdKitties(hass) : [];
    if (!equal(herded, this._pets)) this._pets = herded;
    for (const metric of PET_METRICS) {
      const plotted = graphEntities(config[metric], herded, metric);
      if (!equal(plotted, this._plotted[metric]))
        this._plotted = { ...this._plotted, [metric]: plotted };
    }

    const stats = this._duty ? resolveStatSlots(config, this._duty) : [];
    if (!equal(stats, this._stats)) this._stats = stats;

    this._watched = [
      ...(this._duty ? dutyEntityIds(this._duty) : []),
      // the pets' sensors, and their photos, whose links are replaced every
      // few minutes
      ...this._pets.flatMap((pet) => [pet.weight, pet.visits, pet.image]),
      ...PET_METRICS.flatMap((metric) => this._plotted[metric]),
      config.cleaning_entity,
    ];
  }

  // card configuration
  static getConfigElement() {
    return document.createElement('litter-robot-card-editor');
  }

  /**
   * The card's height on a masonry dashboard, in rows of about 50px. An
   * estimate, used only to balance columns.
   */
  getCardSize(): number {
    const view = viewOf(this._config);
    if (view.mini) return view.actions ? 3 : 2;
    const face = view.picture === 'none' ? 4 : 6;
    return choiceOf(this._config, 'details') === 'expanded' ? face + 4 : face;
  }

  /**
   * The card's place on a sections dashboard: a section's full width by
   * default, down to half of one. Its height is its own, as the details and
   * the controls open in place.
   */
  getGridOptions(): LovelaceGridOptions {
    return DEFAULT_GRID_OPTIONS;
  }

  /**
   * Returns a stub configuration for the card
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  static getStubConfig(hass: HomeAssistant): Config {
    const bot = Object.values(hass.devices).find(
      (d) =>
        d.identifiers?.some(
          ([domain]: [string, string]) => domain === LITTERROBOT_PLATFORM,
        ) && !!d.model?.includes('Litter-Robot'),
    );

    return {
      device_id: bot?.id ?? '',
    };
  }

  /**
   * Renders the card title, with an optional trailing control (the controls
   * menu in the full layout).
   * @param {string} title - The resolved card title
   * @param {unknown} trailing - Content after the title
   * @returns {TemplateResult} The rendered title row
   */
  private _renderTitle(title: string, trailing: unknown): TemplateResult {
    return html`
      <div class="card-title-row">
        <h2 class="card-title">${title}</h2>
        ${trailing}
      </div>
    `;
  }

  /**
   * Renders the status chips shared by the full and mini layouts: robot
   * status, then the hopper and needs-cleaning badges when they apply.
   * @param {DutyReport} duty - The resolved duty report
   * @param {RobotHeadline} headline - What the header says about the robot
   * @returns {TemplateResult} The rendered chip row
   */
  private _renderStatus(
    duty: DutyReport,
    headline: RobotHeadline,
  ): TemplateResult {
    const hasHopper = !!(duty.hopper_status || duty.hopper_connected);
    const { alerts, line, advice, helpUrl } = headline;

    let robot: unknown = nothing;
    if (line === 'offline') {
      // an offline robot's readings are old: say how old
      const lastSeen = duty.last_seen
        ? this._hass.states?.[duty.last_seen]
        : undefined;
      const seen =
        lastSeen && !Number.isNaN(Date.parse(lastSeen.state))
          ? lastSeen
          : undefined;
      // the time is an element of Home Assistant's, set where the sentence wants it
      const [seenBefore, seenAfter] =
        localize('card.offline_seen').split('{when}');
      robot = html`<button
        type="button"
        class="chip"
        @click=${() => moreInfo(this, duty.online!)}
      >
        <span class="chip-sign" aria-hidden="true"
          >${controlSymbol('offline', 18)}</span
        ><span
          >${seen ? html`${seenBefore}${stateDisplay(this._hass, seen)}${seenAfter}` : localize('card.offline')}</span
        >
      </button>`;
    } else if (line === 'sleeping') {
      robot = html`<button
        type="button"
        class="chip"
        @click=${() => moreInfo(this, duty.sleeping!)}
      >
        ${localize('card.sleeping')}
      </button>`;
    } else if (line === 'status') {
      robot = html`<litter-robot-status
        .hass=${this._hass}
        .entity=${duty.status}
      ></litter-robot-status>`;
    }

    return html`
      <div class="card-title-status">
        ${alerts.map(({ id, label }) => html`<button type="button" class="chip attention device-alert" @click=${() => moreInfo(this, id)}><span class="chip-sign" aria-hidden="true">${controlSymbol('warning', 18)}</span><span>${label}</span></button>`)}
        ${robot}
        ${
          advice
            ? html`<div class="status-advice">
                <p>${advice}</p>
                ${
                  helpUrl
                    ? html`<a
                        class="help"
                        href=${helpUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label=${localize('card.learn_more_label')}
                        >${localize('card.learn_more')}</a
                      >`
                    : nothing
                }
              </div>`
            : nothing
        }
        ${
          hasHopper
            ? html`<litter-robot-hopper
                .hass=${this._hass}
                .statusEntity=${duty.hopper_status}
                .connectedEntity=${duty.hopper_connected}
                .always=${choiceOf(this._config, 'hopper_status') === 'always'}
              ></litter-robot-hopper>`
            : nothing
        }
        ${
          this._config?.cleaning_entity
            ? html`<litter-robot-cleaning
                .hass=${this._hass}
                .entity=${this._config.cleaning_entity}
              ></litter-robot-cleaning>`
            : nothing
        }
      </div>
    `;
  }

  /**
   * Renders the robot photo, which the layout's `picture` asks for.
   * @param {DutyReport} duty - The resolved duty report
   * @param {RobotHeadline} [headline] - What the robot is doing, on the full
   * card, where its globe may turn; the mini photo is too small for it
   * @returns {TemplateResult} The photo
   */
  private _renderPhoto(
    duty: DutyReport,
    headline?: RobotHeadline,
  ): TemplateResult {
    const color = choiceOf(this._config, 'color');
    // a model chosen for the picture stands in for the device's own
    const artwork = artworkChoice(this._config);
    // asked for, and only for a robot the illustration was drawn for
    const motion =
      headline && switchOf(this._config, 'animate_cleaning')
        ? resolveGlobeMotion(duty.model, duty.serial_number, color, artwork)
        : undefined;
    const setting = choiceOf(this._config, 'hopper_artwork');
    const withHopper =
      setting === 'installed' || (setting === 'auto' && this._reportedHopper);
    const robot = html`<img
        src=${resolveRobotImage(duty.model, duty.serial_number, color, withHopper, artwork)}
        alt=""
        loading="lazy"
      />${
        motion
          ? html`<litter-robot-globe-motion
              .clip=${motion.clip}
              .mask=${motion.mask}
              .playing=${isLitterRobotCleaning(headline?.status)}
            ></litter-robot-globe-motion>`
          : nothing
      }`;
    const rampColor = choiceOf(this._config, 'ramp');
    const family =
      rampColor !== 'none' &&
      accessoryFamily(duty.model, duty.serial_number, artwork);
    if (!family) return robot;
    const ramp = resolveRamp(family, rampColor === 'match' ? color : rampColor);
    return html`<span class="ramped-photo">
      <span class="ramp-robot" style=${styleMap(ramp.photo)}>${robot}</span>
      <img class="ramp" src=${ramp.src} alt="" loading="lazy" />
    </span>`;
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    const duty = this._duty;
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
    const title = config.title ?? duty.name;
    const headline = robotHeadline(duty, this._hass.states);
    const controls = view.actions ? this._renderControls(duty) : nothing;
    const actions = view.actions ? this._renderActions(duty) : nothing;
    const heading = (layout: string) => html`
      <div class=${layout}>
        ${this._renderTitle(title, controls)}
        ${this._renderStatus(duty, headline)}
      </div>
    `;

    if (view.mini) {
      // with the photo, mini is the full card's hero at a smaller size: the
      // status under the name and one-line meters, so the two cards read alike
      if (view.picture !== 'none') {
        return this._renderCard(
          duty,
          html`
            <div class="mini-image">${this._renderPhoto(duty)}</div>
            <div class="mini-body">
              ${heading('hero-heading')}
              ${this._renderLevels(duty, headline, 'large')}
            </div>
            ${actions}
          `,
          'mini with-image',
        );
      }
      const levels = choiceOf(config, 'levels');
      return this._renderCard(
        duty,
        html`
          ${heading('mini-header')}
          ${this._renderLevels(
            duty,
            headline,
            levels === 'stacked' ? 'stacked' : 'inline',
          )}
          ${actions}
        `,
        'mini',
      );
    }

    const tanks = choiceOf(config, 'gauges') === 'tanks';
    // a large picture takes a side of the card; with none the hero collapses
    // to its info column
    const large = view.picture === 'large';
    const hero = large
      ? `hero side ${choiceOf(config, 'picture_side')}`
      : 'hero';

    return this._renderCard(
      duty,
      html`
        <div class=${hero}>
          ${
            view.picture === 'none'
              ? nothing
              : html`<div class="robot-image-stack">
                  <div class="robot-photo-fit">
                    <div class="robot-photo">
                      ${this._renderPhoto(duty, headline)}
                    </div>
                  </div>
                </div>`
          }
          ${heading('hero-heading')}
          ${this._renderLevels(
            duty,
            headline,
            // tanks are small pictures of their own, at home side by side
            large && !tanks ? 'stacked' : 'large',
            tanks,
          )}
          ${actions}
        </div>
        ${this._renderDetails(duty)}
      `,
    );
  }

  private _renderLevels(
    duty: DutyReport,
    headline: RobotHeadline,
    layout: HTMLElementTagNameMap['litter-robot-levels']['layout'],
    tanks = false,
  ): TemplateResult {
    return html`<litter-robot-levels
      .hass=${this._hass}
      .litterEntity=${duty.litter_level}
      .litterStateEntity=${duty.litter_state}
      .wasteEntity=${duty.waste_drawer}
      .wasteCueSaid=${headline.wasteCueSaid}
      .tanks=${tanks}
      .layout=${layout}
    ></litter-robot-levels>`;
  }

  private _renderCard(duty: DutyReport, face: TemplateResult, layout = '') {
    // as a popover the controls stand over the dashboard, and the card's own
    // face stays as it is underneath
    const style = choiceOf(this._config, 'controls_style');
    const popover = style !== 'card';
    const covered = this._controlsOpen && !popover;
    const panel = this._controlsOpen
      ? this._renderControls(duty, true)
      : nothing;
    return html`<ha-card
      class=${layout}
      data-buttons=${choiceOf(this._config, 'button_style')}
      ?data-controls-open=${covered}
      @open-controls=${(event: Event) => {
        // the card's own: nothing outside it listens
        event.stopPropagation();
        this._controlsAnchor =
          event.target instanceof HTMLElement ? event.target : undefined;
        this._controlsOpen = true;
      }}
      @close-controls=${(event: Event) => {
        event.stopPropagation();
        void this._closeControls();
      }}
    >
      <div class="card-face" ?inert=${covered}>${face}</div>
      ${
        popover && this._controlsOpen
          ? html`<litter-robot-controls-sheet
              .anchor=${this._controlsAnchor}
              .mode=${style}
              >${panel}</litter-robot-controls-sheet
            >`
          : panel
      }
    </ha-card>`;
  }

  private async _closeControls(): Promise<void> {
    this._controlsOpen = false;
    await this.updateComplete;
    this.renderRoot
      .querySelector<HTMLElementTagNameMap['litter-robot-controls-entity']>(
        'litter-robot-controls-entity:not([panel])',
      )
      ?.focusTrigger();
  }

  private _renderControls(duty: DutyReport, panel = false) {
    return keyed(
      this._config.device_id,
      html`<litter-robot-controls-entity
        .hass=${this._hass}
        .duty=${duty}
        .panel=${panel}
        .expanded=${this._controlsOpen}
      ></litter-robot-controls-entity>`,
    );
  }

  /**
   * The actions available directly on the card.
   * @param {DutyReport} duty - The device's resolved entities
   * @returns {TemplateResult} The action buttons
   */
  private _renderActions(duty: DutyReport): TemplateResult | typeof nothing {
    if (!duty.litter_box && !duty.reset_waste_drawer) return nothing;
    return html`<litter-robot-status-panel
      .hass=${this._hass}
      .litterBoxEntity=${duty.litter_box ?? null}
      .statusEntity=${duty.status ?? null}
      .onlineEntity=${duty.online ?? null}
      .resetWasteDrawerEntity=${duty.reset_waste_drawer ?? null}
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
    const stats = this._stats;
    const graphs = PET_METRICS.map((metric) =>
      renderPetHistory(
        this._hass,
        metric,
        this._config[metric],
        this._plotted[metric],
        this._pets,
      ),
    ).filter((graph): graph is TemplateResult => graph !== nothing);
    if (!pets.length && !graphs.length && !stats.length) return nothing;

    const open =
      this._detailsOpen ?? choiceOf(this._config, 'details') === 'expanded';
    const section = (title: string, body: TemplateResult) =>
      html`<section class="pets">
        <h4 class="section-title">${title}</h4>
        ${body}
      </section>`;

    return html`
      <section class="details" aria-labelledby="details-label">
        <h3 class="details-heading">
          <button
            type="button"
            class="details-toggle"
            aria-expanded=${open}
            aria-controls="activity-details"
            @click=${() => {
              this._detailsOpen = !open;
            }}
          >
            <span class="details-row">
              <span id="details-label"
                >${localize(pets.length || graphs.length ? 'card.activity' : 'card.details')}</span
              >
              ${controlSymbol('chevron', 14)}
            </span>
          </button>
        </h3>
        <div id="activity-details" ?hidden=${!open}>
          ${
            open
              ? html`<div class="details-body">
                  ${
                    pets.length
                      ? section(
                          localize('card.pets'),
                          html`<litter-robot-pet-states
                            .hass=${this._hass}
                            .pets=${pets}
                          ></litter-robot-pet-states>`,
                        )
                      : nothing
                  }
                  ${
                    pets.some((pet) => pet.visits)
                      ? section(
                          localize('card.today'),
                          html`<litter-robot-visit-log
                            .hass=${this._hass}
                            .pets=${pets}
                            .statusEntity=${duty.status}
                          ></litter-robot-visit-log>`,
                        )
                      : nothing
                  }
                  ${graphs.length ? html`<div class="graphs">${graphs}</div>` : nothing}
                  ${
                    stats.length
                      ? html`<litter-robot-stats
                          .hass=${this._hass}
                          .slots=${stats}
                        ></litter-robot-stats>`
                      : nothing
                  }
                </div>`
              : nothing
          }
        </div>
      </section>
    `;
  }
}
