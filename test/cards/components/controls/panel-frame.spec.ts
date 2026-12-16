import {
  PanelFrame,
  panelFrameStyles,
} from '@cards/components/controls/panel-frame';
import { fixture } from '@open-wc/testing-helpers';
import { html, LitElement } from 'lit';
import { describe, expect, it } from 'vitest';

/** A panel with nothing of its own but two rows. */
class FramedPanel extends LitElement {
  static override readonly styles = panelFrameStyles;
  static override readonly properties = {
    label: { attribute: false },
    closeLabel: { attribute: false },
  };

  declare label?: string;
  declare closeLabel?: string;
  readonly frame = new PanelFrame(this);

  override render() {
    return this.frame.render({
      heading: 'Activity',
      label: this.label,
      closeLabel: this.closeLabel,
      rows: html`<p>One</p>
        <p>Two</p>`,
    });
  }
}
customElements.define('test-framed-panel', FramedPanel);

/** The same panel, asked to mark rows waiting below. */
class FadingPanel extends LitElement {
  readonly frame = new PanelFrame(this, { fade: true });

  override render() {
    return this.frame.render({ heading: 'Controls', rows: html`<p>One</p>` });
  }
}
customElements.define('test-fading-panel', FadingPanel);

const framed = () =>
  fixture<FramedPanel>(html`<test-framed-panel></test-framed-panel>`);

/** Gives the list a size jsdom does not measure. */
const sized = (rows: HTMLElement, scrollHeight: number, clientHeight: number) =>
  Object.defineProperties(rows, {
    scrollHeight: { configurable: true, value: scrollHeight },
    clientHeight: { configurable: true, value: clientHeight },
  });

describe('panel-frame.ts (PanelFrame)', () => {
  it('draws the heading, the close button and the rows in a scrolling list', async () => {
    const el = await framed();
    const view = el.shadowRoot!.querySelector('.controls-view')!;
    expect(view.localName).to.equal('div');
    expect(view.hasAttribute('aria-label')).to.be.false;
    expect(Array.from(view.children, (child) => child.localName)).to.deep.equal(
      ['header', 'div'],
    );

    const header = view.querySelector('header.panel-heading')!;
    expect(header.querySelector('h2')?.textContent).to.equal('Activity');
    const close = header.querySelector<HTMLButtonElement>(
      'button.controls-button.panel-close',
    )!;
    expect(close.type).to.equal('button');
    expect(close.getAttribute('aria-label')).to.equal('Close device controls');
    expect(close.querySelector('span svg')).to.exist;

    const list = view.querySelector('.controls-rows > .controls-list')!;
    expect(
      Array.from(list.querySelectorAll('p'), (row) => row.textContent),
    ).to.deep.equal(['One', 'Two']);
  });

  it('hands the sheet its title bar, its scroller and its list', async () => {
    const el = await framed();
    const root = el.shadowRoot!;
    expect(el.frame.titleBar).to.equal(root.querySelector('header'));
    expect(el.frame.scroller).to.equal(root.querySelector('.controls-rows'));
    expect(el.frame.list).to.equal(root.querySelector('.controls-list'));
  });

  it('is a named region with its own close name when the panel gives them', async () => {
    const el = await fixture<FramedPanel>(
      html`<test-framed-panel
        .label=${'Device controls for Laundry'}
        .closeLabel=${'Shut'}
      ></test-framed-panel>`,
    );
    const view = el.shadowRoot!.querySelector('.controls-view')!;
    expect(view.localName).to.equal('section');
    expect(view.getAttribute('aria-label')).to.equal(
      'Device controls for Laundry',
    );
    expect(
      view.querySelector('.panel-close')?.getAttribute('aria-label'),
    ).to.equal('Shut');
  });

  it('fires close-controls from the panel when the close button is pressed', async () => {
    const el = await framed();
    const asked: Event[] = [];
    // heard outside the panel, so it crosses the shadow root
    document.addEventListener('close-controls', (event) => asked.push(event), {
      once: true,
    });
    el.shadowRoot!.querySelector<HTMLButtonElement>('.panel-close')!.click();
    expect(asked).to.have.lengthOf(1);
    expect(asked[0]!.target).to.equal(el);
  });

  it('closes on Escape only as a named region', async () => {
    const pressEscape = () =>
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        composed: true,
        cancelable: true,
      });
    const plain = await framed();
    let asked = 0;
    plain.addEventListener('close-controls', () => asked++);
    const left = pressEscape();
    plain.shadowRoot!.querySelector('.panel-close')!.dispatchEvent(left);
    // the dialog round it closes on Escape itself
    expect(asked).to.equal(0);
    expect(left.defaultPrevented).to.be.false;

    const named = await fixture<FramedPanel>(
      html`<test-framed-panel .label=${'Controls'}></test-framed-panel>`,
    );
    named.addEventListener('close-controls', () => asked++);
    const taken = pressEscape();
    named.shadowRoot!.querySelector('.panel-close')!.dispatchEvent(taken);
    expect(asked).to.equal(1);
    expect(taken.defaultPrevented).to.be.true;
  });

  it('puts focus on the close button as the panel arrives, and only then', async () => {
    const el = await framed();
    const close = el.shadowRoot!.querySelector<HTMLElement>('.panel-close')!;
    expect(el.shadowRoot!.activeElement).to.equal(close);

    close.blur();
    el.label = 'Controls';
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).to.be.null;
  });

  it('marks the view scrolled while rows are under the heading', async () => {
    const el = await framed();
    const view = el.shadowRoot!.querySelector('.controls-view')!;
    const rows = el.frame.scroller!;
    expect(view.hasAttribute('data-scrolled')).to.be.false;
    for (const offset of [24, 0, -2, 1]) {
      rows.scrollTop = offset;
      rows.dispatchEvent(new Event('scroll'));
      expect(view.hasAttribute('data-scrolled')).to.equal(offset > 0);
    }
  });

  it('marks rows waiting below only when asked to fade', async () => {
    const plain = await framed();
    sized(plain.frame.scroller!, 600, 200);
    plain.frame.scroller!.dispatchEvent(new Event('scroll'));
    expect(plain.shadowRoot!.querySelector('.controls-view[data-more]')).to.be
      .null;

    const fading = await fixture<FadingPanel>(
      html`<test-fading-panel></test-fading-panel>`,
    );
    const view = fading.shadowRoot!.querySelector('.controls-view')!;
    const rows = fading.frame.scroller!;
    sized(rows, 600, 200);
    rows.dispatchEvent(new Event('scroll'));
    expect(view.hasAttribute('data-more')).to.be.true;
    // within 4 px of the end there is nothing more to show
    rows.scrollTop = 397;
    rows.dispatchEvent(new Event('scroll'));
    expect(view.hasAttribute('data-more')).to.be.false;
    expect(view.hasAttribute('data-scrolled')).to.be.true;
  });
});
