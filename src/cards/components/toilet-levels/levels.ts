import type { LevelsLayout } from '@/config/view';
import type { DutyReport } from '@/types/types';
import { HassElement } from '@cards/components/hass-element';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './gauge';

/** The litter and waste gauges, side by side (via litter-robot-gauge). */
@customElement('litter-robot-levels')
export class LitterRobotLevels extends HassElement {
  static override readonly styles = css`
    /*
     * The gauges share a line in equal parts for as long as each has room
     * for everything it says, and go one above the other once either does
     * not. Their own content decides that, at whatever size the text is set
     * and whatever the reading is; no width is written down.
     */
    .levels {
      display: flex;
      flex-wrap: wrap;
      gap: var(--_lr-space-item) var(--_lr-tank-gap, var(--_lr-space-group));
      padding: var(--_lr-levels-padding, 0);
      box-sizing: border-box;
    }
    /* The longest reading can claim at most the whole row. Measure the
       row here so the gauges keep their intrinsic widths when wrapping. */
    :host(:not([layout='stacked'])) .levels:not(.tanks) {
      container-type: inline-size;
    }
    litter-robot-gauge {
      flex: 1 1 0;
      min-inline-size: fit-content;
      max-inline-size: 100%;
    }
    /*
     * A tank is a small picture with its number beside it, not a rail that
     * reads better longer: each keeps its own width, so the second stands
     * beside the first and not half the card away.
     */
    .levels.tanks {
      justify-content: var(--_lr-tank-spacing, flex-start);
    }
    .levels.tanks litter-robot-gauge {
      flex: none;
      inline-size: fit-content;
    }
    /* Compact keeps stacked bars one above the other at every width.
       A wide full card can lay them out in two equal columns. */
    :host([layout='stacked']) .levels {
      display: grid;
      grid-auto-flow: var(--_lr-levels-flow, row);
      grid-auto-columns: minmax(0, 1fr);
      column-gap: var(--_lr-space-edge);
    }
    :host([layout='stacked']) litter-robot-gauge {
      /* Scale text to the space left by the picture, not the whole card. */
      container-type: inline-size;
      min-inline-size: 0;
    }
    /* Side-by-side bars need room for the percentage and its warning sign. */
    :host([layout='inline']) {
      --_lr-inline-qualifier: none;
      --_lr-reading-reserve: calc(var(--_lr-cue) + var(--_lr-space-pair) + 4.75ch);
    }
    /* In a narrow column put each number below its label to keep both bars
       together. The gauges themselves wrap when a pair no longer fits. */
    @container (width < 22.5rem) {
      :host([layout='inline']) {
        --_lr-inline-grid: 'label' auto 'reading' auto 'rail' auto / 1fr;
        --_lr-reading-reserve: min(6rem, 100cqi);
        --_lr-inline-align: start;
      }
    }
  `;

  /**
   * The robot's entities: its litter level, the litter state where the
   * integration publishes one, and its waste drawer.
   */
  @property({ attribute: false })
  duty?: Pick<DutyReport, 'litter_level' | 'litter_state' | 'waste_drawer'>;

  /** Set while the card's status line already says the drawer is full. */
  @property({ attribute: false })
  wasteCueSaid = false;

  /** Set while the robot is out of reach: the levels are the last it reported. */
  @property({ attribute: false })
  stale = false;

  /** Draw the levels as a globe and a bin. */
  @property({ type: Boolean, reflect: true })
  tanks = false;

  @property({ reflect: true })
  layout: LevelsLayout = 'large';

  protected override get watched() {
    return [
      this.duty?.litter_level,
      this.duty?.waste_drawer,
      this.duty?.litter_state,
    ];
  }

  override render() {
    const gauge = (kind: 'litter' | 'waste', entity: string) =>
      html`<litter-robot-gauge
        kind=${kind}
        ?inline=${this.layout !== 'large'}
        ?stacked=${this.layout === 'stacked'}
        .tanks=${this.tanks}
        .hass=${this.hass}
        .entity=${entity}
        .stateEntity=${kind === 'litter' ? this.duty?.litter_state : null}
        .cueSaid=${kind === 'waste' && this.wasteCueSaid}
        .stale=${this.stale}
      ></litter-robot-gauge>`;

    // a Litter-Robot 3 has no litter sensor: its one gauge takes the whole row
    const { litter_level: litter, waste_drawer: waste } = this.duty ?? {};
    const gauges = [
      litter ? gauge('litter', litter) : nothing,
      waste ? gauge('waste', waste) : nothing,
    ].filter((entry) => entry !== nothing);
    if (!gauges.length) return nothing;

    return html`<div class=${this.tanks ? 'levels tanks' : 'levels'}>
      ${gauges}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-levels': LitterRobotLevels;
  }
}
