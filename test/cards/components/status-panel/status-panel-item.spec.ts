import {
  CONFIRM_MS,
  DOUBLE_TAP_MS,
} from '@cards/components/status-panel/action-requests';
import {
  HOLD_MS,
  LitterRobotStatusPanelItem,
} from '@cards/components/status-panel/status-panel-item';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html, nothing } from 'lit';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';

describe('status-panel-item.ts (LitterRobotStatusPanelItem)', () => {
  let callService: Mock;

  /** The house, with these entities in these states. */
  const hass = (states: Record<string, string> = {}): HomeAssistant =>
    ({
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, state]) => [
          entity_id,
          {
            entity_id,
            state,
            attributes: {},
            last_changed: '1970-01-01T00:00:00.000Z',
            last_updated: '1970-01-01T00:00:00.000Z',
          },
        ]),
      ),
      callService,
    }) as unknown as HomeAssistant;

  /** Where each button finds its own entity in the robot's. */
  const OWN = {
    vacuum: 'litter_box',
    reset: 'reset',
    change_filter: 'change_filter',
    reset_waste_drawer: 'reset_waste_drawer',
  } as const;

  const mount = async (
    entity: string,
    itemType: 'vacuum' | 'reset' | 'reset_waste_drawer',
  ): Promise<LitterRobotStatusPanelItem> =>
    fixture<LitterRobotStatusPanelItem>(
      html`<litter-robot-status-panel-item
        item-type=${itemType}
        .hass=${hass()}
        .duty=${{ [OWN[itemType]]: entity }}
      ></litter-robot-status-panel-item>`,
    );

  const button = (el: LitterRobotStatusPanelItem): HTMLButtonElement =>
    el.shadowRoot!.querySelector('button.action')!;

  /** Taps, and taps again once it is too late to be a double tap. */
  const confirm = (btn: HTMLButtonElement): void => {
    btn.click();
    const later = Date.now() + DOUBLE_TAP_MS;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
    btn.click();
    clock.mockRestore();
  };

  beforeEach(() => {
    callService = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing without hass or an entity', () => {
    const el = new LitterRobotStatusPanelItem();
    expect(el.render()).to.equal(nothing);

    el.hass = hass();
    expect(el.render()).to.equal(nothing);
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
          .hass=${hass({ [STATUS]: state })}
          .duty=${{
            [OWN[itemType]]:
              itemType === 'vacuum' ? 'vacuum.lr_box' : `button.lr_${itemType}`,
            status: STATUS,
          }}
        ></litter-robot-status-panel-item>`,
      );
      return el;
    };

    /** The robot reports a new status. */
    const report = async (
      el: LitterRobotStatusPanelItem,
      state: string,
    ): Promise<void> => {
      el.hass = hass({ [STATUS]: state });
      await el.updateComplete;
    };

    it('keeps a cycle request acknowledged until the robot reports it', async () => {
      const el = await mountWithStatus('vacuum', 'rdy');
      const btn = button(el);
      vi.useFakeTimers();
      btn.click();
      await Promise.resolve();
      await el.updateComplete;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Requested',
      );

      // well past the brief acknowledgement other buttons get
      vi.advanceTimersByTime(5000);
      await el.updateComplete;
      expect(btn.getAttribute('aria-disabled')).to.equal('true');
      btn.click();
      expect(callService).toHaveBeenCalledTimes(1);

      await report(el, 'ccp');
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Cleaning',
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
      vi.useFakeTimers();
      btn.click();
      await Promise.resolve();
      await el.updateComplete;
      vi.advanceTimersByTime(25_000);
      await el.updateComplete;
      expect(btn.getAttribute('aria-disabled')).to.equal('false');
    });

    it('drops a failure notice once the robot reports something new', async () => {
      callService.mockRejectedValueOnce(new Error('timeout'));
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

    it('draws what the robot is doing', async () => {
      const btn = button(await mountWithStatus('vacuum', 'ccp'));
      expect(btn.classList.contains('busy')).to.be.true;
      expect(btn.getAttribute('aria-busy')).to.equal('true');
      expect(btn.getAttribute('aria-disabled')).to.equal('true');
      expect(btn.hasAttribute('data-primary')).to.be.false;
      expect(btn.querySelector('.spinner')).to.not.be.null;
      expect(btn.querySelector('.action-label')?.textContent).to.equal(
        'Cleaning',
      );
      expect(
        btn.querySelectorAll('.action-size[aria-hidden="true"] > span'),
      ).to.have.length(7);
    });

    it('draws Home Assistant’s icon while a cycle waits to start', async () => {
      const btn = button(await mountWithStatus('vacuum', 'cst'));
      expect(btn.querySelector('ha-icon')?.getAttribute('icon')).to.equal(
        'mdi:timer-outline',
      );
    });

    it('sends nothing while locked', async () => {
      for (const code of [
        'ccp',
        'cst',
        'dfs',
        'offline',
        'br',
        'pd',
        'otf',
        'hpf',
        'pwru',
        'pwrd',
      ]) {
        button(await mountWithStatus('vacuum', code)).click();
      }
      expect(callService).not.toHaveBeenCalled();
    });

    it('blocks both ways to start motion during a cat detection, interruption or sensor fault', async () => {
      for (const code of ['cd', 'csi', 'csf', 'scf']) {
        for (const kind of ['vacuum', 'reset'] as const) {
          const el = await mountWithStatus(kind, 'rdy');
          await report(el, code);
          expect(button(el).getAttribute('aria-disabled'), code).to.equal(
            'true',
          );
          button(el).click();
          await report(el, 'rdy');
          expect(button(el).getAttribute('aria-disabled')).to.equal('false');
        }
      }
      expect(callService).not.toHaveBeenCalled();
    });

    it('marks the main action', async () => {
      const cycle = await mountWithStatus('vacuum', 'dfs');
      const drawer = await mountWithStatus('reset_waste_drawer', 'dfs');
      expect(button(cycle).hasAttribute('data-primary')).to.be.false;
      expect(button(drawer).hasAttribute('data-primary')).to.be.true;
    });
  });

  it('starts the vacuum on tap', async () => {
    const el = await mount('vacuum.lr_box', 'vacuum');
    button(el).click();

    expect(callService).toHaveBeenCalledOnce();
    expect(callService.mock.calls[0]!).to.deep.equal([
      'vacuum',
      'start',
      { entity_id: 'vacuum.lr_box' },
    ]);
  });

  it('presses the button entity once confirmed', async () => {
    const el = await mount('button.lr_reset', 'reset');
    confirm(button(el));

    expect(callService.mock.calls[0]!).to.deep.equal([
      'button',
      'press',
      { entity_id: 'button.lr_reset' },
    ]);
  });

  it('locks only the pending action, acknowledges its request briefly, and keeps focus', async () => {
    const el = await mount('button.lr_reset', 'reset');
    const drawer = await mount('button.lr_drawer', 'reset_waste_drawer');
    const btn = button(el);
    vi.useFakeTimers();
    let acknowledge!: () => void;
    callService.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        acknowledge = resolve;
      }),
    );
    btn.focus();
    confirm(btn);
    btn.click();
    await el.updateComplete;
    expect(callService).toHaveBeenCalledTimes(1);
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
    expect(callService).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1500);
    await el.updateComplete;
    expect(btn.getAttribute('aria-disabled')).to.equal('false');
    confirm(btn);
    expect(callService).toHaveBeenCalledTimes(2);
  });

  it('announces a failed request and permits retry', async () => {
    callService.mockRejectedValueOnce(new Error('Connection closed'));
    const el = await mount('button.lr_reset', 'reset');
    const btn = button(el);
    confirm(btn);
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
    expect(callService).toHaveBeenCalledTimes(2);
  });

  it('asks for a second tap, ignores a double tap and gives up after a while', async () => {
    const el = await mount('button.lr_reset', 'reset');
    const btn = button(el);
    const label = async () => {
      await el.updateComplete;
      return btn.querySelector('.action-label')?.textContent;
    };
    vi.useFakeTimers();
    btn.click();
    expect(await label()).to.equal('Confirm?');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')?.textContent,
    ).to.equal('Reset robot. Press again to confirm.');
    vi.advanceTimersByTime(DOUBLE_TAP_MS - 1);
    btn.click();
    expect(callService).not.toHaveBeenCalled();

    vi.advanceTimersByTime(CONFIRM_MS);
    expect(await label()).to.equal('Reset robot');
    btn.click();
    expect(callService).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DOUBLE_TAP_MS);
    btn.click();
    expect(callService).toHaveBeenCalledOnce();
  });

  it('opens more-info on hold and does not run the action', async () => {
    const el = await mount('vacuum.lr_box', 'vacuum');
    vi.useFakeTimers();
    const moreInfoEvents: CustomEvent[] = [];
    el.addEventListener('hass-more-info', (ev) =>
      moreInfoEvents.push(ev as CustomEvent),
    );

    const btn = button(el);
    btn.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(HOLD_MS);
    btn.dispatchEvent(new Event('pointerup'));
    btn.click();

    expect(moreInfoEvents).to.have.length(1);
    expect(moreInfoEvents[0]!.detail).to.deep.equal({
      entityId: 'vacuum.lr_box',
    });
    expect(callService).not.toHaveBeenCalled();

    // the next ordinary tap works again
    btn.dispatchEvent(new Event('pointerdown'));
    btn.dispatchEvent(new Event('pointerup'));
    btn.click();
    expect(callService).toHaveBeenCalledOnce();
  });

  it('does not open more-info when the press ends early', async () => {
    const el = await mount('button.lr_reset', 'reset');
    vi.useFakeTimers();
    let opened = false;
    el.addEventListener('hass-more-info', () => {
      opened = true;
    });

    const btn = button(el);
    btn.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(HOLD_MS - 1);
    btn.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(HOLD_MS);

    expect(opened).to.be.false;
  });
});
