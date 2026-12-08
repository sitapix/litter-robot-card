/**
 * Where a popover stands, and how a bottom sheet moves once a finger lets it
 * go. Pure arithmetic: nothing here touches the page.
 */

type Side = 'below' | 'above' | 'left' | 'right';

/** The viewport box of what a popover opened from. */
type AnchorRect = Pick<
  DOMRect,
  'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'
>;

interface PopoverRequest {
  /** The pressed element's viewport box */
  anchor: AnchorRect | null | undefined;

  /** The popover's size, in px */
  width: number;
  height: number;

  /** The viewport's size, in px */
  vw: number;
  vh: number;
}

interface Placement {
  /**
   * The side of the anchor the popover stands on; `gone` when the anchor has
   * scrolled off screen, `sheet` when no side has room.
   */
  side: Side | 'gone' | 'sheet';
  left: number;
  top: number;

  /** The most height it may take where it stands; taller content scrolls */
  maxHeight: number;
}

const ORDER: readonly Side[] = ['below', 'above', 'left', 'right'];

/** Space between the anchor and the popover, in px. */
const GAP = 8;
/** Space kept clear at the viewport's edges, in px. */
const EDGE = 12;
/** The least height worth shortening a popover to, in px. */
const MINIMUM = 240;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/**
 * Places a popover below, above, left or right of what it opened from: the
 * first side where all of it fits; else the side with the most room,
 * shortened to fit; else centred at the foot of the screen.
 *
 * @param {PopoverRequest} request - The anchor, the popover and the viewport
 * @returns {Placement} Where the popover goes
 */
export function placePopover({
  anchor,
  width,
  height,
  vw,
  vh,
}: PopoverRequest): Placement {
  const tall = vh - 2 * EDGE;
  // with nowhere to stand, it sits centred at the foot of the screen
  const atFoot = (side: 'gone' | 'sheet'): Placement => ({
    side,
    left: (vw - width) / 2,
    top: Math.max(EDGE, vh - Math.min(height, tall) - EDGE),
    maxHeight: tall,
  });
  if (
    !anchor ||
    anchor.bottom < 0 ||
    anchor.top > vh ||
    anchor.right < 0 ||
    anchor.left > vw
  ) {
    return atFoot(anchor ? 'gone' : 'sheet');
  }

  const space: Record<Side, number> = {
    right: vw - anchor.right - GAP - EDGE,
    left: anchor.left - GAP - EDGE,
    below: vh - anchor.bottom - GAP - EDGE,
    above: anchor.top - GAP - EDGE,
  };
  const wide = vw - 2 * EDGE;
  const vertical = (side: Side) => side === 'below' || side === 'above';
  const room = (side: Side) => {
    if (vertical(side)) return width <= wide ? space[side] : 0;
    return space[side] >= width ? tall : 0;
  };

  const side =
    ORDER.find((candidate) =>
      vertical(candidate)
        ? width <= wide && space[candidate] >= height
        : space[candidate] >= width && height <= tall,
    ) ??
    ORDER.filter((candidate) => room(candidate) >= MINIMUM).sort(
      (a, b) => room(b) - room(a),
    )[0];
  if (!side) return atFoot('sheet');

  const maxHeight = Math.min(tall, room(side));
  const shown = Math.min(height, maxHeight);
  if (vertical(side)) {
    // it hangs from the anchor's own EDGE where it can, as a menu does
    const left = clamp(anchor.right - width, EDGE, vw - width - EDGE);
    return {
      side,
      left,
      top: side === 'below' ? anchor.bottom + GAP : anchor.top - GAP - shown,
      maxHeight,
    };
  }
  const middle = anchor.top + anchor.height / 2;
  return {
    side,
    left: side === 'right' ? anchor.right + GAP : anchor.left - GAP - width,
    top: clamp(middle - shown / 2, EDGE, vh - shown - EDGE),
    maxHeight,
  };
}

/**
 * Whether a screen is small enough that a popover should come up from the
 * foot as a sheet instead: a phone, held either way up.
 *
 * @param {number} vw - The viewport's width, in px
 * @param {number} vh - The viewport's height, in px
 * @returns {boolean} True on a phone-sized screen
 */
export const isCompact = (vw: number, vh: number): boolean =>
  vw <= 539 || vh <= 439;

// Let go, a pull goes if it is past half way, or will be: what its speed
// carries it on in this many ms is counted with how far it has come.
const LET_GO = { share: 0.5, ahead: 300 } as const;

/**
 * Whether a sheet let go part-way down goes on out, or back to its place.
 *
 * @param {number} travel - How far it has been pulled down, in px
 * @param {number} height - The sheet's height, in px
 * @param {number} speed - How fast it was going down when let go, in px a ms
 * @returns {boolean} True when it should go on out
 */
export const letsGo = (travel: number, height: number, speed: number) =>
  travel > 0 && travel + speed * LET_GO.ahead >= height * LET_GO.share;

/** A spring read off as points of a CSS `linear()` easing, and how long it runs. */
export interface SpringCurve {
  points: number[];
  ms: number;
}

// Read every `step` ms until within `gone` px of the end, for at most `most` ms.
const CURVE = { gone: 1, step: 8, places: 4, most: 1000 } as const;
const MS = 1000;

/**
 * How a spring moves `distance` px, setting off at `speed` px a ms toward its
 * end (or away from it, below 0), so a sheet carries on from the finger at the
 * speed it had.
 *
 * @param {number} distance - How far it has to go, in px
 * @param {number} pace - The spring's natural frequency, in radians a second
 * @param {number} damping - Its damping ratio; 1 never overshoots
 * @param {number} speed - How fast it sets off, in px a ms
 * @returns {SpringCurve} Where it is every 8 ms, from 0 to 1, and its length
 */
function springCurve(
  distance: number,
  pace: number,
  damping: number,
  speed = 0,
): SpringCurve {
  const decay = damping * pace;
  const ringing = pace * Math.sqrt(Math.max(0, 1 - damping * damping));
  // how fast it sets off, in shares of its distance a second
  const start = distance > 0 ? (speed * MS) / distance : 0;
  const left = (t: number) =>
    ringing > 0
      ? Math.exp(-decay * t) *
        (Math.cos(ringing * t) +
          ((decay - start) / ringing) * Math.sin(ringing * t))
      : (1 + (pace - start) * t) * Math.exp(-pace * t);
  const at = (ms: number) => 1 - left(ms / MS);
  const points = [0];
  let ms = 0;
  let now = at(ms);
  while (ms < CURVE.most && Math.abs(1 - now) * distance > CURVE.gone) {
    ms += CURVE.step;
    now = at(ms);
    points.push(Number(now.toFixed(CURVE.places)));
  }
  points[points.length - 1] = 1;
  return { points, ms: Math.max(ms, CURVE.step) };
}

// Thrown out, it is firmly damped when let go slowly and looser when flung,
// so thrown hard it is out of sight in half the time.
const THROWN = {
  pace: 17.3,
  firm: 0.98,
  loose: 0.79,
  slow: 1,
  fast: 1.5,
} as const;

/**
 * How a sheet let go on its way out goes the rest of the way.
 *
 * @param {number} left - How far it is from out of sight, in px
 * @param {number} speed - How fast it was going down, in px a ms
 * @returns {SpringCurve} Its curve
 */
export function thrownCurve(left: number, speed: number): SpringCurve {
  const share = clamp(
    (speed - THROWN.slow) / (THROWN.fast - THROWN.slow),
    0,
    1,
  );
  return springCurve(
    left,
    THROWN.pace,
    THROWN.firm + (THROWN.loose - THROWN.firm) * share,
    Math.max(0, speed),
  );
}

// Let go short of going, it springs back with no overshoot. Still moving
// down, it carries on a little before it turns.
const BACK = { pace: 18.4, damping: 1 } as const;

/**
 * How a sheet let go short of going springs back up to its place.
 *
 * @param {number} by - How far below its place it is, in px
 * @param {number} speed - How fast it was going down, in px a ms
 * @returns {SpringCurve} Its curve
 */
export const backCurve = (by: number, speed = 0): SpringCurve =>
  springCurve(by, BACK.pace, BACK.damping, -speed);

// A popover opens out of what it came from on a spring that lands a little
// past full size and settles.
const OPENING = { pace: 20.6, damping: 0.79 } as const;

/**
 * The spring a popover opens on.
 *
 * @returns {SpringCurve} Its curve
 */
export const openingCurve = (): SpringCurve =>
  springCurve(400, OPENING.pace, OPENING.damping);
