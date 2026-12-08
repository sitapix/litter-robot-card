import { css, type CSSResult } from 'lit';

/**
 * In WebKit versions without corner-shape, draw the surface and its outline
 * behind the content. Nine-slicing preserves the same continuous curve on a
 * square icon button and a wide card. Focus rings and dialogs remain unclipped.
 */
export function continuousCornerFallback(selector: CSSResult): CSSResult {
  return css`
    @supports (not (corner-shape: squircle)) and
      (-webkit-mask-box-image: url('') 40 fill / 20px stretch) {
      @media (forced-colors: none) {
        ${selector} {
          position: relative;
          isolation: isolate;
          background: transparent;
          border-color: transparent;
        }
        ${selector}::before, ${selector}::after {
          content: '';
          position: absolute;
          pointer-events: none;
          z-index: -1;
          -webkit-mask-box-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='88' height='88' viewBox='0 0 88 88'%3E%3Cpath d='M40 0h8C70.4 0 75.27 0 81.64 6.36S88 17.6 88 40v8c0 22.4 0 27.27-6.36 33.64S70.4 88 48 88h-8c-22.4 0-27.27 0-33.64-6.36S0 70.4 0 48v-8C0 17.6 0 12.73 6.36 6.36S17.6 0 40 0Z'/%3E%3C/svg%3E")
            40 fill / var(--litter-robot-curve) stretch;
        }
        ${selector}::before {
          inset: calc(0px - var(--litter-robot-stroke));
          background: var(--litter-robot-surface-edge);
        }
        ${selector}::after {
          inset: 0;
          -webkit-mask-box-image-width: calc(
            var(--litter-robot-curve) - var(--litter-robot-stroke)
          );
          background: var(--litter-robot-surface);
        }
      }
    }
  `;
}
