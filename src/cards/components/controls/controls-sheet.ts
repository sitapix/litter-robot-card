import { observeResize, reducedMotion } from '@common/environment';
import {
  backCurve,
  isCompact,
  letsGo,
  openingCurve,
  placePopover,
  thrownCurve,
  type SpringCurve,
} from '@common/popover';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { ControlsStyle } from '@type/config';
import { css, html, LitElement, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { LitterRobotControlsEntity } from './controls-entity';

/** The curve a sheet slides on where a spring cannot be given point by point. */
const SLIDES = 'cubic-bezier(.32,.72,0,1)';
/** How long a sheet takes to rise or sink, in ms. */
const SLIDE_MS = 500;
/** A popover fades where it stands, quickly. */
const CLOSING = {
  duration: 110,
  easing: 'ease-out',
  fill: 'forwards',
} as const;
/** How far back a drag's speed is read from, in ms. */
const SPEED_OVER = 100;
/** How far a press goes, in px, before it says where it is going. */
const PRESS_SETTLES = 6;
/** The popover's width, in px. */
const POPOVER_WIDTH = 380;
/** A click this soon after a pull ends, in ms, belongs to the pull. */
const PULL_CLICK_MS = 350;
/** Controls that take a drag for their own. */
const OWN_DRAG = 'input, select, textarea, ha-slider, ha-control-slider';

const springs = (): boolean =>
  typeof CSS !== 'undefined' &&
  CSS.supports?.('transition-timing-function', 'linear(0, 1)');

/** A spring's timing where the browser can follow one, else a plain slide. */
const timing = (
  curve: SpringCurve,
  slideMs: number,
): { duration: number; easing: string } =>
  springs()
    ? { duration: curve.ms, easing: `linear(${curve.points.join(', ')})` }
    : { duration: slideMs, easing: SLIDES };

interface Press {
  x: number;
  y: number;
  /** Whether it came down on the title bar, which scrolls nothing */
  head: boolean;
  /** Whether the content under it was at its top */
  atTop: boolean;
  /** How far below its place the sheet stood when pressed, in px */
  from: number;
}

/**
 * The device controls in a layer of their own, over the dashboard rather
 * than over the card. Where there is room it is a popover standing beside
 * the button that opened it; on a phone it is a sheet that rises from the
 * foot of the screen and can be pulled back down.
 *
 * A pull follows the finger exactly. Let go, the sheet carries on at the
 * finger's speed: out of sight if it is past half way or soon would be,
 * back to its place if not. It can be caught again on its way back.
 */
@customElement('litter-robot-controls-sheet')
export class LitterRobotControlsSheet extends LitElement {
  static override readonly styles = css`
    :host {
      display: contents;
    }
    dialog {
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      width: min(${POPOVER_WIDTH}px, 100vw - 24px);
      max-width: none;
      max-height: none;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 26px;
      overflow: hidden;
      background: var(--_lr-sheet);
      color: inherit;
      box-shadow:
        0 0 0 0.5px var(--_lr-hairline),
        0 12px 44px rgb(0 0 0 / 22%);
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: transparent;
    }
    dialog[data-bottom] {
      inset: auto 0 0;
      width: min(540px, 100vw);
      margin-inline: auto;
      border-radius: 30px 30px 0 0;
      padding-block-end: env(safe-area-inset-bottom, 0px);
      box-shadow: 0 -4px 30px rgb(0 0 0 / 18%);
      touch-action: pan-y;
    }
    dialog[data-bottom]::backdrop {
      background: rgb(0 0 0 / 32%);
    }
    ::slotted(*) {
      --_lr-controls-top: 12px;
      --_lr-controls-end: 12px;
      display: block;
      block-size: 100%;
    }
    @media (forced-colors: active) {
      dialog {
        border: 1px solid CanvasText;
      }
    }
  `;

  /** What the popover opened from; it stands beside it. */
  @property({ attribute: false })
  anchor?: HTMLElement;

  /**
   * Which of the two it is: by the screen's size, or always the one. Read
   * once, as it opens.
   */
  @property()
  mode: Exclude<ControlsStyle, 'card'> = 'auto';

  private _dialog?: HTMLDialogElement;
  private _closing = false;
  private _done = false;
  private _measure?: ResizeObserver;
  private _returning?: Animation;
  private _press?: Press;
  private _dragging = false;
  /** When the last pull ended, so the click it ends with can be dropped. */
  private _pulledAt = 0;
  private _drawn = 0;
  private _trail: { y: number; time: number }[] = [];
  private _width = 0;

  private get _bottom(): boolean {
    return this._dialog?.hasAttribute('data-bottom') ?? false;
  }

  /** Whether it moves at all: not for a viewer who asked for less motion. */
  private get _animates(): boolean {
    return (
      typeof this._dialog?.animate === 'function' && !reducedMotion()?.matches
    );
  }

  /** The slotted controls panel, and the list inside it that scrolls. */
  private get _panel(): Partial<LitterRobotControlsEntity> | null {
    return this.firstElementChild;
  }

  private get _scroller(): HTMLElement | null {
    return this._panel?.scroller ?? null;
  }

  protected override firstUpdated(): void {
    const dialog = this.renderRoot.querySelector('dialog');
    if (!dialog) return;
    this._dialog = dialog;
    dialog.toggleAttribute(
      'data-bottom',
      this.mode === 'sheet' ||
        (this.mode === 'auto' &&
          isCompact(window.innerWidth, window.innerHeight)),
    );
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    dialog.addEventListener('click', this._afterPull, true);
    this._width = window.innerWidth;
    window.addEventListener('resize', this._resized);
    // a page scrolling on behind the popover takes its anchor with it
    window.addEventListener('scroll', this._followed, true);
    void this._settle();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('resize', this._resized);
    window.removeEventListener('scroll', this._followed, true);
    this._measure?.disconnect();
    this._returning?.cancel();
    if (this._dialog?.open) this._dialog.close?.();
  }

  /** Sized to its content, placed, and shown arriving. */
  private async _settle(): Promise<void> {
    await this._panel?.updateComplete;
    this._place();
    this._arrive();
    const list = this._panel?.list;
    // a group opening inside makes it taller
    if (list) this._measure = observeResize([list], () => this._place());
  }

  /**
   * The height its content asks for. The panel fills whatever it is given
   * and scrolls the rest, so it is read with the panel given next to nothing.
   */
  private _natural(): number {
    const dialog = this._dialog;
    const scroller = this._scroller;
    if (!dialog || !scroller) return 420;
    const kept = scroller.scrollTop;
    dialog.style.height = '80px';
    const wanted = scroller.scrollHeight;
    scroller.scrollTop = kept;
    return Math.max(160, wanted);
  }

  private _place(scrolled = false): void {
    const dialog = this._dialog;
    if (!dialog?.open || this._closing) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const natural = scrolled ? dialog.offsetHeight : this._natural();

    if (this._bottom) {
      // from the foot it leaves the top of the page showing behind it
      dialog.style.left = '';
      dialog.style.top = '';
      // a little more under the last row, clear of the screen's edge
      dialog.style.height = `${Math.min(natural + 12, Math.round(vh * 0.88))}px`;
      return;
    }

    const from = this.anchor?.getBoundingClientRect();
    const place = placePopover({
      anchor: this.anchor?.isConnected ? from : null,
      width: dialog.offsetWidth,
      height: natural,
      vw,
      vh,
    });
    if (place.side === 'gone') {
      this.dismiss();
      return;
    }
    dialog.style.height = `${Math.floor(Math.min(natural, place.maxHeight))}px`;
    dialog.style.left = `${Math.round(place.left)}px`;
    dialog.style.top = `${Math.round(place.top)}px`;

    // it opens out of the button, so that is the point it grows from
    if (from) {
      dialog.style.transformOrigin = `${from.left + from.width / 2 - place.left}px ${
        from.top + from.height / 2 - place.top
      }px`;
    }
  }

  private _arrive(): void {
    const dialog = this._dialog;
    if (!dialog || !this._animates) return;
    if (this._bottom) {
      dialog.animate(
        [{ transform: 'translateY(100%)' }, { transform: 'none' }],
        { duration: SLIDE_MS, easing: SLIDES },
      );
      dialog.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: SLIDE_MS / 2,
        pseudoElement: '::backdrop',
      });
      return;
    }
    dialog.animate(
      [{ transform: 'scale(0.4)' }, { transform: 'none' }],
      timing(openingCurve(), 300),
    );
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 100 });
  }

  /** Closes it: a popover fades where it is, a sheet sinks out of sight. */
  dismiss(): void {
    const dialog = this._dialog;
    if (!dialog || this._closing) return;
    if (!this._animates) {
      this._finish();
      return;
    }
    if (this._bottom) {
      this._leave(
        dialog.animate(
          [
            { transform: `translateY(${this._drawn}px)` },
            { transform: 'translateY(100%)' },
          ],
          { duration: SLIDE_MS * 0.7, easing: SLIDES, fill: 'forwards' },
        ),
      );
      return;
    }
    this._leave(dialog.animate({ opacity: 0 }, CLOSING));
  }

  /** Once `motion` ends it has closed. Nothing brings it back on the way. */
  private _leave(motion: Animation): void {
    this._closing = true;
    this._returning?.cancel();
    this._dialog?.animate?.(
      { opacity: 0 },
      {
        duration: 200,
        fill: 'forwards',
        pseudoElement: '::backdrop',
      },
    );
    const done = () => this._finish();
    motion.finished.then(done, done);
  }

  private _finish(): void {
    if (this._done) return;
    this._done = true;
    this._closing = true;
    if (this._dialog?.open) {
      if (typeof this._dialog.close === 'function') this._dialog.close();
      else this._dialog.removeAttribute('open');
    }
    fireEvent(this, 'close-controls');
  }

  // A change of width closes it, as what it points at may be anywhere now.
  // A change of height alone (a phone's toolbar hiding) only places it again.
  private _resized = (): void => {
    if (window.innerWidth !== this._width) this.dismiss();
    else this._place();
  };

  private _followed = (event: Event): void => {
    const from = event.target;
    // its own content scrolling is not the page's
    if (
      this._bottom ||
      (from instanceof Node &&
        (this.contains(from) || this._dialog?.contains(from)))
    )
      return;
    this._place(true);
  };

  /** The panel's own close button and Escape key ask through this event. */
  private _asked = (event: Event): void => {
    if (event.target === this) return;
    event.stopPropagation();
    this.dismiss();
  };

  private _cancelled = (event: Event): void => {
    event.preventDefault();
    this.dismiss();
  };

  /**
   * Letting go of a pull is not a press: the click that follows it must not
   * reach the button the pull began on, nor count as a press outside.
   */
  private _afterPull = (event: Event): void => {
    if (Date.now() - this._pulledAt > PULL_CLICK_MS) return;
    this._pulledAt = 0;
    event.stopPropagation();
    event.preventDefault();
  };

  /** A press on the dialog's own ground is a press on the page behind it. */
  private _pressedOutside = (event: MouseEvent): void => {
    if (event.target === this._dialog) this.dismiss();
  };

  /* ---- pulling a sheet down ---- */

  /** Caught on its way back, it stops where it has got to. */
  private _grabbed(): number {
    const dialog = this._dialog;
    if (!dialog || !this._returning) return this._drawn;
    const by = new DOMMatrixReadOnly(getComputedStyle(dialog).transform).m42;
    this._returning.cancel();
    this._returning = undefined;
    dialog.style.translate = `0 ${by}px`;
    return by;
  }

  private _begin(x: number, y: number, path: EventTarget[]): void {
    if (!this._bottom || this._closing || this._press) return;
    const elements = path.filter(
      (node): node is Element => node instanceof Element,
    );
    if (elements[0] === this._dialog) return;
    if (elements.some((element) => element.matches(OWN_DRAG))) return;
    this._trail = [];
    this._press = {
      x,
      y,
      head: elements.some((element) => element.matches('header')),
      atTop: (this._scroller?.scrollTop ?? 0) <= 0,
      from: this._grabbed(),
    };
    this._drawn = this._press.from;
  }

  /**
   * Says whether this move draws the sheet. The first move far enough to say
   * where it is going decides: from the title bar, or with the content at its
   * top, the sheet takes it if it goes more down than across.
   *
   * @param {number} x - Where the pointer is, across
   * @param {number} y - Where the pointer is, down
   * @param {number} time - When, in ms
   * @returns {boolean} True while the sheet follows the pointer
   */
  private _move(x: number, y: number, time: number): boolean {
    const press = this._press;
    const dialog = this._dialog;
    if (!press || !dialog) return false;
    const across = x - press.x;
    const down = y - press.y;
    if (!this._dragging) {
      if (Math.hypot(across, down) < PRESS_SETTLES && press.from === 0) {
        return false;
      }
      const takes =
        press.from > 0 ||
        ((press.head || press.atTop) && down > Math.abs(across));
      if (!takes) {
        this._press = undefined;
        return false;
      }
      this._dragging = true;
    }
    this._trail = [...this._trail, { y, time }].filter(
      (mark) => time - mark.time <= SPEED_OVER,
    );
    // it follows the finger exactly, and never rises past its place
    this._drawn = Math.max(0, press.from + down);
    dialog.style.translate = `0 ${this._drawn}px`;
    return true;
  }

  private _end(finished: boolean): void {
    const press = this._press;
    const dialog = this._dialog;
    const drew = this._dragging;
    this._press = undefined;
    this._dragging = false;
    if (drew) this._pulledAt = Date.now();
    if (!press || !dialog || (!drew && press.from === 0)) return;

    const first = this._trail[0];
    const last = this._trail[this._trail.length - 1];
    const span = first && last ? last.time - first.time : 0;
    const speed = first && last && span ? (last.y - first.y) / span : 0;
    const height = dialog.offsetHeight;
    const by = this._drawn;
    dialog.style.translate = '';

    if (finished && letsGo(by, height, speed)) {
      // on out, setting off as fast as the finger was going
      const curve = thrownCurve(Math.max(1, height - by), speed);
      if (!this._animates) {
        this._finish();
        return;
      }
      this._leave(
        dialog.animate(
          [
            { transform: `translateY(${by}px)` },
            { transform: `translateY(${height}px)` },
          ],
          { ...timing(curve, 300), fill: 'forwards' },
        ),
      );
      return;
    }

    this._drawn = 0;
    if (by < 1 || !this._animates) return;
    const curve = backCurve(by, speed);
    const back = dialog.animate(
      [{ transform: `translateY(${by}px)` }, { transform: 'none' }],
      timing(curve, SLIDE_MS),
    );
    this._returning = back;
    const settled = () => {
      if (this._returning === back) this._returning = undefined;
    };
    back.finished.then(settled, settled);
  }

  // A mouse does not scroll by dragging, so it draws the sheet through
  // pointer events; a finger does, so its moves are read as touches, which
  // go on arriving whatever the page decides to scroll.
  private _pointerDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    this._begin(event.clientX, event.clientY, event.composedPath());
  };

  private _pointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || !this._press) return;
    if (!event.buttons) {
      this._end(this._dragging);
      return;
    }
    const began = !this._dragging;
    if (this._move(event.clientX, event.clientY, event.timeStamp) && began) {
      this._dialog?.setPointerCapture?.(event.pointerId);
    }
  };

  private _pointerUp = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    this._end(event.type === 'pointerup');
  };

  private _touchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch) return;
    this._begin(touch.clientX, touch.clientY, event.composedPath());
  };

  private _touchMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch || !this._press) return;
    // drawing the sheet, the finger's moves scroll nothing
    if (
      this._move(touch.clientX, touch.clientY, event.timeStamp) &&
      event.cancelable
    ) {
      event.preventDefault();
    }
  };

  private _touchEnd = (event: TouchEvent): void => {
    if (event.touches.length) return;
    this._end(event.type === 'touchend');
  };

  override render(): TemplateResult {
    return html`<dialog
      @close-controls=${this._asked}
      @cancel=${this._cancelled}
      @close=${() => this._finish()}
      @click=${this._pressedOutside}
      @pointerdown=${this._pointerDown}
      @pointermove=${this._pointerMove}
      @pointerup=${this._pointerUp}
      @pointercancel=${this._pointerUp}
      @touchstart=${{ handleEvent: this._touchStart, passive: true }}
      @touchmove=${{ handleEvent: this._touchMove, passive: false }}
      @touchend=${this._touchEnd}
      @touchcancel=${this._touchEnd}
    >
      <slot></slot>
    </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-controls-sheet': LitterRobotControlsSheet;
  }
}
