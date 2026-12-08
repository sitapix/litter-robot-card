import { continuousCornerFallback } from '@cards/components/continuous-corners';
import { css } from 'lit';

const macHeadline =
  typeof navigator !== 'undefined' &&
  /^Mac/.test(navigator.platform) &&
  !(navigator.maxTouchPoints > 1);

export const iosTokens = css`
  ha-card {
    --litter-robot-headline-weight: ${macHeadline ? 700 : 600};
    /*
     * Status colours are Apple's system colours. A light card takes the
     * increased-contrast red and orange, because the defaults fall short of
     * 4.5:1 as text on white; the tint is a shade deeper than system blue for
     * the same reason, since it is read on the grey button fill.
     */
    --litter-robot-tint: var(--litter-robot-accent-color, #005cc8);
    --litter-robot-prominent: var(--litter-robot-accent-color, #1e6ef4);
    --litter-robot-on-prominent: var(--litter-robot-on-accent-color, #fff);
    --litter-robot-label-secondary: color-mix(
      in srgb,
      var(--primary-text-color) 70%,
      transparent
    );
    --litter-robot-label-tertiary: color-mix(
      in srgb,
      var(--primary-text-color) 54%,
      transparent
    );
    --litter-robot-fill: color-mix(
      in srgb,
      var(--primary-text-color) 6%,
      var(--card-background-color, #fff)
    );
    --litter-robot-disabled-fill: color-mix(
      in srgb,
      var(--primary-text-color) 3%,
      var(--card-background-color, #fff)
    );
    --litter-robot-fill-pressed: color-mix(
      in srgb,
      var(--primary-text-color) 16%,
      var(--card-background-color, #fff)
    );
    --litter-robot-hairline: color-mix(
      in srgb,
      var(--primary-text-color) 25%,
      transparent
    );
    /*
     * System green: a level with nothing to act on, and a switch that is on.
     * It is a fill, never text.
     */
    --litter-robot-green: #34c759;
    /* the knob of a switch or a slider is white on every surface, as the system's is */
    --litter-robot-knob: #fff;
    --litter-robot-warning: #c55300;
    /* system yellow: the bright one as a fill, the increased-contrast one as text */
    --litter-robot-caution: #a16a00;
    --litter-robot-caution-fill: #ffcc00;
    --litter-robot-error: #e9152d;
    --litter-robot-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    /* every disclosure chevron turns the same way */
    --litter-robot-chevron-turn: rotate 0.25s var(--litter-robot-ease);
    /* content that replaces other content arrives; it does not pop */
    --litter-robot-arrive: 0.22s;
    /* a pressed fill darkens on a light card and lifts on a dark one */
    --litter-robot-press-filter: brightness(0.9);
    --litter-robot-status-size: 1rem;
    --ha-card-border-radius: var(--litter-robot-card-radius, 24px);
    /*
     * An iOS card has no outline: its surface against the page is the edge.
     * The outline comes back where the system would draw one (more contrast,
     * forced colors).
     */
    --litter-robot-stroke: 0px;
    --ha-card-border-width: var(--litter-robot-stroke);
    --ha-card-border-color: var(--litter-robot-hairline);
    --ha-card-box-shadow: none;
    --litter-robot-curve: var(--litter-robot-card-radius, 40px);
    --litter-robot-surface: var(
      --ha-card-background,
      var(--card-background-color, #fff)
    );
    --litter-robot-surface-edge: var(--ha-card-border-color);
    /*
     * The controls panel is an inset grouped list. The sheet keeps the card's
     * own colour, so opening it never changes the card; the groups are a step
     * away from it.
     */
    --litter-robot-sheet: var(--litter-robot-surface);
    --litter-robot-glass: var(--litter-robot-surface);
    --litter-robot-group: color-mix(
      in srgb,
      var(--primary-text-color) 5%,
      var(--litter-robot-surface)
    );
    font-family:
      -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, 'Segoe UI',
      Roboto, sans-serif;
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  :host([data-dark]) ha-card {
    color-scheme: dark;
    --litter-robot-press-filter: brightness(1.35);
    /*
     * Dark glass is a clearly lighter disc whose rim catches the light: a thin
     * bright edge, strongest at the top-left and faintly echoed bottom-right.
     */
    --litter-robot-glass-edge: 12%;
    --litter-robot-glass-rim:
      inset 0.5px 1px 0.5px -0.5px rgb(255 255 255 / 38%),
      inset -0.5px -1px 0.5px -0.5px rgb(255 255 255 / 16%);
    --litter-robot-glass: color-mix(
      in srgb,
      var(--primary-text-color) 19%,
      var(--litter-robot-surface)
    );
    --litter-robot-group: color-mix(
      in srgb,
      var(--primary-text-color) 7%,
      var(--litter-robot-surface)
    );
    --litter-robot-hairline: color-mix(
      in srgb,
      var(--primary-text-color) 18%,
      transparent
    );
    /*
     * iOS fills are about twice as strong in dark mode (tertiary fill is 12%
     * light, 24% dark); at the light value a button sinks into a dark card.
     */
    --litter-robot-fill: color-mix(
      in srgb,
      var(--primary-text-color) 11%,
      var(--card-background-color, #1c1c1e)
    );
    --litter-robot-disabled-fill: color-mix(
      in srgb,
      var(--primary-text-color) 6%,
      var(--card-background-color, #1c1c1e)
    );
    --litter-robot-fill-pressed: color-mix(
      in srgb,
      var(--primary-text-color) 22%,
      var(--card-background-color, #1c1c1e)
    );
    --litter-robot-tint: var(--litter-robot-accent-color, #0091ff);
    --litter-robot-green: #30d158;
    --litter-robot-warning: #ff9230;
    --litter-robot-caution: #ffd600;
    --litter-robot-caution-fill: #ffd600;
    --litter-robot-error: #ff6165;
  }
  ${continuousCornerFallback(css`ha-card`)}
  @supports (corner-shape: squircle) {
    ha-card {
      --ha-card-border-radius: var(--litter-robot-card-radius, 40px);
      corner-shape: squircle;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ha-card {
      --litter-robot-chevron-turn: none;
    }
  }
  @media (forced-colors: active) {
    ha-card {
      --litter-robot-stroke: 1px;
    }
  }
  @media (prefers-contrast: more) {
    ha-card,
    :host([data-dark]) ha-card {
      --litter-robot-stroke: 1px;
      --litter-robot-label-secondary: var(--primary-text-color);
      --litter-robot-label-tertiary: var(--primary-text-color);
      --litter-robot-hairline: color-mix(
        in srgb,
        var(--primary-text-color) 48%,
        transparent
      );
    }
    ha-card {
      --litter-robot-green: #008932;
      --litter-robot-caution-fill: #a16a00;
    }
    :host([data-dark]) ha-card {
      --litter-robot-tint: var(--litter-robot-accent-color, #5cb8ff);
      --litter-robot-green: #4ad968;
      --litter-robot-warning: #ffa056;
      --litter-robot-caution: #fedf43;
      --litter-robot-caution-fill: #fedf43;
    }
  }
`;

export const cardTitleStyles = css`
  .card-title-row,
  .card-title {
    font-size: 1.25rem;
    line-height: 1.25;
  }
  .card-title {
    margin: 0;
    font-weight: var(--litter-robot-headline-weight);
    letter-spacing: -0.015em;
  }
  /* what a card says in place of its content when its device is not found */
  .missing p {
    margin: 0;
    padding: 16px;
    color: var(--litter-robot-label-secondary);
    font-size: 0.9375rem;
    line-height: 1.35;
  }
`;
