import { slotAt } from './trend-tiles';

/** Keep a drag on its original scale, even when it leaves that tile. */
export class Scrub {
  private _drag:
    | undefined
    | {
        id: number;
        rect: DOMRect;
        x: number;
        start: number;
        moved: boolean;
      };

  constructor(
    private readonly _preview: (day?: number) => void,
    private readonly _select: (day: number, toggle: boolean) => void,
  ) {}

  private _day(event: PointerEvent, days: number[], rect: DOMRect) {
    const fraction = (event.clientX - rect.left) / rect.width;
    const rtl = (event.currentTarget as HTMLElement).matches(':dir(rtl)');
    return days[slotAt(rtl ? 1 - fraction : fraction, days.length)]!;
  }

  start(event: PointerEvent, days: number[]) {
    if (event.button !== 0 || !event.isPrimary) return;
    const rect = (event.target as Element)
      .closest('.tile')
      ?.getBoundingClientRect();
    if (!rect) return;
    event.stopPropagation();
    const start = this._day(event, days, rect);
    this._drag = {
      id: event.pointerId,
      rect,
      x: event.clientX,
      start,
      moved: false,
    };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this._preview(start);
  }

  move(event: PointerEvent, days: number[], pinned: boolean) {
    const drag = this._drag;
    if (!drag) {
      if (!pinned && event.pointerType === 'mouse' && !event.buttons) {
        const rect = (event.target as Element)
          .closest('.tile')
          ?.getBoundingClientRect();
        this._preview(rect ? this._day(event, days, rect) : undefined);
      }
      return;
    }
    if (drag.id !== event.pointerId) return;
    if (Math.abs(event.clientX - drag.x) > 3) drag.moved = true;
    if (drag.moved) this._preview(this._day(event, days, drag.rect));
  }

  end(event: PointerEvent, days: number[]) {
    const drag = this._drag;
    if (drag?.id !== event.pointerId) return;
    this.cancel();
    this._select(
      drag.moved ? this._day(event, days, drag.rect) : drag.start,
      !drag.moved,
    );
  }

  leave() {
    if (!this._drag) this._preview();
  }

  cancel() {
    this._drag = undefined;
    this._preview();
  }
}
