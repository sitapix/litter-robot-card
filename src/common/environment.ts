/**
 * What the browser can do and what the viewer asked of it, for the places
 * the card also runs without a browser: tests, and server rendering.
 */

/** A phone in either orientation, independent of the dashboard column width. */
export const phoneScreen = (): MediaQueryList | undefined =>
  typeof matchMedia === 'function'
    ? matchMedia('(width < 540px), (height < 440px)')
    : undefined;

/**
 * The viewer's wish for less motion.
 * @returns {MediaQueryList | undefined} The query, to read or to listen to;
 * nothing where media queries are not to be had
 */
export const reducedMotion = (): MediaQueryList | undefined =>
  typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : undefined;

/**
 * Watches elements for a change of size.
 * @param {Element[]} elements - What to watch
 * @param {() => void} resized - Called when any of them changes size
 * @returns {ResizeObserver | undefined} The observer, to disconnect; nothing
 * where sizes cannot be watched
 */
export const observeResize = (
  elements: readonly Element[],
  resized: () => void,
): ResizeObserver | undefined => {
  if (typeof ResizeObserver === 'undefined') return undefined;
  const observer = new ResizeObserver(resized);
  for (const element of elements) observer.observe(element);
  return observer;
};
