import { continuousCornerFallback } from '@cards/components/continuous-corners';
import { css } from 'lit';

const macHeadline =
  typeof navigator !== 'undefined' &&
  /^Mac/.test(navigator.platform) &&
  !(navigator.maxTouchPoints > 1);

export const iosTokens = css`
  ha-card {
    --_lr-headline-weight: ${macHeadline ? 700 : 600};
    /*
     * Status colours are Apple's system colours. A light card takes the
     * increased-contrast red and orange, because the defaults fall short of
     * 4.5:1 as text on white; the tint is a shade deeper than system blue for
     * the same reason, since it is read on the grey button fill.
     */
    --_lr-tint: var(--litter-robot-accent-color, #005cc8);
    --_lr-prominent: var(--litter-robot-accent-color, #1e6ef4);
    --_lr-on-prominent: var(--litter-robot-on-accent-color, #fff);
    --_lr-label-secondary: color-mix(
      in srgb,
      var(--primary-text-color) 70%,
      transparent
    );
    --_lr-label-tertiary: color-mix(
      in srgb,
      var(--primary-text-color) 54%,
      transparent
    );
    --_lr-fill: color-mix(
      in srgb,
      var(--primary-text-color) 6%,
      var(--card-background-color, #fff)
    );
    --_lr-disabled-fill: color-mix(
      in srgb,
      var(--primary-text-color) 3%,
      var(--card-background-color, #fff)
    );
    --_lr-fill-pressed: color-mix(
      in srgb,
      var(--primary-text-color) 16%,
      var(--card-background-color, #fff)
    );
    --_lr-hairline: color-mix(
      in srgb,
      var(--primary-text-color) 25%,
      transparent
    );
    /*
     * System green: a level with nothing to act on, and a switch that is on.
     * It is a fill, never text.
     */
    --_lr-green: #34c759;
    /* the knob of a switch or a slider is white on every surface, as the system's is */
    --_lr-knob: #fff;
    --_lr-warning: #c55300;
    /* system yellow: the bright one as a fill, the increased-contrast one as text */
    --_lr-caution: #a16a00;
    --_lr-caution-fill: #ffcc00;
    --_lr-error: #e9152d;
    --_lr-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    /* every disclosure chevron turns the same way */
    --_lr-chevron-turn: rotate 0.25s var(--_lr-ease);
    /* content that replaces other content arrives; it does not pop */
    --_lr-arrive: 0.22s;
    /* a pressed fill darkens on a light card and lifts on a dark one */
    --_lr-press-filter: brightness(0.9);
    --_lr-status-size: 1rem;
    --ha-card-border-radius: var(--litter-robot-card-radius, 24px);
    /*
     * An iOS card has no outline: its surface against the page is the edge.
     * The outline comes back where the system would draw one (more contrast,
     * forced colors).
     */
    --_lr-stroke: 0px;
    --ha-card-border-width: var(--_lr-stroke);
    --ha-card-border-color: var(--_lr-hairline);
    --ha-card-box-shadow: none;
    --_lr-curve: var(--litter-robot-card-radius, 40px);
    --_lr-surface: var(
      --ha-card-background,
      var(--card-background-color, #fff)
    );
    --_lr-surface-edge: var(--ha-card-border-color);
    /*
     * The controls panel is an inset grouped list. The sheet keeps the card's
     * own colour, so opening it never changes the card; the groups are a step
     * away from it.
     */
    --_lr-sheet: var(--_lr-surface);
    --_lr-glass: var(--_lr-surface);
    --_lr-group: color-mix(
      in srgb,
      var(--primary-text-color) 5%,
      var(--_lr-surface)
    );
    font-family:
      -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, 'Segoe UI',
      Roboto, sans-serif;
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  :host([data-dark]) ha-card {
    color-scheme: dark;
    --_lr-press-filter: brightness(1.35);
    /*
     * Dark glass is a clearly lighter disc whose rim catches the light: a thin
     * bright edge, strongest at the top-left and faintly echoed bottom-right.
     */
    --_lr-glass-edge: 12%;
    --_lr-glass-rim:
      inset 0.5px 1px 0.5px -0.5px rgb(255 255 255 / 38%),
      inset -0.5px -1px 0.5px -0.5px rgb(255 255 255 / 16%);
    --_lr-glass: color-mix(
      in srgb,
      var(--primary-text-color) 19%,
      var(--_lr-surface)
    );
    --_lr-group: color-mix(
      in srgb,
      var(--primary-text-color) 7%,
      var(--_lr-surface)
    );
    --_lr-hairline: color-mix(
      in srgb,
      var(--primary-text-color) 18%,
      transparent
    );
    /*
     * iOS fills are about twice as strong in dark mode (tertiary fill is 12%
     * light, 24% dark); at the light value a button sinks into a dark card.
     */
    --_lr-fill: color-mix(
      in srgb,
      var(--primary-text-color) 11%,
      var(--card-background-color, #1c1c1e)
    );
    --_lr-disabled-fill: color-mix(
      in srgb,
      var(--primary-text-color) 6%,
      var(--card-background-color, #1c1c1e)
    );
    --_lr-fill-pressed: color-mix(
      in srgb,
      var(--primary-text-color) 22%,
      var(--card-background-color, #1c1c1e)
    );
    --_lr-tint: var(--litter-robot-accent-color, #0091ff);
    --_lr-green: #30d158;
    --_lr-warning: #ff9230;
    --_lr-caution: #ffd600;
    --_lr-caution-fill: #ffd600;
    --_lr-error: #ff6165;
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
      --_lr-chevron-turn: none;
    }
  }
  @media (forced-colors: active) {
    ha-card {
      --_lr-stroke: 1px;
    }
  }
  @media (prefers-contrast: more) {
    ha-card,
    :host([data-dark]) ha-card {
      --_lr-stroke: 1px;
      --_lr-label-secondary: var(--primary-text-color);
      --_lr-label-tertiary: var(--primary-text-color);
      --_lr-hairline: color-mix(
        in srgb,
        var(--primary-text-color) 48%,
        transparent
      );
    }
    ha-card {
      --_lr-green: #008932;
      --_lr-caution-fill: #a16a00;
    }
    :host([data-dark]) ha-card {
      --_lr-tint: var(--litter-robot-accent-color, #5cb8ff);
      --_lr-green: #4ad968;
      --_lr-warning: #ffa056;
      --_lr-caution: #fedf43;
      --_lr-caution-fill: #fedf43;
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
    font-weight: var(--_lr-headline-weight);
    letter-spacing: -0.015em;
  }
  /* what a card says in place of its content when its device is not found */
  .missing p {
    margin: 0;
    padding: 16px;
    color: var(--_lr-label-secondary);
    font-size: 0.9375rem;
    line-height: 1.35;
  }
`;
