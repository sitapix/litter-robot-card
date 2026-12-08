import {
  HOLD_MS,
  LitterRobotStatusPanelItem,
} from '@cards/components/status-panel/status-panel-item';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import {
  stub,
  useFakeTimers,
  type SinonFakeTimers,
  type SinonStub,
} from 'sinon';

describe('status-panel-item.ts (LitterRobotStatusPanelItem)', () => {
  let callService: SinonStub;
  let clock: SinonFakeTimers;

  const hass = (): HomeAssistant =>
    ({
      states: {},
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
      callService,
    }) as unknown as HomeAssistant;

  const mount = async (
    entity: string,
    itemType: 'vacuum' | 'reset' | 'reset_waste_drawer',
  ): Promise<LitterRobotStatusPanelItem> =>
    fixture<LitterRobotStatusPanelItem>(
      html`<litter-robot-status-panel-item
        item-type=${itemType}
        .hass=${hass()}
        .entity=${entity}
      ></litter-robot-status-panel-item>`,
    );

  const button = (el: LitterRobotStatusPanelItem): HTMLButtonElement =>
    el.shadowRoot!.querySelector('button.action')!;

  beforeEach(() => {
    callService = stub().resolves(undefined);
  });

  afterEach(() => {
    clock?.restore();
  });

  it('renders nothing without hass or an entity', () => {
    const el = new LitterRobotStatusPanelItem();
    expect(el.render()).to.equal(nothing);

    el.hass = hass();
    expect(el.render()).to.equal(nothing);
  });

  it('renders an icon and caption for each action', async () => {
    const cases = [
      ['vacuum.lr_box', 'vacuum', 'play', 'Start cycle'],
      ['button.lr_reset', 'reset', 'reset', 'Reset robot'],
      ['button.lr_rwd', 'reset_waste_drawer', 'drawer', 'Mark drawer empty'],
    ] as const;

    for (const [entity, type, icon, label] of cases) {
      const el = await mount(entity, type);
      const btn = button(el);
      expect(
        btn.querySelector('.control-symbol')?.getAttribute('data-symbol'),
      ).to.equal(icon);
      expect(btn.querySelector('.action-label')?.textContent).to.equal(label);
    }
  });

  it('reserves the cycle feedback captions before the button is pressed', async () => {
    const el = await mount('vacuum.lr_box', 'vacuum');
    const btn = button(el);
    const reserved = btn.querySelector('.action-size[aria-hidden="true"]')!;
    expect(
      Array.from(reserved.children, (span) => span.textContent),
    ).to.have.members([
      'Start cycle',
      'Sending…',
      'Requested',
      'Retry cycle',
      'Waiting',
      'Cycling',
      'Emptying',
    ]);
    expect(btn.querySelector('.action-label')?.textContent).to.equal(
      'Start cycle',
    );
  });

  describe('with a reported robot status', () => {
    const STATUS = 'sensor.lr_status';

    const mountWithStatus = async (
      itemType: LitterRobotStatusPanelItem['itemType'],
      state: string,
    ): Promise<LitterRobotStatusPanelItem> => {
      const el = await fixture<LitterRobotStatusPanelItem>(
        html`<litter-robot-status-panel-item
          item-type=${itemType}
          .hass=${hass()}
          .entity=${itemType === 'vacuum' ? 'vacuum.lr_box' : `button.lr_${itemType}`}
          .statusEntity=${STATUS}
        ></litter-robot-status-panel-item>`,
      );
      el['states'] = {
        [STATUS]: {
          entity_id: STATUS,
          state,
          attributes: {},
          last_changed: '1970-01-01T00:00:00.000Z',
          last_updated: '1970-01-01T00:00:00.000Z',
        },
      };
      await el.updateComplete;
      return el;
    };

    it('moves the emphasis between enabled actions as the drawer status changes', async () => {
      const cycle = await mountWithStatus('vacuum', 'rdy');
      const drawer = await mountWithStatus('reset_waste_drawer', 'rdy');
      const status = cycle['states'][STATUS]!;
      for (const [state, primary] of [
        ['rdy', 'vacuum'],
        ['df2', 'vacuum'],
        ['dfs', 'reset_waste_drawer'],
        ['sdf', 'reset_waste_drawer'],
        ['offline', null],
        ['rdy', 'vacuum'],
      ] as const) {
        for (const item of [cycle, drawer]) {
          item['states'] = { [STATUS]: { ...status, state } };
          await item.updateComplete;
          expect(button(item).hasAttribute('data-primary'), state).to.equal(
            item.itemType === primary,
          );
        }
      }
    });

    const report = async (
      el: LitterRobotStatusPanelItem,
      state: string,
    ): Promise<void> => {
      el['states'] = {
        [STATUS]: { ...el['states'][STATUS]!, state },
      };
      await el.updateComplete;
    };

    it('keeps a cycle request acknowledged until the robot reports it', async () => {
      const el = await mountWithStatus('vacuum', 'rdy');
      const btn = button(el);
      clock = useFakeTimers();
      btn.click();
      await Promise.resolve();
      await el.updateComplete;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Requested',
      );

      // well past the brief acknowledgement other buttons get
      clock.tick(5000);
      await el.updateComplete;
      expect(btn.getAttribute('aria-disabled')).to.equal('true');
      btn.click();
      expect(callService.callCount).to.equal(1);

      await report(el, 'ccp');
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Cycling',
      );
      await report(el, 'rdy');
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Start cycle',
      );
      expect(btn.getAttribute('aria-disabled')).to.equal('false');
    });

    it('gives the button back when the robot never reports the cycle', async () => {
      const el = await mountWithStatus('vacuum', 'rdy');
      const btn = button(el);
      clock = useFakeTimers();
      btn.click();
      await Promise.resolve();
      await el.updateComplete;
      clock.tick(25_000);
      await el.updateComplete;
      expect(btn.getAttribute('aria-disabled')).to.equal('false');
    });

    it('drops a failure notice once the robot reports something new', async () => {
      callService.onFirstCall().rejects(new Error('timeout'));
      const el = await mountWithStatus('vacuum', 'rdy');
      button(el).click();
      await Promise.resolve();
      await el.updateComplete;
      expect(
        el.shadowRoot!.querySelector('[role="status"]')?.textContent,
      ).to.include('Couldn’t send');

      // the request went through after all
      await report(el, 'ccp');
      expect(
        el.shadowRoot!.querySelector('[role="status"]')?.textContent,
      ).to.not.include('Couldn’t send');
      await report(el, 'rdy');
      expect(button(el).querySelector('.action-label')?.textContent).to.equal(
        'Start cycle',
      );
    });

    it('shows Cycling on the button when the robot starts its clean cycle', async () => {
      const btn = button(await mountWithStatus('vacuum', 'ccp'));

      expect(btn.classList.contains('busy')).to.be.true;
      expect(btn.getAttribute('aria-busy')).to.equal('true');
      expect(btn.querySelector('.spinner')).to.not.be.null;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Cycling',
      );
    });

    it('distinguishes a scheduled cycle from emptying and blocks a second start in both phases', async () => {
      for (const [code, label] of [
        ['cst', 'Waiting'],
        ['ec', 'Emptying'],
      ]) {
        const btn = button(await mountWithStatus('vacuum', code!));
        expect(btn.querySelector('.action-label')?.textContent).to.equal(label);
        expect(btn.querySelector('.spinner') !== null).to.equal(code === 'ec');
        btn.click();
      }
      expect(callService.called).to.be.false;
    });

    it('goes back to Start cycle once the robot is ready', async () => {
      const btn = button(await mountWithStatus('vacuum', 'rdy'));

      expect(btn.classList.contains('busy')).to.be.false;
      expect(btn.querySelector('.spinner')).to.be.null;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Start cycle',
      );
    });

    it('blocks duplicate cycle starts and keeps the cat and full-drawer states visible', async () => {
      for (const code of ['ccp', 'cd', 'dfs', 'sdf', 'offline']) {
        const btn = button(await mountWithStatus('vacuum', code));
        expect(btn.getAttribute('aria-disabled'), code).to.equal('true');
        btn.click();
      }
      expect(callService.called).to.be.false;
    });

    it('leaves the other buttons alone', async () => {
      const btn = button(await mountWithStatus('reset', 'ccp'));

      expect(btn.classList.contains('busy')).to.be.false;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Reset robot',
      );
    });
  });

  it('starts the vacuum on tap', async () => {
    const el = await mount('vacuum.lr_box', 'vacuum');
    button(el).click();

    expect(callService.calledOnce).to.be.true;
    expect(callService.firstCall.args).to.deep.equal([
      'vacuum',
      'start',
      { entity_id: 'vacuum.lr_box' },
    ]);
  });

  it('presses the button entity on tap', async () => {
    const el = await mount('button.lr_reset', 'reset');
    button(el).click();

    expect(callService.firstCall.args).to.deep.equal([
      'button',
      'press',
      { entity_id: 'button.lr_reset' },
    ]);
  });

  it('locks only the pending action, acknowledges its request briefly, and keeps focus', async () => {
    const el = await mount('button.lr_reset', 'reset');
    const drawer = await mount('button.lr_drawer', 'reset_waste_drawer');
    const btn = button(el);
    clock = useFakeTimers();
    let acknowledge!: () => void;
    callService.onFirstCall().returns(
      new Promise<void>((resolve) => {
        acknowledge = resolve;
      }),
    );
    btn.focus();
    btn.click();
    btn.click();
    await el.updateComplete;
    expect(callService.callCount).to.equal(1);
    expect(btn.getAttribute('aria-busy')).to.equal('true');
    expect(btn.getAttribute('aria-disabled')).to.equal('true');
    expect(btn.querySelector('.spinner')).to.exist;
    expect(btn.querySelector('.action-label')?.textContent).to.equal(
      'Sending…',
    );
    expect(button(drawer).getAttribute('aria-disabled')).to.equal('false');
    expect(el.shadowRoot!.activeElement).to.equal(btn);
    acknowledge();
    await Promise.resolve();
    await el.updateComplete;
    expect(btn.getAttribute('aria-busy')).to.equal('false');
    expect(btn.querySelector('.spinner')).to.be.null;
    expect(btn.querySelector('[data-symbol="check"]')).to.exist;
    expect(btn.querySelector('.action-label')?.textContent).to.equal(
      'Reset sent',
    );
    btn.click();
    expect(callService.callCount).to.equal(1);
    clock.tick(1500);
    await el.updateComplete;
    expect(btn.getAttribute('aria-disabled')).to.equal('false');
    btn.click();
    expect(callService.callCount).to.equal(2);
  });

  it('announces a failed request and permits retry', async () => {
    callService.onFirstCall().rejects(new Error('Connection closed'));
    const el = await mount('button.lr_reset', 'reset');
    const btn = button(el);
    btn.click();
    await Promise.resolve();
    await el.updateComplete;
    expect(btn.querySelector('.action-label')?.textContent).to.equal(
      'Retry reset',
    );
    expect(btn.getAttribute('aria-disabled')).to.equal('false');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')?.textContent,
    ).to.include('Couldn’t send');
    btn.click();
    expect(callService.calledTwice).to.be.true;
  });

  it('opens more-info on hold and does not run the action', async () => {
    const el = await mount('button.lr_reset', 'reset');
    clock = useFakeTimers();
    const moreInfoEvents: CustomEvent[] = [];
    el.addEventListener('hass-more-info', (ev) =>
      moreInfoEvents.push(ev as CustomEvent),
    );

    const btn = button(el);
    btn.dispatchEvent(new Event('pointerdown'));
    clock.tick(HOLD_MS);
    btn.dispatchEvent(new Event('pointerup'));
    btn.click();

    expect(moreInfoEvents).to.have.length(1);
    expect(moreInfoEvents[0]!.detail).to.deep.equal({
      entityId: 'button.lr_reset',
    });
    expect(callService.called).to.be.false;

    // the next ordinary tap works again
    btn.dispatchEvent(new Event('pointerdown'));
    btn.dispatchEvent(new Event('pointerup'));
    btn.click();
    expect(callService.calledOnce).to.be.true;
  });

  it('does not open more-info when the press ends early', async () => {
    const el = await mount('button.lr_reset', 'reset');
    clock = useFakeTimers();
    let opened = false;
    el.addEventListener('hass-more-info', () => {
      opened = true;
    });

    const btn = button(el);
    btn.dispatchEvent(new Event('pointerdown'));
    clock.tick(HOLD_MS - 1);
    btn.dispatchEvent(new Event('pointerleave'));
    clock.tick(HOLD_MS);

    expect(opened).to.be.false;
  });
});
