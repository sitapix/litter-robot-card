import { controlSymbol } from '@cards/components/control-symbol';
import { observeResize } from '@common/environment';
import { localize } from '@common/localize';
import { fireEvent } from '@hass/common/dom/fire_event';
import {
  html,
  type ReactiveController,
  type ReactiveElement,
  type TemplateResult,
} from 'lit';

export { panelFrameStyles } from './panel-frame-styles';

/** What a panel puts in its frame. */
export interface PanelFrameParts {
  /** The words in the heading */
  heading: unknown;

  /** The rows that scroll under the heading */
  rows: unknown;

  /**
   * The panel's own accessible name. With one the frame is a named region
   * that closes on Escape, as it may stand in the card, where nothing else
   * names or closes it. Without one it leaves both to the sheet around it.
   */
  label?: string | undefined;

  /** The close button's name, where the panel has a better one than the card's own */
  closeLabel?: string | undefined;
}

/**
 * The frame both panels share: a heading with a close button over a list that
 * scrolls. A panel adds `panelFrameStyles` to its styles, makes one frame and
 * draws `frame.render(...)` with its heading and rows.
 *
 * The frame puts focus on the close button when the panel arrives, fires
 * `close-controls` from the panel when the button is pressed, and marks its
 * view `data-scrolled` while rows are under the heading. Asked to `fade`, it
 * also marks `data-more` while rows wait below, so the list fades out there.
 */
export class PanelFrame implements ReactiveController {
  private _arrived = false;
  /** Watches the rows for growing or shrinking, as when a group opens. */
  private _sized: ResizeObserver | undefined;

  constructor(
    private readonly _host: ReactiveElement,
    private readonly _options: { fade?: boolean } = {},
  ) {
    _host.addController(this);
  }

  private _find(selector: string): HTMLElement | null {
    return this._host.renderRoot?.querySelector<HTMLElement>(selector) ?? null;
  }

  /** The heading and its close button, which scroll nothing. */
  get titleBar(): HTMLElement | null {
    return this._find('.panel-heading');
  }

  /** The part that scrolls. */
  get scroller(): HTMLElement | null {
    return this._find('.controls-rows');
  }

  /** The rows inside it, which grow and shrink as their groups open. */
  get list(): HTMLElement | null {
    return this._find('.controls-list');
  }

  hostUpdated(): void {
    // focus goes to the close button once, as the panel arrives
    if (!this._arrived) {
      this._arrived = true;
      this._find('.panel-close')?.focus({ preventScroll: true });
    }
    const rows = this._options.fade && !this._sized ? this.scroller : null;
    if (!rows) return;
    this._sized = observeResize(
      rows.firstElementChild ? [rows, rows.firstElementChild] : [rows],
      () => this._edges(rows),
    );
  }

  hostDisconnected(): void {
    this._sized?.disconnect();
    this._sized = undefined;
  }

  private readonly _close = (): void => {
    fireEvent(this._host, 'close-controls');
  };

  private readonly _onScroll = (event: Event): void => {
    this._edges(event.currentTarget as HTMLElement);
  };

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    event.preventDefault();
    this._close();
  };

  /**
   * Marks which ends of the list have rows out of sight: the heading takes its
   * material once rows slide under it, and the bottom fades while more wait below.
   * @param {HTMLElement} rows - The scrolling list
   */
  private _edges(rows: HTMLElement): void {
    const view = rows.parentElement;
    view?.toggleAttribute('data-scrolled', rows.scrollTop > 0);
    if (!this._options.fade) return;
    view?.toggleAttribute(
      'data-more',
      rows.scrollHeight - rows.scrollTop - rows.clientHeight > 4,
    );
  }

  /**
   * Draws the frame around a panel's rows.
   * @param {PanelFrameParts} parts - The heading, the rows and the panel's names
   * @returns {TemplateResult} The view: heading, close button and scrolling list
   */
  render({
    heading,
    rows,
    label,
    closeLabel,
  }: PanelFrameParts): TemplateResult {
    const inside = html`<header class="panel-heading">
        <h2>${heading}</h2>
        <button
          type="button"
          class="controls-button panel-close"
          aria-label=${closeLabel || localize('controls.close')}
          @click=${this._close}
        >
          <span>${controlSymbol('close', 17)}</span>
        </button>
      </header>
      <div class="controls-rows" @scroll=${this._onScroll}>
        <div class="controls-list">${rows}</div>
      </div>`;
    return label === undefined
      ? html`<div class="controls-view">${inside}</div>`
      : html`<section
          class="controls-view"
          aria-label=${label}
          @keydown=${this._onKeyDown}
        >
          ${inside}
        </section>`;
  }
}
