import { css, unsafeCSS, type CSSResult } from 'lit';

/**
 * Declarations that strip a native `<button>` down to its content, so it can
 * be styled as a row, a chip or a pill. Interpolate first in a rule and put
 * the rule's own declarations after it.
 */
export const buttonReset = css`
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  /* no double-tap wait and no grey flash: the control draws its own press */
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
`;

/**
 * Press feedback for text-like controls, the way iOS dims a text button: the
 * dim lands the instant the finger does and eases back on release. Use as
 * `.thing { \${pressDim} }` with `.thing:active { \${pressDimActive} }`.
 */
export const pressDim = css`
  transition: opacity 0.25s ease-out;
`;

export const pressDimActive = css`
  opacity: 0.45;
  transition: none;
`;

/**
 * The pressed and focused looks of text-like controls that carry
 * `pressDim`, so every one of them dims and rings alike.
 * @param {string[]} selectors - The controls
 * @param {boolean} inset - Draws the ring inside the control, for one that
 * runs to the edge of what clips it
 * @returns {CSSResult} The two rules
 */
export const pressStates = (selectors: string[], inset = false): CSSResult => {
  const when = (state: string) =>
    unsafeCSS(selectors.map((selector) => `${selector}:${state}`).join(', '));
  return css`
    ${when('active')} {
      ${pressDimActive}
    }
    ${when('focus-visible')} {
      ${focusRing}
      ${
        inset
          ? css`
              outline-offset: -2px;
            `
          : css``
      }
    }
  `;
};

/**
 * Press feedback for rows and filled controls, the way an iOS list row
 * highlights: the pressed look lands with the finger and fades out on
 * release. Put `\${pressRelease}` on the element whose background or filter
 * changes, and `\${pressReleaseActive}` beside the pressed declarations.
 */
export const pressRelease = css`
  transition:
    background-color 0.25s ease-out,
    filter 0.25s ease-out;
`;

export const pressReleaseActive = css`
  transition: none;
`;

/**
 * Grows a short text control's hit area to 44px in both directions without
 * moving the layout: however small the text is set, the area is measured
 * from the control's own size, so it never falls short. The control must be
 * positioned, and must not clip its overflow on the block axis.
 */
export const hitPadding = css`
  content: '';
  position: absolute;
  inset-block: min(0px, (100% - 44px) / 2);
  inset-inline: min(-4px, (100% - 44px) / 2);
`;

/** The keyboard focus ring shared by every control on the card. */
export const focusRing = css`
  outline: 2px solid var(--litter-robot-tint);
  outline-offset: 2px;
`;

/**
 * A disclosure chevron: it points the way the text reads while closed and
 * turns down when open, the same on every row that opens.
 * @param {string} closed - Selector of the chevron
 * @param {string} open - Selector of the chevron while its row is open
 * @returns {CSSResult} The rules that turn it
 */
export const disclosureChevron = (
  closed: string,
  open: string,
): CSSResult => css`
  ${unsafeCSS(closed)} {
    transition: var(--litter-robot-chevron-turn);
  }
  ${unsafeCSS(closed)}:dir(rtl) {
    scale: -1 1;
  }
  ${unsafeCSS(open)} {
    rotate: 90deg;
  }
  /* mirrored, a quarter turn the other way still ends pointing down */
  ${unsafeCSS(open)}:dir(rtl) {
    rotate: -90deg;
  }
`;

/**
 * Declarations that strip a `<summary>` of its marker and its tap flash,
 * so it can be drawn as a row that opens. Its marker in WebKit needs
 * `summaryMarkerReset` as well.
 */
export const summaryReset = css`
  list-style: none;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
`;

/** Hides WebKit's own disclosure triangle, and turns the row's chevron. */
export const summaryChevron = css`
  summary::-webkit-details-marker {
    display: none;
  }
  ${disclosureChevron('summary > svg', 'details[open] > summary > svg')}
`;

/**
 * Declarations for a ring that turns while something is on its way. The rule
 * adds the ring's own border, and its stylesheet `spinKeyframes`.
 * @param {number} size - The ring's width and height, in px
 * @param {number} seconds - How long one turn takes
 * @returns {CSSResult} The declarations
 */
export const spinnerRing = (size: number, seconds: number): CSSResult => css`
  box-sizing: border-box;
  width: ${size}px;
  height: ${size}px;
  border-radius: 50%;
  animation: litter-robot-spin ${seconds}s linear infinite;
`;

export const spinKeyframes = css`
  @keyframes litter-robot-spin {
    to {
      rotate: 1turn;
    }
  }
`;
