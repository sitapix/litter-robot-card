/**
 * Pulling a bottom sheet down: when a press becomes a pull, where the sheet
 * is drawn while it lasts, and whether it goes or springs back once let go.
 * Numbers in, numbers out: the sheet itself reads the page and moves.
 */

import { backCurve, type SpringCurve, thrownCurve } from '@common/popover';

/** How far a press goes, in px, before it says where it is going. */
const PRESS_SETTLES = 6;
/** How far back a pull's speed is read from, in ms. */
const SPEED_OVER = 100;
/** A click this soon after a pull ends, in ms, belongs to the pull. */
const PULL_CLICK_MS = 350;
// Let go, a pull goes if it is past half way, or will be: what its speed
// carries it on in this many ms is counted with how far it has come.
const LET_GO = { share: 0.5, ahead: 300 } as const;
/** Let go closer to its place than this, in px, a sheet is already there. */
const IN_PLACE = 1;

/** Where a press on a sheet came down. */
export interface PullPress {
  /** Where it came down, in px */
  x: number;
  y: number;

  /** Whether it came down on the title bar, which scrolls nothing */
  onTitleBar: boolean;

  /** How far the list under it is scrolled down, in px; 0 or less at its top */
  scrolled: number;

  /**
   * How far below its place the sheet stood when pressed, in px: more than 0
   * when it was caught on its way back
   */
  from: number;
}

/**
 * What a move does: the offset to draw the sheet at, in px below its place;
 * `wait` while the press is too short to say where it is going; `pass` when
 * the move is not the sheet's, so the list under it scrolls.
 */
type PullMove = number | 'wait' | 'pass';

/**
 * How a sheet let go `by` px below its place moves on: out of sight, or back
 * to its place. Let go within a pixel of its place, it has no curve: it is
 * already there.
 */
type PullEnd =
  | { goes: true; by: number; curve: SpringCurve }
  | { goes: false; by: number; curve: SpringCurve | undefined };

/**
 * A bottom sheet's pulls, one press at a time. A pull follows the finger
 * exactly. Let go, the sheet carries on at the finger's speed: out of sight
 * if it is past half way or soon would be, back to its place if not. It can
 * be caught again on its way back.
 */
export class SheetPull {
  private _press: PullPress | undefined;
  private _dragging = false;
  private _drawn = 0;
  private _trail: { y: number; time: number }[] = [];
  /** When the last pull ended, so the click it ends with can be dropped. */
  private _pulledAt = -Infinity;

  /** Whether a press is under way. */
  get pressed(): boolean {
    return this._press !== undefined;
  }

  /** Whether the sheet is following the press. */
  get dragging(): boolean {
    return this._dragging;
  }

  /** How far below its place the sheet is drawn, in px. */
  get drawn(): number {
    return this._drawn;
  }

  /**
   * Starts a press. A second finger or button while one is under way changes
   * nothing.
   * @param {PullPress} press - Where it came down, and where the sheet stood
   */
  begin(press: PullPress): void {
    if (this._press) return;
    this._trail = [];
    this._press = press;
    this._drawn = press.from;
  }

  /**
   * Follows the press. The first move far enough to say where it is going
   * decides: from the title bar, or with the list at its top, the sheet takes
   * it if it goes more down than across. Caught on its way back, the sheet
   * takes it at once.
   * @param {number} x - Where the press is, across, in px
   * @param {number} y - Where the press is, down, in px
   * @param {number} time - When, in ms
   * @returns {PullMove} Where to draw the sheet, or why not to
   */
  move(x: number, y: number, time: number): PullMove {
    const press = this._press;
    if (!press) return 'pass';
    const across = x - press.x;
    const down = y - press.y;
    if (!this._dragging) {
      if (Math.hypot(across, down) < PRESS_SETTLES && press.from === 0) {
        return 'wait';
      }
      const takes =
        press.from > 0 ||
        ((press.onTitleBar || press.scrolled <= 0) && down > Math.abs(across));
      if (!takes) {
        this._press = undefined;
        return 'pass';
      }
      this._dragging = true;
    }
    this._trail = [...this._trail, { y, time }].filter(
      (mark) => time - mark.time <= SPEED_OVER,
    );
    // it follows the finger exactly, and never rises past its place
    this._drawn = Math.max(0, press.from + down);
    return this._drawn;
  }

  /**
   * Ends the press. Lifted, a pull past half way goes, and so does a shorter
   * one flicked hard enough to get there; anything else springs back.
   * @param {boolean} lifted - True when the finger lifted, false when the browser took the press away
   * @param {number} height - The sheet's height, in px
   * @param {number} now - When, in ms, on the clock `claimsClick` is asked by
   * @returns {PullEnd | undefined} How the sheet moves on; nothing when the press never moved it
   */
  end(lifted: boolean, height: number, now: number): PullEnd | undefined {
    const press = this._press;
    const drew = this._dragging;
    this._press = undefined;
    this._dragging = false;
    if (drew) this._pulledAt = now;
    if (!press || (!drew && press.from === 0)) return undefined;

    const speed = this._speed();
    const by = this._drawn;
    if (
      lifted &&
      by > 0 &&
      by + speed * LET_GO.ahead >= height * LET_GO.share
    ) {
      // on out, setting off as fast as the finger was going
      return {
        goes: true,
        by,
        curve: thrownCurve(Math.max(1, height - by), speed),
      };
    }
    this._drawn = 0;
    return {
      goes: false,
      by,
      curve: by < IN_PLACE ? undefined : backCurve(by, speed),
    };
  }

  /**
   * Whether a click belongs to the pull that just ended. Letting go of a pull
   * is not a press: the click that follows it must not reach the button the
   * pull began on, nor count as a press outside. Only the first is claimed.
   * @param {number} now - When, in ms, on the clock `end` was told
   * @returns {boolean} True when the click should be swallowed
   */
  claimsClick(now: number): boolean {
    if (now - this._pulledAt > PULL_CLICK_MS) return false;
    this._pulledAt = -Infinity;
    return true;
  }

  /** How fast the finger was going down over its last moves, in px a ms. */
  private _speed(): number {
    const first = this._trail[0];
    const last = this._trail.at(-1);
    if (!first || !last || last.time === first.time) return 0;
    return (last.y - first.y) / (last.time - first.time);
  }
}
