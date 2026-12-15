import '@cards/components/collapsible-section';
import { graphStyles as styles } from '@cards/components/graph-styles';
import { HassElement } from '@cards/components/hass-element';
import { localize } from '@common/localize';
import {
  buildGraphConfig,
  graphPresentation,
  type PlottedSensor,
} from '@delegates/utils/graph-config';
import type { LovelaceCardConfig } from '@hass/data/lovelace/config/card';
import type { LovelaceCard } from '@hass/panels/lovelace/types';
import { createCardElement } from '@hass/render/create-card-element';
import type { HomeAssistant } from '@hass/types';
import {
  GRAPH_DEFAULTS,
  type GraphSectionConfig,
  type GraphType,
  type PetMetric,
} from '@type/config';
import equal from 'fast-deep-equal';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import './pet-trend';

/**
 * One pet graph section, as either card shows it: nothing, the trend, or one
 * of Home Assistant's graphs.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {PetMetric} metric - What the section plots
 * @param {GraphSectionConfig | undefined} section - The section's config
 * @param {PlottedSensor[]} sensors - What it plots, from the card's
 * snapshot, each with the pet it is drawn as
 * @returns {TemplateResult | typeof nothing} The section
 */
export function renderPetHistory(
  hass: HomeAssistant,
  metric: PetMetric,
  section: GraphSectionConfig | undefined,
  sensors: PlottedSensor[],
): TemplateResult | typeof nothing {
  const presentation = graphPresentation(section);
  if (presentation === 'off' || !sensors.length) return nothing;
  if (presentation === 'trend') {
    return html`<litter-robot-pet-trend
      .hass=${hass}
      .sensors=${sensors}
      .metric=${metric}
      .collapsed=${!!section?.collapsed}
    ></litter-robot-pet-trend>`;
  }
  return html`<litter-robot-pet-graph
    .hass=${hass}
    .entities=${sensors.map(({ entity }) => entity)}
    .metric=${metric}
    .type=${presentation}
    .options=${section}
  ></litter-robot-pet-graph>`;
}

/**
 * Renders a pet metric graph by wrapping one of HA's built-in graph cards.
 * Shared by weight and visits; the metric names the section and picks the
 * graph's defaults.
 */
@customElement('litter-robot-pet-graph')
export class LitterRobotPetGraph extends HassElement {
  /**
   * Returns the component's styles
   */
  static override readonly styles = styles;

  /** What the graph plots, which names the section and picks its defaults. */
  @property({ attribute: false })
  metric: PetMetric = 'weight';

  /** Which of Home Assistant's graphs to wrap. */
  @property({ attribute: false })
  type: GraphType = 'statistics';

  /**
   * Entity ids to plot. A list with the same ids is no change, so a card
   * drawing again does not build the graph again.
   */
  @property({
    attribute: false,
    hasChanged: (now, before) => !equal(now, before),
  })
  entities: string[] = [];

  /** The section's options. The same options in a new config are no change. */
  @property({
    attribute: false,
    hasChanged: (now, before) => !equal(now, before),
  })
  options?: GraphSectionConfig;

  /**
   * Set once the viewer expands the section. While the section is collapsed,
   * `ha-expansion-panel` does not render its slot, so a card created then
   * initializes its chart with empty computed styles (black bars). We defer
   * creating the card until the panel is first expanded; once revealed it
   * stays mounted across later viewer collapses.
   */
  @state()
  private _revealed = false;

  /** Home Assistant's graph card, and the config it was built from. */
  private _graph:
    | { config: LovelaceCardConfig; card: LovelaceCard }
    | undefined;

  /** The sensors it plots: news from them reaches the wrapped card. */
  protected override get watched() {
    return this.entities;
  }

  /**
   * Home Assistant's graph card for what this section plots. A card is built
   * once per config, since a new one reads its history again; after that it
   * is only handed each new `hass`, as a dashboard hands it to its cards.
   * @returns {LovelaceCard | typeof nothing} The card; nothing until Home Assistant's card helpers have loaded
   */
  private _card(): LovelaceCard | typeof nothing {
    const config = buildGraphConfig(
      this.entities,
      this.type,
      this.options,
      GRAPH_DEFAULTS[this.metric],
    );
    if (this._graph && equal(config, this._graph.config)) {
      this._graph.card.hass = this.hass;
      return this._graph.card;
    }
    const card = createCardElement(this.hass, config);
    this._graph = card === nothing ? undefined : { config, card };
    return card;
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    if (!this.entities.length) {
      return nothing;
    }

    // an initially-open section reveals immediately
    const revealed = this._revealed || !this.options?.collapsed;

    return html`<litter-robot-collapsible-section
      .header=${localize(this.metric === 'weight' ? 'graph.weight' : 'graph.visits')}
      .collapsed=${!!this.options?.collapsed}
      @expanded-will-change=${this._onExpandedWillChange}
    >
      ${revealed ? html`<div class="graph">${this._card()}</div>` : nothing}
    </litter-robot-collapsible-section>`;
  }

  /**
   * `expanded-will-change` fires before the panel measures its content
   * height, so revealing here lets the card render (Lit updates in a
   * microtask) before the open animation is measured.
   */
  private _onExpandedWillChange(ev: CustomEvent<{ expanded: boolean }>): void {
    if (ev.detail?.expanded) {
      this._revealed = true;
    }
  }
}
