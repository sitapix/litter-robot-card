import type { Page } from '@playwright/test';

/** One thing the layout got wrong at one width. */
export interface Fault {
  rule:
    | 'spills'
    | 'clipped'
    | 'broken-word'
    | 'crowded'
    | 'small-target'
    | 'heading-spacing'
    | 'bar-spacing';
  what: string;
}

/**
 * Sets the card's column to a width and measures what it drew against the
 * layout rules every size of card has to keep:
 *
 * - `spills`: nothing is drawn past the card's own edges
 * - `clipped`: no reading, name or label is cut short or ellipsed, and no
 *   control's hit area is cut off by its own overflow
 * - `broken-word`: a line never ends in the middle of a word
 * - `crowded`: two pieces of text or pictures that belong to different
 *   things never overlap, and never come closer than 8px on a shared line
 * - `small-target`: everything tappable is at least 44px in both directions,
 *   counting the invisible padding a control grows its hit area with
 * - `heading-spacing`: one 4px gap separates the title and its status
 * - `bar-spacing`: the reading starts at the top inset and the bar follows
 *   the last line by 2px, even when the number wraps below the label
 * @param {Page} page - A page holding a mounted card
 * @param {number} width - The column width to measure at, in px
 * @returns {Promise<Fault[]>} What broke a rule, if anything
 */
export const auditLayout = (page: Page, width: number): Promise<Fault[]> =>
  page.evaluate(async (width) => {
    const GAP = 8;
    const TARGET = 44;
    const column = document.querySelector<HTMLElement>('#column')!;
    column.style.width = `${width}px`;
    const frame = () =>
      new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    await frame();
    await frame();

    const card = column.firstElementChild!;
    const surface = card.shadowRoot!.querySelector('ha-card')!;
    const edge = surface.getBoundingClientRect();
    const faults: { rule: string; what: string }[] = [];

    const all: Element[] = [];
    const walk = (root: ParentNode) => {
      for (const el of root.querySelectorAll('*')) {
        all.push(el);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(card.shadowRoot!);

    const parentOf = (el: Element): Element | null =>
      el.parentElement ?? ((el.getRootNode() as ShadowRoot).host || null);
    const shown = (el: Element) => {
      for (let at: Element | null = el; at; at = parentOf(at)) {
        const style = getComputedStyle(at);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          style.opacity === '0' ||
          at.hasAttribute('inert')
        ) {
          return false;
        }
      }
      return true;
    };
    const name = (el: Element) => {
      const host = (el.getRootNode() as ShadowRoot).host;
      const cls = el.classList.length ? `.${[...el.classList].join('.')}` : '';
      return `${host ? host.localName.replace('litter-robot-', '') : ''} ${el.localName}${cls}`;
    };
    // the thing a piece of the card belongs to: its control, or its component
    const owner = (el: Element): Element => {
      for (let at: Element | null = el; at; at = parentOf(at)) {
        if (at.matches('button, a, [role="button"], li, tr')) return at;
        if (at.localName.includes('-') && at.shadowRoot) return at;
      }
      return el;
    };

    // what is left of a box once everything that clips it has
    const visible = (el: Element, rect: DOMRect): DOMRect => {
      let left = rect.left;
      let right = rect.right;
      for (
        let at: Element | null = el;
        at && at !== surface;
        at = parentOf(at)
      ) {
        if (getComputedStyle(at).overflowX === 'visible') continue;
        const box = at.getBoundingClientRect();
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      return new DOMRect(
        left,
        rect.top,
        Math.max(0, right - left),
        rect.height,
      );
    };

    interface Piece {
      el: Element;
      owner: Element;
      text: string;
      rect: DOMRect;
    }
    const pieces: Piece[] = [];
    for (const el of all) {
      if (!shown(el)) continue;
      if (el.matches('.card-title-status')) {
        const title = el.parentElement!.querySelector('.card-title')!;
        const gap =
          el.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
        if (Math.abs(gap - 4) > 0.5) {
          faults.push({
            rule: 'heading-spacing',
            what: `title to status gap ${gap}px`,
          });
        }
      }
      if (el.matches('.meter:not(.tanks)')) {
        const label = el.querySelector('.label')!.getBoundingClientRect();
        const reading = el.querySelector('.pct')!.getBoundingClientRect();
        const rail = el.querySelector('.bar')!.getBoundingClientRect();
        const inset =
          Math.min(label.top, reading.top) - el.getBoundingClientRect().top;
        const gap = rail.top - Math.max(label.bottom, reading.bottom);
        if (Math.abs(inset - 2) > 0.5 || Math.abs(gap - 2) > 0.5) {
          faults.push({
            rule: 'bar-spacing',
            what: `${name(el)} inset ${inset}px, gap ${gap}px`,
          });
        }
      }
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = node.textContent.trim().slice(0, 40);
        const written = node.textContent;
        const line = (at: number) => {
          range.setStart(node, at);
          range.setEnd(node, at + 1);
          return range.getBoundingClientRect();
        };
        for (let at = 1; at < written.length; at++) {
          if (!/\w/.test(written[at - 1]!) || !/\w/.test(written[at]!))
            continue;
          const before = line(at - 1);
          if (line(at).top > before.top + before.height / 2) {
            faults.push({ rule: 'broken-word', what: `${name(el)} "${text}"` });
            break;
          }
        }
        range.selectNodeContents(node);
        for (const drawn of range.getClientRects()) {
          if (drawn.width < 1 || drawn.height < 1) continue;
          const rect = visible(el, drawn);
          // cut short by something that hides what does not fit in it
          if (rect.width < drawn.width - 1) {
            faults.push({ rule: 'clipped', what: `${name(el)} "${text}"` });
          }
          if (rect.width < 1) continue;
          pieces.push({ el, owner: owner(el), text, rect });
        }
      }
      if (el.matches('img, .bar, svg')) {
        const rect = el.getBoundingClientRect();
        if (rect.width >= 1 && rect.height >= 1) {
          pieces.push({ el, owner: owner(el), text: '', rect });
        }
      }
      if (el.matches('button, a[href], input, select, [role="button"]')) {
        // a control may reach past its drawing with an invisible
        // pseudo-element, unless its own overflow cuts that off
        const own = getComputedStyle(el);
        const reach = (pseudo: string, side: string) => {
          const grown = getComputedStyle(el, pseudo);
          const cut =
            side === 'top' || side === 'bottom' ? own.overflowY : own.overflowX;
          if (
            grown.content === 'none' ||
            grown.position !== 'absolute' ||
            cut !== 'visible'
          ) {
            return 0;
          }
          return Math.max(0, -parseFloat(grown.getPropertyValue(side)) || 0);
        };
        const rect = el.getBoundingClientRect();
        const grow = (a: string, b: string) =>
          Math.max(
            reach('::before', a) + reach('::before', b),
            reach('::after', a) + reach('::after', b),
          );
        const wide = rect.width + grow('left', 'right');
        const tall = rect.height + grow('top', 'bottom');
        if (rect.width && (wide < TARGET - 0.5 || tall < TARGET - 0.5)) {
          faults.push({
            rule: 'small-target',
            what: `${name(el)} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(wide)}×${Math.round(tall)}`,
          });
        }
      }
    }

    const label = (piece: Piece) =>
      `${name(piece.el)}${piece.text ? ` "${piece.text}"` : ''}`;
    for (const piece of pieces) {
      if (
        piece.rect.left < edge.left - 0.5 ||
        piece.rect.right > edge.right + 0.5
      ) {
        faults.push({ rule: 'spills', what: label(piece) });
      }
    }
    const inside = (a: Element, b: Element) => {
      for (let at: Element | null = a; at; at = parentOf(at)) {
        if (at === b) return true;
      }
      return false;
    };
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i]!;
        const b = pieces[j]!;
        if (a.el === b.el || inside(a.el, b.el) || inside(b.el, a.el)) continue;
        const shared =
          Math.min(a.rect.bottom, b.rect.bottom) -
          Math.max(a.rect.top, b.rect.top);
        if (shared < Math.min(a.rect.height, b.rect.height) / 2) continue;
        const gap =
          Math.max(a.rect.left, b.rect.left) -
          Math.min(a.rect.right, b.rect.right);
        // within one control the pieces are set against each other on purpose
        const limit = a.owner === b.owner ? -0.5 : GAP - 0.5;
        if (gap < limit) {
          faults.push({
            rule: 'crowded',
            what: `${label(a)} ↔ ${label(b)} (${Math.round(gap)}px)`,
          });
        }
      }
    }
    return faults as Fault[];
  }, width);
