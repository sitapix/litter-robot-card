import type { PetReport } from '@/types/types';
import '@cards/components/collapsible-section';
import { graphStyles as styles } from '@cards/components/graph-styles';
import { HassElement } from '@cards/components/hass-element';
import { localize } from '@common/localize';
import {
  buildGraphConfig,
  graphPresentation,
} from '@delegates/utils/graph-config';
import { createCardElement } from '@hass/render/create-card-element';
import type { HomeAssistant } from '@hass/types';
import {
  GRAPH_DEFAULTS,
  type GraphSectionConfig,
  type GraphType,
  type PetMetric,
} from '@type/config';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import './pet-trend';

/**
 * One pet graph section, as either card shows it: nothing, the trend, or one
 * of Home Assistant's graphs.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {PetMetric} metric - What the section plots
 * @param {GraphSectionConfig | undefined} section - The section's config
 * @param {string[]} entities - What it plots, from `graphEntities`; the
 * caller keeps the list while it is unchanged, so a graph is not built again
 * @param {PetReport[]} pets - The household's pets
 * @returns {TemplateResult | typeof nothing} The section
 */
export function renderPetHistory(
  hass: HomeAssistant,
  metric: PetMetric,
  section: GraphSectionConfig | undefined,
  entities: string[],
  pets: PetReport[],
): TemplateResult | typeof nothing {
  const presentation = graphPresentation(section);
  if (presentation === 'off' || !entities.length) return nothing;
  if (presentation === 'trend') {
    return html`<litter-robot-pet-trend
      .hass=${hass}
      .entities=${entities}
      .pets=${pets}
      .metric=${metric}
      .collapsed=${!!section?.collapsed}
    ></litter-robot-pet-trend>`;
  }
  return html`<litter-robot-pet-graph
    .hass=${hass}
    .entities=${entities}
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

  /** Entity ids to plot. */
  @property({ attribute: false })
  entities: string[] = [];

  /** The section's options. */
  @property({ attribute: false })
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
      ${
        revealed
          ? html`<div class="graph">
              ${createCardElement(
                this.hass,
                buildGraphConfig(
                  this.entities,
                  this.type,
                  this.options,
                  GRAPH_DEFAULTS[this.metric],
                ),
              )}
            </div>`
          : nothing
      }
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
