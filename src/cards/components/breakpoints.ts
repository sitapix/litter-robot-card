import { unsafeCSS } from 'lit';

/**
 * The card widths at which its layout changes. A container condition cannot
 * read a custom property, and the card and its levels sit in different shadow
 * roots, so the widths they must agree on are shared here.
 */
const ROOMY_PX = 336;
const WIDE_PX = 680;

/** Room for a large picture beside the name: `@container (min-width: …)`. */
export const ROOMY = unsafeCSS(`${ROOMY_PX}px`);

/** The widest card without that room: `@container (max-width: …)`. */
export const BELOW_ROOMY = unsafeCSS(`${ROOMY_PX - 1}px`);

/** Room for two halves, and for both levels on one line. */
export const WIDE = unsafeCSS(`${WIDE_PX}px`);
