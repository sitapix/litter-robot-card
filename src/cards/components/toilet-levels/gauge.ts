import { controlSymbol } from '@cards/components/control-symbol';
import { HassElement } from '@cards/components/hass-element';
import { viewerLanguage } from '@common/frontend-hass';
import { formatLevelPercent, levelReading } from '@common/level-reading';
import { localize } from '@common/localize';
import { moreInfo } from '@hass/events/more-info';
import { stateDisplay } from '@hass/render/state-display';
import { html, nothing, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { gaugeStyles as styles } from './styles';

/** One level: the litter in the globe, or the waste in the drawer. */
@customElement('litter-robot-gauge')
export class LitterRobotGauge extends HassElement {
  static override readonly styles = styles;

  @property({ type: String, reflect: true })
  kind: 'litter' | 'waste' = 'litter';

  /** The level sensor. */
  @property({ attribute: false })
  entity?: string | null;

  /** Drawn as a globe or a bin, as the Whisker app does. */
  @property({ attribute: false })
  tanks = false;

  /** Short bars and compact tanks keep their warning sign with the reading or label. */
  @property({ type: Boolean, reflect: true })
  inline = false;

  /**
   * Set while something else on the card already says what the sign would,
   * so the gauge leaves its sign out.
   */
  @property({ attribute: false })
  cueSaid = false;

  /** Set while the robot is out of reach: the level is the last it reported. */
  @property({ attribute: false })
  stale = false;

  /**
   * The litter state sensor, on a robot whose integration publishes one. Its
   * word (overfill, optimal, low, refill, empty) replaces the card's guess.
   */
  @property({ attribute: false })
  stateEntity?: string | null;

  protected override get watched() {
    return [this.entity, this.stateEntity];
  }

  private _openMoreInfo(): void {
    moreInfo(this, this.entity ?? undefined);
  }

  override render(): TemplateResult | typeof nothing {
    const state = this.stateOf(this.entity);
    if (!state) {
      return nothing;
    }

    const tanks = this.tanks;
    const compactTank = tanks && this.inline;
    const { reported, fill, severity, cue, sign, caption } = levelReading(
      this.kind,
      state,
      {
        // the app's own word for the globe, where Home Assistant publishes it
        word: this.stateOf(this.stateEntity)?.state,
        tanks,
        cueSaid: this.cueSaid,
        stale: this.stale,
      },
    );
    // the sign's words are read out with it, unless they are written beside it
    const symbol = (said: boolean) =>
      sign
        ? html`<span
            class="cue"
            role=${said ? nothing : 'img'}
            aria-label=${said ? nothing : cue}
            title=${compactTank ? cue : nothing}
            aria-hidden=${said ? 'true' : nothing}
            >${controlSymbol(sign, 15)}</span
          >`
        : nothing;
    const value =
      formatLevelPercent(state, viewerLanguage(this.hass)) ??
      stateDisplay(this.hass, state);

    return html`
      <button
        type="button"
        class=${tanks ? 'meter tanks' : 'meter bars'}
        data-severity=${severity}
        ?data-unreported=${!reported}
        @click=${this._openMoreInfo}
      >
        <span class="label"
          >${localize(this.kind === 'waste' ? 'level.waste' : 'level.litter')}${compactTank ? symbol(false) : nothing}</span
        >
        <span
          aria-hidden="true"
          class="bar ${this.kind}"
          style=${styleMap({ '--fill': `${fill}%` })}
        ></span>
        <span class="pct"
          ><span class="figure">${tanks ? nothing : symbol(false)}${value}</span
          >${
            // Only full-size tanks reserve a separate line for the warning.
            compactTank
              ? nothing
              : tanks
                ? html`<small>${symbol(true)}${caption}</small>`
                : caption
                  ? html`<small>${caption}</small>`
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
