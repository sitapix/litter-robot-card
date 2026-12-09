import { hasFeature } from '@/config/feature';
import type { Config } from '@/types/config';
import { controlSymbol } from '@cards/components/control-symbol';
import {
  clampLevel,
  litterReading,
  plausibleLevel,
  UNREPORTED_LEVEL,
  wasteReading,
} from '@common/level-severity';
import { localize } from '@common/localize';
import { moreInfo } from '@hass/events/more-info';
import { HassConfigMixin } from '@hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@hass/mixins/subscribe-entity-state-mixin';
import { stateDisplay } from '@hass/render/state-display';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { numericLevelFromEntityState } from './numeric-level';
import { gaugeStyles as styles } from './styles';

@customElement('litter-robot-gauge')
export class LitterRobotGauge extends SubscribeEntityStateMixin(
  HassConfigMixin<typeof LitElement, Config>(LitElement),
) {
  static override readonly styles = styles;

  @property({ type: String, reflect: true })
  kind: 'litter' | 'waste' = 'litter';

  /**
   * The reading at the end of the label's line, where a card is short of
   * height. Left off, it is set large on a line of its own above the rail.
   */
  @property({ type: Boolean, reflect: true })
  inline = false;

  /**
   * Set while something else on the card already says what the sign would,
   * so the sign is left out rather than said twice.
   */
  @property({ attribute: false })
  cueSaid = false;

  /**
   * The litter state sensor, on a robot whose integration publishes one. Its
   * word (overfill, optimal, low, refill, empty) replaces the card's guess.
   */
  @property({ attribute: false })
  stateEntity?: string | null;

  override connectedCallback(): void {
    this.entities = this.stateEntity ? [this.stateEntity] : [];
    super.connectedCallback();
  }

  private _openMoreInfo(): void {
    moreInfo(this, this.entity);
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.state) {
      return nothing;
    }

    const waste = this.kind === 'waste';
    const raw = numericLevelFromEntityState(this.state, NaN);
    const reported = Number.isFinite(raw);
    const pct = reported ? clampLevel(raw) : 0;
    // an impossible percentage shows as the nearest real level, as the rail does
    const value = stateDisplay(this.hass, plausibleLevel(this.state));
    // the app's own word for the globe, where Home Assistant publishes it
    const word =
      !waste && this.stateEntity
        ? this.states[this.stateEntity]?.state
        : undefined;
    const { severity, cue, spent } = !reported
      ? UNREPORTED_LEVEL
      : waste
        ? wasteReading(raw)
        : litterReading(raw, word);
    const label = localize(waste ? 'level.waste' : 'level.litter');
    // the drawer's number is how full it is; litter names its state when it
    // is anything but optimal
    const qualifier = !waste
      ? cue
      : this.state.attributes.unit_of_measurement === '%' && reported
        ? localize('level.full')
        : '';
    // the sign turns from a triangle to an octagon at the very end
    const symbol = controlSymbol(spent ? 'fault' : 'warning', 15);
    const cueIcon =
      cue && !this.cueSaid
        ? html`<span
            class="cue"
            data-severity=${severity}
            role="img"
            aria-label=${cue}
          >
            ${symbol}
          </span>`
        : nothing;
    const barClass = `bar ${this.kind}${reported ? '' : ' unreported'}`;

    const tanks = hasFeature(this.config, 'tank_gauges');
    // under a tank the sign's words are written out beside it: "Almost
    // full" rather than a bare "full", and nothing while the drawer is fine
    const caption = tanks && waste ? cue : qualifier;
    const captionSign =
      cueIcon === nothing
        ? nothing
        : caption === cue
          ? html`<span class="cue" data-severity=${severity} aria-hidden="true"
              >${symbol}</span
            >`
          : cueIcon;
    return html`
      <button
        type="button"
        class=${tanks ? 'meter tanks' : 'meter'}
        @click=${this._openMoreInfo}
      >
        <span class="label">${label}</span>
        <span
          aria-hidden="true"
          class=${barClass}
          data-severity=${severity}
          style=${styleMap({ '--fill': `${pct}%` })}
        ></span>
        <span class="pct"
          ><span class="figure">${tanks ? nothing : cueIcon}${value}</span>${
            // beside a tank the word has a line of its own under the number,
            // kept even when empty so the two gauges stand level
            tanks || caption
              ? html`<small>${tanks ? captionSign : nothing}${caption}</small>`
              : nothing
          }</span
        >
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-gauge': LitterRobotGauge;
  }
}
