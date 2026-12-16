/**
 * The cursor on a pet week's charts: which rolling page is on show, how long
 * it is, which day is selected and which is only previewed. Numbers and key
 * names in, the state to draw out: the element itself measures the tile,
 * holds the pointer and moves focus.
 */

import { DAY, type HistoryLength, pageEnd } from './day';

/** How wide both drawings are, in their own units. */
export const PLOT_WIDTH = 300;
// Reserve a narrow gutter for the first and last markers on a 30-day plot.
const GUTTER = 8;
/** How far a press goes across, in px, before it is a drag and not a tap. */
const TAP_SLACK = 3;

/**
 * How wide one day's slot is on a drawing.
 * @param {number} length - The number of days on the page
 * @returns {number} The slot's width, in the drawing's units
 */
export const slotStep = (length: number): number =>
  (PLOT_WIDTH - GUTTER * 2) / length;

/**
 * Where the middle of a day's slot is on a drawing.
 * @param {number} index - The day's place on the page, from 0
 * @param {number} length - The number of days on the page
 * @returns {number} The middle, in the drawing's units from its start
 */
export const slotMiddle = (index: number, length: number): number =>
  GUTTER + (index + 0.5) * slotStep(length);

/**
 * Which day's slot a point falls in: the very same slots as the two drawings.
 * A point in either gutter, or past an edge, takes the nearest day.
 * @param {number} fraction - How far across the tile, from 0 at its start to 1
 * @param {number} length - The number of days on the page
 * @returns {number} The day's place on the page, from 0
 */
export function slotAt(fraction: number, length: number): number {
  const slot = Math.floor((fraction * PLOT_WIDTH - GUTTER) / slotStep(length));
  return Math.max(0, Math.min(length - 1, slot));
}

/** Where a tile sits across the screen, and which way its days run. */
export interface TileSpan {
  /** The tile's left edge, in px */
  left: number;

  /** The tile's width, in px */
  width: number;

  /** Whether the days run right to left */
  rtl: boolean;
}

/** A pointer on the charts, reduced to numbers. */
export interface ChartPointer {
  /** Which pointer it is */
  id: number;

  /** Where it is across the screen, in px */
  x: number;

  /** The tile under it, when it is over one. Read on a press and a hover. */
  tile?: TileSpan | undefined;

  /** Whether it is a mouse with no button held */
  hover?: boolean;
}

/** What the charts draw. It keeps its identity until something changes. */
export interface WeekView {
  /** How many days the page holds */
  readonly length: HistoryLength;

  /** The page's exclusive end; nothing while it is the latest page */
  readonly before: number | undefined;

  /** The selected day, which stays until it is cleared */
  readonly day: number | undefined;

  /** The day under a hover or a drag, shown in place of the selected one */
  readonly preview: number | undefined;
}

/**
 * What a key did: `clear` when Escape cleared the shown day, so the key must
 * not reach the sheet and focus goes back to the charts; `step` when it moved
 * the selection; nothing when the key is not the cursor's.
 */
export type KeyTaken = 'clear' | 'step' | undefined;

/**
 * One pet's week cursor, shared by both of its charts. A drag keeps to the
 * tile it began on, even when it leaves that tile, and selects the day it
 * ends on. A tap selects the pressed day, or clears it when it was selected
 * already. A mouse previews the day it is over until a day is selected.
 */
export class WeekCursor {
  private _view: WeekView = Object.freeze({
    length: 7,
    before: undefined,
    day: undefined,
    preview: undefined,
  });
  private _drag:
    | undefined
    | { id: number; tile: TileSpan; x: number; start: number; moved: boolean };

  /** The state to draw. */
  get view(): WeekView {
    return this._view;
  }

  /**
   * The exclusive end of the page on show: today while it is the latest page.
   * @param {number} today - Today, from `calendarDay`
   * @returns {number} The day after the page's last
   */
  end(today: number): number {
    return this._view.before ?? today;
  }

  /**
   * Where the shown day sits on the page: the previewed day, or the selected.
   * @param {number[]} days - The days on the page
   * @returns {number} Its place from 0, or -1 when the whole page is shown
   */
  index(days: number[]): number {
    const shown = this._view.preview ?? this._view.day;
    return shown === undefined ? -1 : days.indexOf(shown);
  }

  /**
   * Starts a press on a tile and previews the pressed day.
   * @param {ChartPointer} pointer - The pointer, with the tile it came down on
   * @param {number[]} days - The days on the page
   * @returns {boolean} True when the press is taken, so the element holds the pointer
   */
  press(pointer: ChartPointer, days: number[]): boolean {
    const { id, x, tile } = pointer;
    if (!tile) return false;
    const start = dayAt(x, tile, days);
    this._drag = { id, tile, x, start, moved: false };
    this._set({ preview: start });
    return true;
  }

  /**
   * Follows a pointer. A press that has gone far enough is a drag, and
   * previews the day it is over on the tile it began on. With no press, a
   * hovering mouse previews the day under it unless a day on the page is
   * selected.
   * @param {ChartPointer} pointer - The pointer, with the tile under a hover
   * @param {number[]} days - The days on the page
   */
  move(pointer: ChartPointer, days: number[]): void {
    const drag = this._drag;
    if (!drag) {
      const { day } = this._view;
      const pinned = day !== undefined && days.includes(day);
      if (pinned || !pointer.hover) return;
      const { tile } = pointer;
      this._set({ preview: tile ? dayAt(pointer.x, tile, days) : undefined });
      return;
    }
    if (drag.id !== pointer.id) return;
    if (Math.abs(pointer.x - drag.x) > TAP_SLACK) drag.moved = true;
    if (drag.moved) this._set({ preview: dayAt(pointer.x, drag.tile, days) });
  }

  /**
   * Ends a press. A drag selects the day it ends on. A tap selects the
   * pressed day, or clears it when it was the selected day.
   * @param {ChartPointer} pointer - The pointer that lifted
   * @param {number[]} days - The days on the page
   */
  release(pointer: ChartPointer, days: number[]): void {
    const drag = this._drag;
    if (drag?.id !== pointer.id) return;
    if (drag.moved) this._select(dayAt(pointer.x, drag.tile, days));
    else this._select(drag.start === this._view.day ? undefined : drag.start);
  }

  /** A pointer left the charts: its hover preview goes, a drag carries on. */
  leave(): void {
    if (!this._drag) this._set({ preview: undefined });
  }

  /** The browser took the press away: nothing is selected by it. */
  cancel(): void {
    this._drag = undefined;
    this._set({ preview: undefined });
  }

  /**
   * Moves the selection by a key, from the shown day. Arrows step a day and
   * stop at the page's last; stepping back from the first day shows the whole
   * page again. Home shows the whole page, End selects the last day. Escape
   * clears a shown day, and is left alone when there is none.
   * @param {string} key - The key's name, as `KeyboardEvent.key` has it
   * @param {number[]} days - The days on the page
   * @param {boolean} rtl - Whether the days run right to left
   * @returns {KeyTaken} What the key did
   */
  key(key: string, days: number[], rtl: boolean): KeyTaken {
    const index = this.index(days);
    let next = index;
    switch (key) {
      case 'Escape':
        if (index < 0) return undefined;
        this._select();
        return 'clear';
      case 'Home':
        next = -1;
        break;
      case 'End':
        next = days.length - 1;
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        next += (key === 'ArrowRight') === !rtl ? 1 : -1;
        break;
      case 'ArrowUp':
        next++;
        break;
      case 'ArrowDown':
        next--;
        break;
      default:
        return undefined;
    }
    this._select(days[Math.max(-1, Math.min(next, days.length - 1))]);
    return 'step';
  }

  /**
   * Turns to the page before or after, and clears the selected day. A page
   * never ends after today.
   * @param {-1 | 1} by - Back a page, or on a page
   * @param {number} today - Today, from `calendarDay`
   */
  turn(by: -1 | 1, today: number): void {
    this._navigate(this.end(today) + by * this._view.length * DAY, today);
  }

  /**
   * Changes how many days a page holds, and turns to the page of that length
   * that holds the selected day, or else the last day that was on show.
   * Asking for the length already on show clears the selected day.
   * @param {HistoryLength} length - How many days a page holds
   * @param {number} today - Today, from `calendarDay`
   */
  range(length: HistoryLength, today: number): void {
    const { day } = this._view;
    if (length === this._view.length) {
      this._select();
      return;
    }
    const anchor = day ?? this.end(today) - DAY;
    this._set({ length });
    this._navigate(pageEnd(today, length, anchor), today, day);
  }

  /**
   * Selects a day picked from the calendar, turning to its page when it is
   * not on show. No day clears the selection. Today, a later day or no real
   * day changes nothing.
   * @param {number | undefined} day - The picked day; nothing when the field was emptied
   * @param {number} today - Today, from `calendarDay`
   */
  pick(day: number | undefined, today: number): void {
    if (day === undefined) this._select();
    if (day === undefined || !Number.isFinite(day) || day >= today) return;
    const { length } = this._view;
    const end = this.end(today);
    const inside = day < end && day >= end - length * DAY;
    this._navigate(inside ? end : pageEnd(today, length, day), today, day);
  }

  /** Clears the selected day, and any press or preview with it. */
  clear(): void {
    this._select();
  }

  private _navigate(before: number, today: number, day?: number) {
    this._set({ before: before >= today ? undefined : before });
    this._select(day);
  }

  /** Any change of selection ends the press and the preview under way. */
  private _select(day?: number) {
    this._drag = undefined;
    this._set({ preview: undefined, day });
  }

  private _set(patch: Partial<WeekView>) {
    const next = { ...this._view, ...patch };
    const keys = Object.keys(next) as (keyof WeekView)[];
    if (keys.some((key) => next[key] !== this._view[key])) {
      this._view = Object.freeze(next);
    }
  }
}

function dayAt(x: number, tile: TileSpan, days: number[]): number {
  const fraction = (x - tile.left) / tile.width;
  return days[slotAt(tile.rtl ? 1 - fraction : fraction, days.length)]!;
}
