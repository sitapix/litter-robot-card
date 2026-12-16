import { LocalizedElement } from '@cards/components/localized-element';
import { observeResize, reducedMotion } from '@common/environment';
import { localize } from '@common/localize';
import {
  isCompact,
  openingCurve,
  placePopover,
  type SpringCurve,
} from '@common/popover';
import { SheetPull } from '@common/sheet-pull';
import { fireEvent } from '@hass/common/dom/fire_event';
import type { ControlsStyle } from '@type/config';
import { css, html, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/**
 * What a sheet holds: one panel that fills it, drawn in a panel frame
 * (`PanelFrame`). On a phone the sheet fills the screen. Elsewhere it measures
 * the frame's rows to size itself. A pull on the rows moves it once they are
 * scrolled to the top, and a pull on the title bar moves it wherever they are.
 * The panel asks to be closed by firing `close-controls`, as the frame's close
 * button does.
 */
export interface SheetContent {
  /** The parts of the panel the sheet measures and reads presses against */
  readonly frame: {
    /** The heading and close button, which scroll nothing */
    readonly titleBar: HTMLElement | null;

    /** The part that scrolls */
    readonly scroller: HTMLElement | null;

    /** The rows inside it, which grow and shrink as their groups open */
    readonly list: HTMLElement | null;
  };

  /** Settles once the panel has drawn */
  readonly updateComplete: Promise<unknown>;
}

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
/** The popover's width, in px. */
const POPOVER_WIDTH = 380;
/**
 * The drag owners: a press that starts on one never begins a pull. They are
 * the native form controls, Home Assistant's sliders, and any part of the
 * card that marks itself `data-own-drag` because it follows the pointer
 * itself, as the pet week chart does. This is the only list; a role or a
 * `touch-action` does not make a part a drag owner.
 */
const OWN_DRAG =
  'input, select, textarea, ha-slider, ha-control-slider, [data-own-drag]';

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

/**
 * The device controls in a layer of their own, over the dashboard. Where there
 * is room it is a popover standing beside
 * the button that opened it; on a phone it is a sheet that rises from the
 * foot of the screen and can be pulled back down.
 *
 * A pull follows the finger exactly. Let go, the sheet carries on at the
 * finger's speed: out of sight if it is past half way or soon would be,
 * back to its place if not. It can be caught again on its way back.
 */
@customElement('litter-robot-controls-sheet')
export class LitterRobotControlsSheet extends LocalizedElement {
  static override readonly styles = css`
    :host {
      display: contents;
    }
    dialog {
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      inline-size: min(${POPOVER_WIDTH}px, 100vw - 24px);
      max-inline-size: none;
      max-block-size: none;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 26px;
      overflow: clip;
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
      inline-size: min(540px, 100vw);
      margin-inline: auto;
      border-radius: 30px 30px 0 0;
      padding-block-end: env(safe-area-inset-bottom, 0px);
      box-shadow: 0 -4px 30px rgb(0 0 0 / 18%);
      touch-action: pan-y;
    }
    dialog[data-bottom]::backdrop {
      background: rgb(0 0 0 / 32%);
    }
    dialog[data-fullscreen] {
      inset: 0;
      inline-size: 100%;
      block-size: 100dvh;
      border-radius: 0;
      padding-top: env(safe-area-inset-top, 0px);
      padding-right: env(safe-area-inset-right, 0px);
      padding-left: env(safe-area-inset-left, 0px);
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

  @property({ attribute: false })
  label?: string;

  /**
   * Which of the two it is: by the screen's size, or always the one. Read
   * once, as it opens.
   */
  @property()
  mode: Exclude<ControlsStyle, 'card'> = 'popup';

  private _dialog?: HTMLDialogElement;
  private _closing = false;
  private _done = false;
  private _measure: ResizeObserver | undefined;
  private _returning: Animation | undefined;
  private readonly _pull = new SheetPull();
  private _width = 0;

  private get _bottom(): boolean {
    return this._dialog?.hasAttribute('data-bottom') ?? false;
  }

  /** It moves unless the viewer asked for less motion. */
  private get _animates(): boolean {
    return (
      typeof this._dialog?.animate === 'function' && !reducedMotion()?.matches
    );
  }

  /** The panel the sheet holds. */
  private get _panel(): SheetContent | null {
    return this.firstElementChild as SheetContent | null;
  }

  private get _scroller(): HTMLElement | null {
    return this._panel?.frame.scroller ?? null;
  }

  protected override firstUpdated(): void {
    const dialog = this.renderRoot.querySelector('dialog');
    if (!dialog) return;
    this._dialog = dialog;
    const phone = isCompact(window.innerWidth, window.innerHeight);
    const sheet = this.mode === 'sheet' || (this.mode === 'popup' && phone);
    dialog.toggleAttribute('data-bottom', sheet);
    dialog.toggleAttribute('data-fullscreen', sheet && phone);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    dialog.addEventListener('click', this._afterPull, true);
    // The viewport sizes a phone sheet through rotation and toolbar changes.
    // Opening a group or loading history should never move its close button.
    if (sheet && phone) {
      this._arrive();
      return;
    }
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
    const list = this._panel?.frame.list;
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
            { transform: `translateY(${this._pull.drawn}px)` },
            { transform: 'translateY(100%)' },
          ],
          { duration: SLIDE_MS * 0.7, easing: SLIDES, fill: 'forwards' },
        ),
      );
      return;
    }
    this._leave(dialog.animate({ opacity: 0 }, CLOSING));
  }

  /** The close runs to the end: once `motion` ends, the sheet has closed. */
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

  /** The click a pull ends with reaches nothing. */
  private _afterPull = (event: Event): void => {
    if (!this._pull.claimsClick(Date.now())) return;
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
    if (!dialog || !this._returning) return this._pull.drawn;
    const by = new DOMMatrixReadOnly(getComputedStyle(dialog).transform).m42;
    this._returning.cancel();
    this._returning = undefined;
    dialog.style.translate = `0 ${by}px`;
    return by;
  }

  private _begin(x: number, y: number, path: EventTarget[]): void {
    if (!this._bottom || this._closing) return;
    const elements = path.filter(
      (node): node is Element => node instanceof Element,
    );
    if (elements[0] === this._dialog) return;
    if (elements.some((element) => element.matches(OWN_DRAG))) return;
    const titleBar = this._panel?.frame.titleBar;
    this._pull.begin({
      x,
      y,
      onTitleBar: !!titleBar && path.includes(titleBar),
      scrolled: this._scroller?.scrollTop ?? 0,
      from: this._grabbed(),
    });
  }

  /**
   * Draws the sheet where the pull has it, once the pull has taken it.
   *
   * @param {number} x - Where the pointer is, across
   * @param {number} y - Where the pointer is, down
   * @param {number} time - When, in ms
   * @returns {boolean} True while the sheet follows the pointer
   */
  private _move(x: number, y: number, time: number): boolean {
    const dialog = this._dialog;
    const drawn = this._pull.move(x, y, time);
    if (!dialog || typeof drawn !== 'number') return false;
    dialog.style.translate = `0 ${drawn}px`;
    return true;
  }

  private _end(lifted: boolean): void {
    const dialog = this._dialog;
    // with no press to let go (a mouse passing over), the page is not measured
    if (!dialog || !this._pull.pressed) return;
    const height = dialog.offsetHeight;
    const end = this._pull.end(lifted, height, Date.now());
    if (!end) return;
    const { by } = end;
    dialog.style.translate = '';

    if (end.goes) {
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
          { ...timing(end.curve, 300), fill: 'forwards' },
        ),
      );
      return;
    }

    if (!end.curve || !this._animates) return;
    const back = dialog.animate(
      [{ transform: `translateY(${by}px)` }, { transform: 'none' }],
      timing(end.curve, SLIDE_MS),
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
    if (event.pointerType !== 'mouse') return;
    if (!event.buttons) {
      this._end(this._pull.dragging);
      return;
    }
    const began = !this._pull.dragging;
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
    if (!touch) return;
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
      aria-label=${this.label ?? localize('controls.heading')}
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
