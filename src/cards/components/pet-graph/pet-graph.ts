import type { Config, GraphSectionConfig } from '@/types/config';
import type { PetReport } from '@/types/types';
import '@cards/components/collapsible-section';
import { graphStyles as styles } from '@cards/components/graph-styles';
import { localize } from '@common/localize';
import {
  buildGraphConfig,
  graphPresentation,
  VISITS_GRAPH_DEFAULTS,
  WEIGHT_GRAPH_DEFAULTS,
  type GraphDefaults,
  type GraphOptions,
} from '@delegates/utils/graph-config';
import type { PetMetric } from '@delegates/utils/pet-trend';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { createCardElement } from '@hass/render/create-card-element';
import type { HomeAssistant } from '@hass/types';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import './pet-trend';

/** The robot and standalone pet card share the same history display options. */
export function renderPetHistory(
  hass: HomeAssistant,
  metric: PetMetric,
  entities: string[] | undefined,
  options: GraphSectionConfig | undefined,
  pets: PetReport[] = [],
  fallback: 'off' | 'graph' = 'off',
): TemplateResult | typeof nothing {
  const display = graphPresentation(options, fallback);
  if (display === 'off' || !entities?.length) return nothing;
  if (display === 'trend') {
    return html`<litter-robot-pet-trend
      .hass=${hass}
      .entities=${entities}
      .pets=${pets}
      .metric=${metric}
      .collapsed=${!!options?.collapsed}
    ></litter-robot-pet-trend>`;
  }
  return html`<litter-robot-pet-graph
    .hass=${hass}
    .kitties=${entities}
    .header=${localize(metric === 'weight' ? 'graph.weight' : 'graph.visits')}
    .options=${options}
    .defaults=${metric === 'weight' ? WEIGHT_GRAPH_DEFAULTS : VISITS_GRAPH_DEFAULTS}
  ></litter-robot-pet-graph>`;
}

/**
 * Renders a pet metric graph by wrapping one of HA's built-in graph cards.
 * Shared by weight and visits — callers pass the section header, entities,
 * user options, and per-graph defaults.
 */
@customElement('litter-robot-pet-graph')
export class LitterRobotPetGraph extends HassConfigMixin<
  typeof LitElement,
  Config
>(LitElement) {
  /**
   * Returns the component's styles
   */
  static override readonly styles = styles;

  /** Title shown on the collapsible section. */
  @property({ attribute: false })
  header = '';

  /** Entity ids to plot. */
  @property({ attribute: false })
  kitties: string[] = [];

  /** User-supplied graph options for this section. */
  @property({ attribute: false })
  options?: GraphOptions;

  /** Fallbacks for unset options. */
  @property({ attribute: false })
  defaults!: GraphDefaults;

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
    if (!this.kitties.length || !this.defaults) {
      return nothing;
    }

    // an initially-open section reveals immediately
    const revealed = this._revealed || !this.options?.collapsed;

    return html`<litter-robot-collapsible-section
      .header=${this.header}
      .collapsed=${!!this.options?.collapsed}
      @expanded-will-change=${this._onExpandedWillChange}
    >
      ${
        revealed
          ? html`<div class="graph">
              ${createCardElement(
                this.hass,
                buildGraphConfig(this.kitties, this.options, this.defaults),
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
