import '@/cards/components/pet-states/pet-states';
import '@/cards/components/stats/stats';
import '@/cards/components/visit-log/activity-panel';
import '@/cards/components/visit-log/last-visit';
import '@/cards/components/visit-log/visit-log';
import { choiceOf } from '@/config/choice';
import { singleRobot } from '@/config/normalize';
import { assertConfig } from '@/config/validate';
import { viewOf } from '@/config/view';
import { CardReader } from '@cards/components/card-reader';
import { chipStyles } from '@cards/components/chip-styles';
import { controlSymbol } from '@cards/components/control-symbol';
import { cardTitleStyles, designTokens } from '@cards/components/design-tokens';
import { LocalizedElement } from '@cards/components/localized-element';
import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import { configElement } from '@cards/editors/config-element';
import { styles } from '@cards/robot/styles';
import { phoneScreen } from '@common/environment';
import { DEFAULT_GRID_OPTIONS } from '@common/grid-options';
import { localize } from '@common/localize';
import { activityReading } from '@delegates/utils/activity-reading';
import {
  type RobotSnapshot,
  robotSnapshot,
} from '@delegates/utils/card-snapshot';
import { suggestedRobot } from '@delegates/utils/entity-suggestion';
import type { LovelaceGridOptions } from '@hass/panels/lovelace/types';
import type { HomeAssistant } from '@hass/types';
import { type Config, PET_METRICS } from '@type/config';
import { type CSSResult, html, nothing, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { RobotFace } from './face';

/** What a card that has not seen Home Assistant yet knows: nothing. */
const EMPTY: RobotSnapshot = {
  robots: [],
  pets: [],
  plotted: { weight: [], visits: [] },
  watched: [],
};

export class LitterRobotCard extends LocalizedElement {
  private readonly _face = new RobotFace(this);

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

  /** Whether the last draw had an activity panel to open. */
  private _hasPanel = false;

  /**
   * Whether the viewer has opened or closed the details. `undefined` until
   * they do, so the `details` setting decides the starting state.
   */
  @state()
  private _detailsOpen: boolean | undefined;

  private readonly _screen = phoneScreen();
  @state() private _phone = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this._screen?.addEventListener('change', this._screenChanged);
    this._screenChanged();
  }

  override disconnectedCallback(): void {
    this._screen?.removeEventListener('change', this._screenChanged);
    super.disconnectedCallback();
  }

  private _screenChanged = (): void => {
    const phone = this._screen?.matches ?? false;
    if (phone === this._phone) return;
    this._phone = phone;
    // Crossing the breakpoint must never turn an open row into a modal on resize.
    if (
      this._detailsOpen &&
      choiceOf(this._config, 'details') === 'responsive'
    ) {
      if (this.renderRoot.querySelector('#activity-details:focus-within')) {
        this._focusDetails();
      }
      this._detailsOpen = undefined;
    }
  };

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
    config = singleRobot(config);
    const changedRobot = config.device_id !== this._config?.device_id;
    if (
      changedRobot ||
      choiceOf(config, 'details') !== choiceOf(this._config, 'details') ||
      choiceOf(config, 'layout') !== choiceOf(this._config, 'layout')
    ) {
      this._detailsOpen = undefined;
    }

    this._reader.setConfig(config);
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  set hass(hass: HomeAssistant) {
    this.toggleAttribute('data-dark', !!hass.themes?.darkMode);
    this._reader.setHass(hass);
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
    const count = this._config?.robots?.length;
    if (count)
      return (
        count * (view.actions ? 4 : 3) +
        (view.details
          ? choiceOf(this._config, 'details') === 'expanded'
            ? 6
            : 1
          : 0)
      );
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

  override render(): TemplateResult | typeof nothing {
    const { robots } = this._snapshot;
    const [robot] = robots;
    this._hasPanel = false;
    if (!this._hass || !robot) return nothing;
    if (robot.view.rows)
      return html`<ha-card class="grouped">
        ${repeat(
          robots,
          (reading) => reading.config.device_id,
          (reading) => html`<litter-robot-row
            .hass=${this._hass}
            .reading=${reading}
          ></litter-robot-row>`,
        )}
        ${this._renderDetails()}
      </ha-card>`;
    return this._face.draw(
      this._hass,
      robot,
      robot.duty ? this._renderDetails() : nothing,
    );
  }

  /**
   * Everything that is not needed at a glance — pets, graphs and stats —
   * sits behind one "Details" row, as `activityReading()` decides it. The
   * body is only rendered while open: a graph card created inside hidden
   * content measures nothing and draws wrong.
   * @returns {TemplateResult} The details row and, when open, its content
   */
  private _renderDetails(): TemplateResult | typeof nothing {
    const panel = activityReading(
      this._snapshot,
      this._config,
      this._hass.states,
      this._phone,
    );
    this._hasPanel = !!panel;
    if (!panel) return nothing;
    const { pets, log, stats } = panel;
    const { plotted, trends } = this._snapshot;
    const heading = localize(panel.heading);
    const sheet = panel.opens === 'sheet';
    const open = this._detailsOpen ?? panel.startsOpen;
    const section = (title: string, body: TemplateResult) =>
      html`<section class="pets">
        <h4 class="section-title">${title}</h4>
        ${body}
      </section>`;
    // Each metric keeps its place, so hiding weight cannot move its open
    // state or its mounted graph to visits.
    const graphs = () =>
      PET_METRICS.map((metric) =>
        renderPetHistory(
          this._hass,
          metric,
          this._config[metric],
          plotted[metric],
        ),
      );

    const body = open
      ? html`<div class="details-body">
          ${
            pets
              ? section(
                  localize(pets.title),
                  html`<litter-robot-pet-states
                    .hass=${this._hass}
                    .pets=${pets.list}
                    .trends=${trends}
                    .showLast=${pets.showLast}
                  ></litter-robot-pet-states>`,
                )
              : nothing
          }
          ${
            log
              ? html`<section class="activity">
                  <litter-robot-visit-log
                    .hass=${this._hass}
                    .pets=${log.pets}
                    .statuses=${log.statuses}
                    .names=${log.names}
                  ></litter-robot-visit-log>
                </section>`
              : nothing
          }
          ${panel.graphs.length ? html`<div class="graphs">${graphs()}</div>` : nothing}
          ${stats.map(
            ({ name, slots }) => html`<section>
                  <h4 class="section-title">${name ? localize('card.robot_stats', { name }) : localize('card.stats')}</h4>
                  <litter-robot-stats
                    .hass=${this._hass}
                    .slots=${slots}
                  ></litter-robot-stats>
                </section>`,
          )}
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
              <span class="details-words">
                <span id="details-label">${heading}</span>
                ${
                  // opened in the card, the log below says it in full
                  panel.lastVisit && (sheet || !open)
                    ? html`<litter-robot-last-visit
                        .hass=${this._hass}
                        .pets=${panel.lastVisit}
                      ></litter-robot-last-visit>`
                    : nothing
                }
              </span>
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
    if (this._detailsOpen && !this._hasPanel) this._detailsOpen = undefined;
  }

  // Home Assistant presents more-info outside our modal dialog.
  private _leaveDetails(): void {
    this._detailsOpen = false;
  }

  private _closeDetails(event: Event): void {
    event.stopPropagation();
    this._detailsOpen = false;
    this._focusDetails();
  }

  private _focusDetails(): void {
    this.renderRoot
      .querySelector<HTMLButtonElement>('.details-toggle')
      ?.focus({ preventScroll: true });
  }
}
