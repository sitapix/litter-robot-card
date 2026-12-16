import { continuousCornerFallback } from '@cards/components/continuous-corners';
import { css } from 'lit';

export const designTokens = css`
  ha-card,
  .editor {
    /* Darker accents keep text legible on white and on the grey button fill. */
    --_lr-tint: var(--litter-robot-accent-color, #005cc8);
    --_lr-prominent: var(--litter-robot-accent-color, #1e6ef4);
    --_lr-on-prominent: var(--litter-robot-on-accent-color, #fff);
    /*
     * Three colours of text. Primary, the theme's own, is what is read first:
     * a name, a reading, a row's label. Secondary explains it: a caption, a
     * level's label, a status with nothing to act on. Tertiary is for marks
     * only, a chevron or a dash, and is never a word.
     */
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
    /*
     * Reserve this lower contrast for a status that needs no action.
     * It reaches about 2.5:1 on either surface and switches to the full
     * text colour when the viewer asks for more contrast.
     */
    --_lr-label-quiet: color-mix(
      in srgb,
      var(--primary-text-color) 42%,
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
    --_lr-divider: 0.5px solid var(--_lr-hairline);
    /* One target for buttons, the space they reserve and extended hit areas. */
    --_lr-target: 44px;
    /* Green is a fill for healthy levels and switches that are on. */
    --_lr-visits: #00766d;
    --_lr-weight-line: #0667f9;
    --_lr-visit-bar: #cf6500;
    --_lr-green: #34c759;
    --_lr-knob: #fff;
    --_lr-warning: #c55300;
    /* The yellow fill needs a darker shade for text on light cards. */
    --_lr-caution: #a16a00;
    --_lr-caution-fill: #ffcc00;
    --_lr-error: #e9152d;
    --_lr-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    --_lr-release: 0.25s ease-out;
    --_lr-chevron-turn: none;
    /* content that replaces other content arrives; it does not pop */
    --_lr-arrive: 0.22s;
    /* a pressed fill darkens on a light card and lifts on a dark one */
    --_lr-press-filter: brightness(0.9);
    /* Each type size is named for the text it sets. */
    /* a word beside a reading, initials in a badge */
    --_lr-type-caption: 0.75rem;
    /* a note under something: advice, an error, a row's second line */
    --_lr-type-footnote: 0.8125rem;
    /* the card's working size: labels, list rows, buttons, a status */
    --_lr-type-subhead: 0.9375rem;
    /* a setting's row in the controls, and what a field holds */
    --_lr-type-callout: 1rem;
    /* a row that opens something, and a compact card's name */
    --_lr-type-body: 1.0625rem;
    /* the card's name, and a reading beside its label */
    --_lr-type-title: 1.25rem;
    /* The largest size that fits two readings across a phone. */
    --_lr-type-display: 1.375rem;
    /* one line in a box of its own height: a figure, a label over a bar, initials */
    --_lr-leading-solid: 1;
    /* names and large figures, which are set close */
    --_lr-leading-title: 1.25;
    /* everything read as text, whether one line or several */
    --_lr-leading-text: 1.35;
    /* what is read, as written */
    --_lr-weight-regular: 400;
    /* large figures, which read thin at regular and heavy at semibold */
    --_lr-weight-medium: 500;
    /* what names a thing or acts: a pet's name, a button, a section's title */
    --_lr-weight-semibold: 600;
    /* card and panel titles and the activity row */
    --_lr-weight-bold: 700;
    /*
     * The spacing scale. How far apart two things are says how closely they
     * belong together, so every gap is one of these steps, named for the
     * relation it marks. Each step is clearly wider than the one before, and
     * nothing inside a card is further apart than the card's own edge inset.
     */
    /* a caption under its line, a bar under its reading */
    --_lr-space-hair: 2px;
    /* two lines of one thing: a name and its status, a symbol and its word */
    --_lr-space-pair: 4px;
    /* parts of one item: a label beside its reading, two buttons of one group; also
       the least that keeps two separate things apart */
    --_lr-space-part: 8px;
    /* like items in one group: one level and the next, a row's two ends */
    --_lr-space-item: 12px;
    /* one group and the next: the name, then the levels; and the edge inset
       of a compact surface (a narrow card, the compact card, a list) */
    --_lr-space-group: 16px;
    /* the full card's edge inset, and the space round a band of its own */
    --_lr-space-edge: 24px;
    /* two columns of rows side by side, far enough to read as two lists */
    --_lr-space-gutter: 32px;
    /* The full face and the activity panel can widen this shared inset. */
    --_lr-inset: var(--_lr-space-group);
    --_lr-cue: var(--_lr-type-subhead);
    /* what a card says under its name: a caption to the name, the size of the
       labels under it, so the name alone leads */
    --_lr-status-size: var(--_lr-type-subhead);
    --ha-card-border-radius: var(--litter-robot-card-radius, 24px);
    /* Add an outline only for increased contrast and forced colours. */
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
    font-family: system-ui, sans-serif;
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  :host([data-dark]) ha-card,
  .editor[data-dark] {
    color-scheme: dark;
    /*
     * The label colours are set by contrast, not by one share for both themes:
     * light text on a dark card reads stronger than the same share of dark
     * text on a light one, so the dark card takes less of it. Secondary stays
     * near 6:1 (never under 4.5:1), tertiary over 3:1.
     */
    --_lr-label-secondary: color-mix(
      in srgb,
      var(--primary-text-color) 60%,
      transparent
    );
    --_lr-label-tertiary: color-mix(
      in srgb,
      var(--primary-text-color) 45%,
      transparent
    );
    --_lr-label-quiet: color-mix(
      in srgb,
      var(--primary-text-color) 30%,
      transparent
    );
    --_lr-press-filter: brightness(1.35);
    /*
     * Dark glass is as light as the action buttons' fill, so the disc sits with
     * them instead of outshining the title. Its rim catches the light: a thin
     * bright edge, strongest at the top-left and faintly echoed bottom-right.
     */
    --_lr-glass-edge: 8%;
    --_lr-glass-rim:
      inset 0.5px 1px 0.5px -0.5px rgb(255 255 255 / 22%),
      inset -0.5px -1px 0.5px -0.5px rgb(255 255 255 / 9%);
    --_lr-glass: color-mix(
      in srgb,
      var(--primary-text-color) 11%,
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
    /* Increase the fill contrast so buttons stand out on a dark card. */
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
    --_lr-visits: #59d8c5;
    --_lr-weight-line: #187bff;
    --_lr-visit-bar: #ffa619;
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
  @media (prefers-reduced-motion: no-preference) {
    ha-card,
    .editor {
      --_lr-chevron-turn: rotate 0.25s var(--_lr-ease);
    }
  }
  @media (forced-colors: active) {
    ha-card {
      --_lr-stroke: 1px;
    }
  }
  @media (prefers-contrast: more) {
    ha-card,
    .editor,
    :host([data-dark]) ha-card,
    .editor[data-dark] {
      --_lr-stroke: 1px;
      --_lr-label-secondary: var(--primary-text-color);
      --_lr-label-tertiary: var(--primary-text-color);
      --_lr-label-quiet: var(--primary-text-color);
      --_lr-hairline: color-mix(
        in srgb,
        var(--primary-text-color) 48%,
        transparent
      );
    }
    ha-card,
    .editor {
      --_lr-green: #008932;
      --_lr-caution-fill: #a16a00;
    }
    :host([data-dark]) ha-card,
    .editor[data-dark] {
      --_lr-tint: var(--litter-robot-accent-color, #5cb8ff);
      --_lr-green: #4ad968;
      --_lr-warning: #ffa056;
      --_lr-caution: #fedf43;
      --_lr-caution-fill: #fedf43;
    }
  }
`;

export const cardTitleStyles = css`
  .card-title {
    font-size: var(--_lr-type-title);
    line-height: var(--_lr-leading-title);
    margin: 0;
    overflow-wrap: anywhere;
    font-weight: var(--_lr-weight-bold);
    letter-spacing: -0.015em;
  }
  /* what a card says in place of its content when its device is not found */
  .missing p {
    margin: 0;
    padding: var(--_lr-space-group);
    color: var(--_lr-label-secondary);
    font-size: var(--_lr-type-subhead);
    line-height: var(--_lr-leading-text);
  }
`;
