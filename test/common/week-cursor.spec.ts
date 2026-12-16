import { DAY } from '@common/day';
import {
  type ChartPointer,
  PLOT_WIDTH,
  slotAt,
  slotMiddle,
  slotStep,
  type TileSpan,
  WeekCursor,
} from '@common/week-cursor';
import { describe, expect, it } from 'vitest';

/** Today, as `calendarDay` labels it: a UTC midnight. */
const TODAY = Date.UTC(2026, 5, 20);
/** The day this many days before today. */
const ago = (days: number) => TODAY - days * DAY;
/** The days on the page that ends before `before`. */
const page = (length = 7, before = TODAY) =>
  Array.from({ length }, (_, i) => before - (length - i) * DAY);
/** The latest week: `WEEK[6]` is yesterday. */
const WEEK = page();

/** A tile 300 px wide from x = 100, so a week's days are 284 / 7 px apart. */
const TILE: TileSpan = { left: 100, width: 300, rtl: false };
/** The middle of a day's slot on that tile, in px across the screen. */
const over = (index: number, length = 7) =>
  TILE.left + slotMiddle(index, length);
const at = (x: number, more: Partial<ChartPointer> = {}): ChartPointer => ({
  id: 1,
  x,
  ...more,
});
const press = (x: number, tile = TILE) => at(x, { tile });
const hover = (x: number, tile?: TileSpan) => at(x, { tile, hover: true });

/** A cursor with this day of the latest week selected by a tap. */
const selected = (index: number): WeekCursor => {
  const cursor = new WeekCursor();
  cursor.press(press(over(index)), WEEK);
  cursor.release(at(over(index)), WEEK);
  return cursor;
};

describe('week-cursor.ts', () => {
  describe('the slots', () => {
    it('gives each day an equal slot between two 8-unit gutters', () => {
      expect(slotStep(7) * 7).to.equal(PLOT_WIDTH - 16);
      expect(slotMiddle(0, 7)).to.equal(8 + slotStep(7) / 2);
      for (const length of [7, 30]) {
        for (let i = 0; i < length; i++) {
          expect(slotAt(slotMiddle(i, length) / PLOT_WIDTH, length)).to.equal(
            i,
          );
        }
      }
    });

    it('takes the nearest day in a gutter or past an edge', () => {
      expect(slotAt(0, 7)).to.equal(0);
      expect(slotAt(-0.4, 7)).to.equal(0);
      expect(slotAt(1, 7)).to.equal(6);
      expect(slotAt(1.6, 30)).to.equal(29);
    });
  });

  describe('at first', () => {
    it('shows the latest seven days with no day selected', () => {
      const cursor = new WeekCursor();
      expect(cursor.view).to.deep.equal({
        length: 7,
        before: undefined,
        day: undefined,
        preview: undefined,
      });
      expect(cursor.end(TODAY)).to.equal(TODAY);
      expect(cursor.index(WEEK)).to.equal(-1);
    });
  });

  describe('a drag', () => {
    it('previews each day it crosses and selects the last', () => {
      const cursor = new WeekCursor();
      expect(cursor.press(press(over(1)), WEEK)).to.be.true;
      expect(cursor.view.preview).to.equal(WEEK[1]);
      cursor.move(at(over(3)), WEEK);
      expect(cursor.view).to.include({ preview: WEEK[3], day: undefined });
      expect(cursor.index(WEEK)).to.equal(3);
      cursor.move(at(over(5)), WEEK);
      cursor.release(at(over(4)), WEEK);
      expect(cursor.view).to.include({ day: WEEK[4], preview: undefined });
      expect(cursor.index(WEEK)).to.equal(4);
    });

    it('keeps to the tile it began on, and stops at its first and last day', () => {
      const cursor = new WeekCursor();
      cursor.press(press(over(2)), WEEK);
      // another tile under the pointer is not read while the press lasts
      cursor.move(at(900, { tile: { ...TILE, left: 850 } }), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[6]);
      cursor.move(at(-40), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[0]);
      cursor.release(at(-40), WEEK);
      expect(cursor.view.day).to.equal(WEEK[0]);
    });

    it('replaces the selected day, even when it ends on that day', () => {
      const cursor = selected(2);
      cursor.press(press(over(5)), WEEK);
      cursor.move(at(over(2)), WEEK);
      cursor.release(at(over(2)), WEEK);
      expect(cursor.view.day).to.equal(WEEK[2]);
    });

    it('is not a drag until it has gone more than 3 px across', () => {
      const cursor = new WeekCursor();
      // 2 px short of the next day's slot
      const x = TILE.left + 8 + slotStep(7) * 3 - 2;
      cursor.press(press(x), WEEK);
      cursor.move(at(x + 3), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[2]);
      cursor.move(at(x + 4), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[3]);
      // once a drag, it stays one however close it comes back
      cursor.move(at(x), WEEK);
      cursor.release(at(x), WEEK);
      const again = selected(2);
      again.press(press(x), WEEK);
      again.move(at(x + 4), WEEK);
      again.release(at(x), WEEK);
      expect(again.view.day).to.equal(WEEK[2]);
    });

    it('ignores every other pointer while it lasts', () => {
      const cursor = new WeekCursor();
      cursor.press(press(over(1)), WEEK);
      cursor.move(at(over(5), { id: 2 }), WEEK);
      cursor.move(at(over(5), { id: 2, tile: TILE, hover: true }), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[1]);
      cursor.release(at(over(5), { id: 2 }), WEEK);
      expect(cursor.view).to.include({ day: undefined, preview: WEEK[1] });
      cursor.leave();
      expect(cursor.view.preview).to.equal(WEEK[1]);
    });

    it('does not start off a tile', () => {
      const cursor = new WeekCursor();
      const before = cursor.view;
      expect(cursor.press(at(over(1)), WEEK)).to.be.false;
      cursor.move(at(over(4)), WEEK);
      cursor.release(at(over(4)), WEEK);
      expect(cursor.view).to.equal(before);
    });
  });

  describe('a tap', () => {
    it('selects the pressed day', () => {
      const cursor = new WeekCursor();
      cursor.press(press(over(3)), WEEK);
      cursor.release(at(over(3)), WEEK);
      expect(cursor.view).to.include({ day: WEEK[3], preview: undefined });
    });

    it('clears the pressed day when it was selected already', () => {
      const cursor = selected(3);
      cursor.press(press(over(3)), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[3]);
      cursor.release(at(over(3)), WEEK);
      expect(cursor.view).to.include({ day: undefined, preview: undefined });
    });

    it('moves the selection to another pressed day', () => {
      const cursor = selected(3);
      cursor.press(press(over(5)), WEEK);
      cursor.release(at(over(5) + 3), WEEK);
      expect(cursor.view.day).to.equal(WEEK[5]);
    });
  });

  describe('a hover', () => {
    it('previews the day under a mouse with no button held, and selects nothing', () => {
      const cursor = new WeekCursor();
      cursor.move(hover(over(2), TILE), WEEK);
      expect(cursor.view).to.include({ preview: WEEK[2], day: undefined });
      cursor.move(hover(over(6), TILE), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[6]);
      // between the tiles there is nothing to preview
      cursor.move(hover(over(6)), WEEK);
      expect(cursor.view.preview).to.be.undefined;
    });

    it('ends when the pointer leaves the charts', () => {
      const cursor = new WeekCursor();
      cursor.move(hover(over(2), TILE), WEEK);
      cursor.leave();
      expect(cursor.view.preview).to.be.undefined;
    });

    it('previews nothing for a finger, a pen or a held button', () => {
      const cursor = new WeekCursor();
      const before = cursor.view;
      cursor.move(at(over(2), { tile: TILE }), WEEK);
      cursor.move(at(over(2), { tile: TILE, hover: false }), WEEK);
      expect(cursor.view).to.equal(before);
    });

    it('previews nothing while a day on the page is selected', () => {
      const cursor = selected(4);
      cursor.move(hover(over(1), TILE), WEEK);
      expect(cursor.view).to.include({ day: WEEK[4], preview: undefined });
      // a selected day that is not on the page drawn does not hold it back
      cursor.move(hover(over(1), TILE), page(7, ago(7)));
      expect(cursor.view.preview).to.equal(ago(13));
    });

    it('keeps the view as it is when nothing changes', () => {
      const cursor = new WeekCursor();
      cursor.move(hover(over(2), TILE), WEEK);
      const view = cursor.view;
      cursor.move(hover(over(2) + 5, TILE), WEEK);
      expect(cursor.view).to.equal(view);
      expect(Object.isFrozen(view)).to.be.true;
    });
  });

  describe('right to left', () => {
    const RTL: TileSpan = { ...TILE, rtl: true };
    /** The same slot, counted from the tile's right edge. */
    const mirrored = (index: number) =>
      TILE.left + TILE.width - slotMiddle(index, 7);

    it('counts the days from the right edge', () => {
      const cursor = new WeekCursor();
      cursor.move(hover(mirrored(0), RTL), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[0]);
      cursor.move(hover(over(0), RTL), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[6]);
    });

    it('drags and taps on mirrored days', () => {
      const cursor = new WeekCursor();
      cursor.press(press(mirrored(1), RTL), WEEK);
      cursor.move(at(mirrored(4)), WEEK);
      expect(cursor.view.preview).to.equal(WEEK[4]);
      cursor.release(at(mirrored(5)), WEEK);
      expect(cursor.view.day).to.equal(WEEK[5]);
      cursor.press(press(mirrored(5), RTL), WEEK);
      cursor.release(at(mirrored(5)), WEEK);
      expect(cursor.view.day).to.be.undefined;
    });

    it('steps forward with the left arrow', () => {
      const cursor = selected(3);
      expect(cursor.key('ArrowLeft', WEEK, true)).to.equal('step');
      expect(cursor.view.day).to.equal(WEEK[4]);
      cursor.key('ArrowRight', WEEK, true);
      cursor.key('ArrowRight', WEEK, true);
      expect(cursor.view.day).to.equal(WEEK[2]);
    });
  });

  describe('a press the browser takes away', () => {
    it('selects nothing and drops the preview', () => {
      const cursor = new WeekCursor();
      cursor.press(press(over(1)), WEEK);
      cursor.move(at(over(4)), WEEK);
      cursor.cancel();
      expect(cursor.view).to.include({ day: undefined, preview: undefined });
      // the pointer's later moves and its release belong to no press
      cursor.move(at(over(5)), WEEK);
      cursor.release(at(over(5)), WEEK);
      expect(cursor.view).to.include({ day: undefined, preview: undefined });
    });

    it('keeps the day that was selected', () => {
      const cursor = selected(2);
      cursor.press(press(over(5)), WEEK);
      cursor.move(at(over(6)), WEEK);
      cursor.cancel();
      expect(cursor.view).to.include({ day: WEEK[2], preview: undefined });
    });

    it('changes nothing when capture is lost after the release', () => {
      const cursor = selected(2);
      const view = cursor.view;
      cursor.cancel();
      expect(cursor.view).to.equal(view);
    });
  });

  describe('keys', () => {
    it('clears the shown day on Escape, and leaves Escape alone with none', () => {
      const cursor = selected(3);
      expect(cursor.key('Escape', WEEK, false)).to.equal('clear');
      expect(cursor.view.day).to.be.undefined;
      const view = cursor.view;
      expect(cursor.key('Escape', WEEK, false)).to.be.undefined;
      expect(cursor.view).to.equal(view);
    });

    it('leaves Escape alone when the selected day is not on the page drawn', () => {
      const cursor = selected(3);
      expect(cursor.key('Escape', page(7, ago(7)), false)).to.be.undefined;
      expect(cursor.view.day).to.equal(WEEK[3]);
    });

    it('steps a day with the arrows', () => {
      const cursor = selected(3);
      const steps = [
        ['ArrowRight', 4],
        ['ArrowUp', 5],
        ['ArrowLeft', 4],
        ['ArrowDown', 3],
      ] as const;
      for (const [key, index] of steps) {
        expect(cursor.key(key, WEEK, false)).to.equal('step');
        expect(cursor.view.day, key).to.equal(WEEK[index]);
      }
    });

    it('steps from the whole page onto its first day', () => {
      const cursor = new WeekCursor();
      cursor.key('ArrowRight', WEEK, false);
      expect(cursor.view.day).to.equal(WEEK[0]);
    });

    it('stops at the last day, and steps back off the first to the whole page', () => {
      const cursor = selected(6);
      expect(cursor.key('ArrowRight', WEEK, false)).to.equal('step');
      expect(cursor.view.day).to.equal(WEEK[6]);
      const first = selected(0);
      expect(first.key('ArrowLeft', WEEK, false)).to.equal('step');
      expect(first.view.day).to.be.undefined;
      // and no further: the page does not turn
      expect(first.key('ArrowLeft', WEEK, false)).to.equal('step');
      expect(first.view).to.include({ day: undefined, before: undefined });
    });

    it('shows the whole page on Home and selects the last day on End', () => {
      const cursor = selected(3);
      expect(cursor.key('Home', WEEK, false)).to.equal('step');
      expect(cursor.view.day).to.be.undefined;
      expect(cursor.key('End', WEEK, false)).to.equal('step');
      expect(cursor.view.day).to.equal(WEEK[6]);
    });

    it('steps from a previewed day, and ends the press it came from', () => {
      const cursor = selected(1);
      cursor.press(press(over(4)), WEEK);
      cursor.key('ArrowRight', WEEK, false);
      expect(cursor.view).to.include({ day: WEEK[5], preview: undefined });
      cursor.release(at(over(2)), WEEK);
      expect(cursor.view.day).to.equal(WEEK[5]);
    });

    it('leaves every other key alone', () => {
      const cursor = selected(3);
      const view = cursor.view;
      for (const key of ['Enter', ' ', 'Tab', 'PageUp', 'a']) {
        expect(cursor.key(key, WEEK, false), key).to.be.undefined;
      }
      expect(cursor.view).to.equal(view);
    });
  });

  describe('turning the page', () => {
    it('goes back and on a page at a time, and clears the selected day', () => {
      const cursor = selected(3);
      cursor.turn(-1, TODAY);
      expect(cursor.view).to.include({ before: ago(7), day: undefined });
      cursor.turn(-1, TODAY);
      expect(cursor.end(TODAY)).to.equal(ago(14));
      cursor.turn(1, TODAY);
      expect(cursor.end(TODAY)).to.equal(ago(7));
    });

    it('never ends after today', () => {
      const cursor = new WeekCursor();
      cursor.turn(1, TODAY);
      expect(cursor.view.before).to.be.undefined;
      cursor.turn(-1, TODAY);
      cursor.turn(1, TODAY);
      expect(cursor.view.before).to.be.undefined;
      expect(cursor.end(TODAY)).to.equal(TODAY);
    });

    it('follows today on the latest page, and stays put on an older one', () => {
      const cursor = new WeekCursor();
      expect(cursor.end(TODAY + DAY)).to.equal(TODAY + DAY);
      cursor.turn(-1, TODAY);
      expect(cursor.end(TODAY + DAY)).to.equal(ago(7));
      // a day later, the next page ends short of the new today
      cursor.turn(1, TODAY + DAY);
      expect(cursor.view.before).to.equal(TODAY);
    });

    it('ends a press under way', () => {
      const cursor = new WeekCursor();
      cursor.press(press(over(2)), WEEK);
      cursor.turn(-1, TODAY);
      expect(cursor.view.preview).to.be.undefined;
      cursor.release(at(over(2)), WEEK);
      expect(cursor.view.day).to.be.undefined;
    });
  });

  describe('changing the range', () => {
    it('keeps the selected day in view from 30 days to 7 and back', () => {
      const cursor = new WeekCursor();
      cursor.range(30, TODAY);
      cursor.pick(ago(19), TODAY);
      expect(cursor.view).to.include({ length: 30, before: undefined });
      expect(cursor.index(page(30))).to.equal(11);

      cursor.range(7, TODAY);
      // 19 days ago is on the third week back: 15 to 21 days ago
      expect(cursor.view).to.include({
        length: 7,
        before: ago(14),
        day: ago(19),
      });
      expect(cursor.index(page(7, ago(14)))).to.equal(2);

      cursor.range(30, TODAY);
      expect(cursor.view).to.include({
        length: 30,
        before: undefined,
        day: ago(19),
      });
    });

    it('keeps the last day on show in view when no day is selected', () => {
      const cursor = new WeekCursor();
      cursor.range(30, TODAY);
      cursor.turn(-1, TODAY);
      expect(cursor.view.before).to.equal(ago(30));
      // the page's last day, 31 days ago, is on the fifth week back
      cursor.range(7, TODAY);
      expect(cursor.view).to.include({ before: ago(28), day: undefined });
      // and 29 days ago, that week's last day, is on the latest 30 days
      cursor.range(30, TODAY);
      expect(cursor.view.before).to.be.undefined;
    });

    it('stays on the latest page from the latest page', () => {
      const cursor = new WeekCursor();
      cursor.range(30, TODAY);
      expect(cursor.view).to.include({ length: 30, before: undefined });
    });

    it('clears the selected day when asked for the range on show', () => {
      const cursor = selected(3);
      cursor.turn(-1, TODAY);
      cursor.pick(ago(9), TODAY);
      cursor.range(7, TODAY);
      expect(cursor.view).to.include({
        length: 7,
        before: ago(7),
        day: undefined,
      });
    });
  });

  describe('picking a day from the calendar', () => {
    it('selects a day on the page without turning it', () => {
      const cursor = new WeekCursor();
      cursor.pick(ago(3), TODAY);
      expect(cursor.view).to.include({ before: undefined, day: ago(3) });
      expect(cursor.index(WEEK)).to.equal(4);
    });

    it('turns to the page that holds an older day', () => {
      const cursor = new WeekCursor();
      cursor.pick(ago(8), TODAY);
      expect(cursor.view).to.include({ before: ago(7), day: ago(8) });
      cursor.range(30, TODAY);
      cursor.pick(ago(31), TODAY);
      expect(cursor.view).to.include({ before: ago(30), day: ago(31) });
    });

    it('comes back to the latest page for a recent day', () => {
      const cursor = new WeekCursor();
      cursor.turn(-1, TODAY);
      cursor.turn(-1, TODAY);
      cursor.pick(ago(1), TODAY);
      expect(cursor.view).to.include({ before: undefined, day: ago(1) });
    });

    it('keeps a page that is off the weekly grid when the day is on it', () => {
      const cursor = new WeekCursor();
      cursor.range(30, TODAY);
      cursor.turn(-1, TODAY);
      cursor.range(7, TODAY);
      expect(cursor.view.before).to.equal(ago(28));
      cursor.pick(ago(30), TODAY);
      expect(cursor.view).to.include({ before: ago(28), day: ago(30) });
    });

    it('clears the selection when the field is emptied', () => {
      const cursor = selected(3);
      cursor.pick(undefined, TODAY);
      expect(cursor.view.day).to.be.undefined;
    });

    it('changes nothing for today, a later day or no real day', () => {
      const cursor = selected(3);
      cursor.move(hover(over(1), TILE), page(7, ago(7)));
      const view = cursor.view;
      for (const day of [TODAY, TODAY + DAY, Number.NaN]) {
        cursor.pick(day, TODAY);
      }
      expect(cursor.view).to.equal(view);
    });
  });

  describe('clearing', () => {
    it('clears the selected day and ends a press under way', () => {
      const cursor = selected(3);
      cursor.press(press(over(5)), WEEK);
      cursor.clear();
      expect(cursor.view).to.include({ day: undefined, preview: undefined });
      cursor.release(at(over(5)), WEEK);
      expect(cursor.view.day).to.be.undefined;
    });

    it('keeps the page and the range', () => {
      const cursor = new WeekCursor();
      cursor.range(30, TODAY);
      cursor.pick(ago(40), TODAY);
      cursor.clear();
      expect(cursor.view).to.deep.equal({
        length: 30,
        before: ago(30),
        day: undefined,
        preview: undefined,
      });
    });
  });
});
