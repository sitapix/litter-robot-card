import '@/cards/components/cleaning/cleaning';
import '@/cards/components/controls/controls-entity';
import '@/cards/components/controls/controls-sheet';
import '@/cards/components/footer/footer';
import '@/cards/components/hopper/hopper';
import '@/cards/components/pet-states/pet-states';
import '@/cards/components/status-panel/status-panel';
import '@/cards/components/status/status';
import '@/cards/components/visit-log/visit-log';
import { choiceOf } from '@/config/choice';
import { hasFeature } from '@/config/feature';
import { isLargePicture } from '@/config/picture';
import { assertConfig } from '@/config/validate';
import type { DutyReport, PetReport } from '@/types/types';
import { chipStyles } from '@cards/components/chip-styles';
import { controlSymbol } from '@cards/components/control-symbol';
import { cardTitleStyles, iosTokens } from '@cards/components/ios-tokens';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { styles } from '@cards/robot/styles';
import { dutyEntityIds } from '@common/duty-entities';
import { viewerLanguage } from '@common/frontend-hass';
import {
  DEFAULT_GRID_OPTIONS,
  type LovelaceGridOptions,
} from '@common/grid-options';
import { entitiesChanged } from '@common/hass-changed';
import { reportedHopperInstallation } from '@common/hopper-status';
import { isLitterRobotCleaning } from '@common/litterrobot-status';
import { localize, setLanguage } from '@common/localize';
import { LITTERROBOT_PLATFORM, makeupChanged } from '@common/pet-entities';
import {
  resolveFooterSlots,
  type FooterSlot,
} from '@common/resolve-footer-items';
import { robotHeadline, type RobotHeadline } from '@common/robot-headline';
import { accessoryFamily, artworkChoice } from '@common/robot-model';
import { graphPresentation } from '@delegates/utils/graph-config';
import { herdKitties, petKey } from '@delegates/utils/herd-kitties';
import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import { moreInfo } from '@hass/events/more-info';
import { stateDisplay } from '@hass/render/state-display';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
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

  /** The pets the details list: none of them with `hide_pets`. */
  private get _listedPets(): PetReport[] {
    return hasFeature(this._config, 'hide_pets') ? [] : this._pets;
  }

  /**
   * Whether the viewer has opened or closed the details. `undefined` until
   * they do, so the `expand_details` flag decides the starting state.
   */
  @state()
  private _detailsOpen?: boolean;

  @state() private _controlsOpen = false;
  private _controlsAnchor?: HTMLElement;

  /**
   * Every entity the card draws from. Most of its children watch their own;
   * the controls and the trends are handed the card's `hass`, so the card
   * draws again for theirs too.
   */
  private _watched: (string | undefined)[] = [];

  /**
   * The footer's items. Kept while they are the same, so the footer draws
   * again only for its own entities.
   */
  private _footer: FooterSlot[] = [];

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
      if (changedDevice || (config.mini && !hasFeature(config, 'mini_actions')))
        this._controlsOpen = false;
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

    // the mini layout shows no pets; with `hide_pets` only a trend still
    // needs them, for its avatars
    const wantsPets =
      !!scoopedDuty &&
      !this._config?.mini &&
      (!hasFeature(this._config, 'hide_pets') ||
        [this._config.chonk, this._config.visits].some(
          (graph) => graphPresentation(graph) === 'trend',
        ));
    const herded = wantsPets ? herdKitties(hass) : [];
    if (!equal(herded, this._pets)) this._pets = herded;

    const footer = this._duty
      ? resolveFooterSlots(this._config, this._duty)
      : [];
    if (!equal(footer, this._footer)) this._footer = footer;

    this._watched = [
      ...(this._duty ? dutyEntityIds(this._duty) : []),
      // a photo's link is replaced every few minutes
      ...this._pets.map((pet) => pet.image),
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
    const config = this._config;
    if (config?.mini) return hasFeature(config, 'mini_actions') ? 3 : 2;
    const face = hasFeature(config, 'hide_image') ? 4 : 6;
    return hasFeature(config, 'expand_details') ? face + 4 : face;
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
      robot = keyed(
        duty.status,
        html`<litter-robot-litter-status
          .hass=${this._hass}
          .entity=${duty.status}
        ></litter-robot-litter-status>`,
      );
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
            ? keyed(
                `${duty.hopper_status}|${duty.hopper_connected}`,
                html`<litter-robot-hopper
                  .hass=${this._hass}
                  .config=${this._config}
                  .statusEntity=${duty.hopper_status}
                  .connectedEntity=${duty.hopper_connected}
                ></litter-robot-hopper>`,
              )
            : nothing
        }
        ${
          this._config?.cleaning_entity
            ? keyed(
                this._config.cleaning_entity,
                html`<litter-robot-cleaning
                  .hass=${this._hass}
                  .entity=${this._config.cleaning_entity}
                ></litter-robot-cleaning>`,
              )
            : nothing
        }
      </div>
    `;
  }

  /**
   * Renders the robot photo. Whether there is one is each layout's own
   * question: the full card's `hide_image`, the mini card's `mini_image`.
   * @param {DutyReport} duty - The resolved duty report
   * @param {RobotHeadline} [headline] - What the robot is doing, on the full
   * card, where its globe may turn; the mini photo is too small for it
   * @returns {TemplateResult} The photo
   */
  private _renderPhoto(
    duty: DutyReport,
    headline?: RobotHeadline,
  ): TemplateResult {
    const color = this._config?.color;
    // a model chosen for the picture stands in for the device's own
    const artwork = artworkChoice(this._config);
    // asked for, and only for the one robot the illustration was drawn for
    const motion =
      headline && hasFeature(this._config, 'animate_cleaning')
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
    const ramp = resolveRamp(family, rampColor === 'auto' ? color : rampColor);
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
    if (!this._duty) {
      // a card that draws nothing looks like a broken dashboard; say why
      return this._hass
        ? html`<ha-card class="missing">
            <p>${localize('card.missing')}</p>
          </ha-card>`
        : nothing;
    }

    const title = this._config?.title ?? this._duty.name;
    const headline = robotHeadline(this._duty, this._hass.states);

    if (this._config?.mini) {
      const showActions = hasFeature(this._config, 'mini_actions');
      const controls = showActions ? this._renderControls(this._duty) : nothing;
      const actions = showActions ? this._renderActions(this._duty) : nothing;
      const photo = hasFeature(this._config, 'mini_image')
        ? this._renderPhoto(this._duty)
        : nothing;
      // with the photo, mini is the full card's hero at a smaller size: the
      // status under the name and one-line meters, so the two cards read alike
      if (photo !== nothing) {
        return this._renderCard(
          this._duty,
          html`
            <div class="mini-image">${photo}</div>
            <div class="mini-body">
              <div class="hero-heading">
                ${this._renderTitle(title, controls)}
                ${this._renderStatus(this._duty, headline)}
              </div>
              ${this._renderLevels(this._duty, headline)}
            </div>
            ${actions}
          `,
          'mini with-image',
        );
      }

      return this._renderCard(
        this._duty,
        html`
          <div class="mini-header">
            ${this._renderTitle(title, controls)}
            ${this._renderStatus(this._duty, headline)}
          </div>
          ${this._renderLevels(
            this._duty,
            headline,
            choiceOf(this._config, 'mini_levels') === 'stacked'
              ? 'stacked'
              : 'inline',
          )}
          ${actions}
        `,
        'mini',
      );
    }

    // with no art the hero collapses to its info column
    const art = hasFeature(this._config, 'hide_image')
      ? nothing
      : this._renderPhoto(this._duty, headline);

    const graphs = [
      renderPetHistory(
        this._hass,
        'weight',
        this._duty.kitties,
        this._config.chonk,
        this._pets,
      ),
      renderPetHistory(
        this._hass,
        'visits',
        this._duty.visits,
        this._config.visits,
        this._pets,
      ),
    ].filter((graph): graph is TemplateResult => graph !== nothing);

    // a large picture takes the card's trailing side, when there is one to show
    const large = art !== nothing && isLargePicture(this._config);
    const side =
      choiceOf(this._config, 'picture_side') === 'left' ? 'start' : 'end';

    return this._renderCard(
      this._duty,
      html`
        <div class=${large ? `hero side ${side}` : 'hero'}>
          ${
            art === nothing
              ? nothing
              : html`<div class="robot-image-stack">
                  <div class="robot-photo-fit">
                    <div class="robot-photo">${art}</div>
                  </div>
                </div>`
          }
          <div class="hero-heading">
            ${this._renderTitle(title, this._renderControls(this._duty))}
            ${this._renderStatus(this._duty, headline)}
          </div>
          ${this._renderLevels(
            this._duty,
            headline,
            // tanks are small pictures of their own, at home side by side
            large && !hasFeature(this._config, 'tank_gauges')
              ? 'stacked'
              : 'large',
          )}
          ${this._renderActions(this._duty)}
        </div>
        ${this._renderDetails(this._duty, graphs)}
      `,
    );
  }

  private _renderLevels(
    duty: DutyReport,
    headline: RobotHeadline,
    // each reading large above its rail, or in its label's line: one level
    // above the other, or the two sharing a line where the card has room
    readings: 'large' | 'stacked' | 'inline' = 'large',
  ): TemplateResult {
    return html`<litter-robot-robot-levels
      .hass=${this._hass}
      .config=${this._config}
      .litter_level=${duty.litter_level}
      .litter_state=${duty.litter_state ?? null}
      .waste_drawer=${duty.waste_drawer}
      .wasteCueSaid=${headline.wasteCueSaid}
      .stacked=${readings === 'stacked'}
      .inline=${readings === 'inline'}
    ></litter-robot-robot-levels>`;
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
        this._controlsAnchor =
          event.target instanceof HTMLElement ? event.target : undefined;
        this._controlsOpen = true;
      }}
      @close-controls=${this._closeControls}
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
   * Everything that is not needed at a glance — pets, graphs and the footer
   * stats — sits behind one "Details" row. The body is only rendered while
   * open: a graph card created inside hidden content measures nothing and
   * draws wrong.
   * @param {DutyReport} duty - The device's resolved entities
   * @param {TemplateResult[]} graphs - The graph sections to show
   * @returns {TemplateResult} The details row and, when open, its content
   */
  private _renderDetails(
    duty: DutyReport,
    graphs: TemplateResult[],
  ): TemplateResult | typeof nothing {
    const pets = this._listedPets;
    const footer = this._footer;
    if (!pets.length && !graphs.length && !footer.length) {
      return nothing;
    }

    const open =
      this._detailsOpen ?? hasFeature(this._config, 'expand_details');
    const titles = {
      pets: localize('card.pets'),
      today: localize('card.today'),
    };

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
                      ? html`<section class="pets">
                          <h4 class="section-title">${titles.pets}</h4>
                          ${keyed(
                            petKey(pets),
                            html`<litter-robot-pet-states
                              .hass=${this._hass}
                              .pets=${pets}
                            ></litter-robot-pet-states>`,
                          )}
                        </section>`
                      : nothing
                  }
                  ${
                    pets.some((pet) => pet.visits)
                      ? html`<section class="pets">
                          <h4 class="section-title">${titles.today}</h4>
                          ${keyed(
                            `${petKey(pets)}|${duty.status}`,
                            html`<litter-robot-visit-log
                              .hass=${this._hass}
                              .pets=${pets}
                              .statusEntity=${duty.status ?? null}
                            ></litter-robot-visit-log>`,
                          )}
                        </section>`
                      : nothing
                  }
                  ${
                    graphs.length
                      ? html`<div class="graphs">${graphs}</div>`
                      : nothing
                  }
                  ${
                    footer.length
                      ? html`<litter-robot-card-footer
                          .hass=${this._hass}
                          .config=${this._config}
                          .slots=${footer}
                        ></litter-robot-card-footer>`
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
