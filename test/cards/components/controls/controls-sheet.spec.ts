import '@cards/components/controls/controls-sheet';
import type { LitterRobotControlsSheet } from '@cards/components/controls/controls-sheet';
import '@cards/components/visit-log/activity-panel';
import type { LitterRobotActivityPanel } from '@cards/components/visit-log/activity-panel';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it } from 'vitest';

/**
 * A bottom sheet holding the activity panel, with a row of each kind in it.
 * @returns {Promise<object>} The sheet, its dialog, its panel and the rows
 */
const opened = async () => {
  const sheet = await fixture<LitterRobotControlsSheet>(
    html`<litter-robot-controls-sheet mode="sheet"
      ><litter-robot-activity-panel .heading=${'Activity'}>
        <p id="plain">A row</p>
        <div id="chart" data-own-drag><span id="inside">a day</span></div>
        <div id="role" role="slider"></div>
        <input id="range" type="range" />
        <select id="select"></select>
        <textarea id="text"></textarea>
        <ha-slider id="ha-slider"></ha-slider>
        <ha-control-slider id="ha-control"></ha-control-slider>
      </litter-robot-activity-panel></litter-robot-controls-sheet
    >`,
  );
  const panel = sheet.querySelector<LitterRobotActivityPanel>(
    'litter-robot-activity-panel',
  )!;
  await panel.updateComplete;
  const dialog = sheet.shadowRoot!.querySelector('dialog')!;
  expect(dialog.hasAttribute('data-bottom')).to.be.true;
  // jsdom knows no pointer a test did not really press
  dialog.setPointerCapture = () => {};
  return {
    sheet,
    dialog,
    panel,
    row: (id: string) => sheet.querySelector<HTMLElement>(`#${id}`)!,
  };
};

const pointer = (type: string, y: number, buttons: number) =>
  new PointerEvent(type, {
    pointerType: 'mouse',
    button: 0,
    buttons,
    clientX: 100,
    clientY: y,
    bubbles: true,
    composed: true,
    cancelable: true,
  });

/**
 * Presses a mouse on `from` and drags it 40 px down.
 * @param {HTMLElement} from - What the press starts on
 */
const dragDown = (from: HTMLElement): void => {
  from.dispatchEvent(pointer('pointerdown', 100, 1));
  from.dispatchEvent(pointer('pointermove', 140, 1));
};

const touches = (type: string, y: number) =>
  new TouchEvent(type, {
    touches: [{ clientX: 100, clientY: y } as Touch],
    bubbles: true,
    composed: true,
    cancelable: true,
  });

describe('controls-sheet.ts (LitterRobotControlsSheet)', () => {
  describe('who owns a drag', () => {
    it('begins a pull from a press on an ordinary row', async () => {
      const { dialog, row } = await opened();
      dragDown(row('plain'));
      expect(dialog.style.translate).to.equal('0px 40px');
    });

    it('never begins a pull from a press on a part marked as a drag owner', async () => {
      const { dialog, row } = await opened();
      dragDown(row('chart'));
      expect(dialog.style.translate).to.equal('');
    });

    it('spares a drag owner from a press on anything inside it', async () => {
      const { dialog, row } = await opened();
      dragDown(row('inside'));
      expect(dialog.style.translate).to.equal('');
    });

    it.each(['range', 'select', 'text', 'ha-slider', 'ha-control'])(
      'never begins a pull from a press on a form control or slider (#%s)',
      async (id) => {
        const { dialog, row } = await opened();
        dragDown(row(id));
        expect(dialog.style.translate).to.equal('');
      },
    );

    it('does not take a role for the marker', async () => {
      const { dialog, row } = await opened();
      dragDown(row('role'));
      expect(dialog.style.translate).to.equal('0px 40px');
    });

    it('holds a finger to the same rule', async () => {
      const { dialog, row } = await opened();
      const chart = row('chart');
      chart.dispatchEvent(touches('touchstart', 100));
      const kept = touches('touchmove', 140);
      chart.dispatchEvent(kept);
      expect(dialog.style.translate).to.equal('');
      // the move is left to the chart and to the browser
      expect(kept.defaultPrevented).to.be.false;

      const plain = row('plain');
      plain.dispatchEvent(touches('touchstart', 100));
      const taken = touches('touchmove', 140);
      plain.dispatchEvent(taken);
      expect(dialog.style.translate).to.equal('0px 40px');
      // drawing the sheet, the finger's move scrolls nothing
      expect(taken.defaultPrevented).to.be.true;
    });
  });

  describe('the title bar', () => {
    it('pulls from the list only at its top, and from the title bar wherever it is', async () => {
      const { dialog, panel, row } = await opened();
      panel.frame.scroller!.scrollTop = 120;
      dragDown(row('plain'));
      expect(dialog.style.translate).to.equal('');

      dragDown(panel.frame.titleBar!.querySelector('h2')!);
      expect(dialog.style.translate).to.equal('0px 40px');
    });
  });

  it('closes when its panel asks, and says so once', async () => {
    const { sheet, panel } = await opened();
    let closed = 0;
    sheet.addEventListener('close-controls', () => closed++);
    panel.shadowRoot!.querySelector<HTMLButtonElement>('.panel-close')!.click();
    expect(closed).to.equal(1);
    expect(sheet.shadowRoot!.querySelector('dialog')!.open).to.be.false;
  });
});
