import {
  PendingSetting,
  SENT_HOLD_MS,
  SettingLine,
  type SettingOptions,
  TYPING_SETTLES_MS,
} from '@cards/components/pending-setting';
import type { HomeAssistant } from '@hass/types';
import type { ReactiveController } from 'lit';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';

/**
 * An element drawing one entity. Like a Lit element, it draws again soon
 * after it is asked to, and tells its controllers before it draws.
 */
class FakeHost {
  hass: HomeAssistant;
  private readonly _controllers: ReactiveController[] = [];
  private _asked = false;

  constructor(
    public entity: string,
    state: string,
    callService: Mock,
  ) {
    this.hass = { callService, states: {} } as unknown as HomeAssistant;
    this.report(state);
  }

  addController(controller: ReactiveController): void {
    this._controllers.push(controller);
  }

  removeController(): void {}

  requestUpdate(): void {
    if (this._asked) return;
    this._asked = true;
    void Promise.resolve().then(() => this.update());
  }

  get updateComplete(): Promise<boolean> {
    return Promise.resolve(true);
  }

  /** The element is taken off the page, as when its panel closes. */
  leave(): void {
    for (const controller of this._controllers) controller.hostDisconnected?.();
  }

  update(): void {
    this._asked = false;
    for (const controller of this._controllers) controller.hostUpdate?.();
  }

  /** Home Assistant hands over a new state for the entity, and the element draws. */
  report(state: string): void {
    this.hass = {
      ...this.hass,
      states: {
        ...this.hass.states,
        [this.entity]: { entity_id: this.entity, state, attributes: {} },
      },
    } as unknown as HomeAssistant;
    this.update();
  }

  /** What the robot last reported for the entity. */
  get state() {
    return this.hass.states[this.entity]!;
  }
}

describe('pending-setting.ts', () => {
  const GLOBE = 'select.globe_light';
  let callService: Mock;
  let host: FakeHost;
  let globe: PendingSetting<string>;

  /** A setting on a picker: each value is an option of its entity. */
  const pickerOn = (
    on: FakeHost,
    options: Partial<SettingOptions<string>> = {},
  ): PendingSetting<string> => {
    const setting = new PendingSetting<string>(on, {
      entity: () => on.entity,
      reported: (state) => state.state,
      send: (option, entity) =>
        on.hass.callService('select', 'select_option', {
          entity_id: entity,
          option,
        }),
      settleMs: TYPING_SETTLES_MS,
      failureHaptic: true,
      ...options,
    });
    on.update();
    return setting;
  };

  /** Lets answers in, and the elements draw. */
  const answers = () => vi.advanceTimersByTimeAsync(0);

  /** A call that goes unanswered until `finish` is called. */
  const unanswered = (): (() => void) => {
    let finish!: () => void;
    callService.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    return () => finish();
  };

  /** The options the robot was asked for, in order. */
  const options = () => callService.mock.calls.map((args) => args[2].option);

  beforeEach(() => {
    vi.useFakeTimers();
    callService = vi.fn().mockResolvedValue(undefined);
    host = new FakeHost(GLOBE, 'auto', callService);
    globe = pickerOn(host);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends values set in quick succession as one command, the last of them', async () => {
    for (const option of ['on', 'auto', 'off']) globe.set(option);
    expect(globe.shown(host.state)).to.equal('off');
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS - 1);
    expect(callService).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(callService.mock.calls).to.deep.equal([
      ['select', 'select_option', { entity_id: GLOBE, option: 'off' }],
    ]);
  });

  it('shows what the robot reports again when the command fails', async () => {
    callService.mockRejectedValue(new Error('offline'));
    const haptics: unknown[] = [];
    const heard = (event: Event) => haptics.push((event as CustomEvent).detail);
    window.addEventListener('haptic', heard);
    globe.set('off');
    globe.flush();
    expect(globe.busy).to.be.true;
    expect(globe.shown(host.state)).to.equal('off');
    await answers();
    window.removeEventListener('haptic', heard);
    expect(globe.failed).to.be.true;
    expect(globe.shown(host.state)).to.equal('auto');
    expect(haptics).to.deep.equal(['failure']);
  });

  it('keeps what was sent on show until the robot reports the entity anew', async () => {
    globe.set('off');
    globe.flush();
    await answers();
    expect(globe.busy).to.be.false;
    await vi.advanceTimersByTimeAsync(SENT_HOLD_MS / 2);
    expect(globe.shown(host.state)).to.equal('off');
    // the robot's word goes, even one that does not carry the change
    host.report('auto');
    expect(globe.shown(host.state)).to.equal('auto');
  });

  it('lets go of what was sent once the hold runs out', async () => {
    globe.set('off');
    globe.flush();
    await answers();
    await vi.advanceTimersByTimeAsync(SENT_HOLD_MS - 1);
    expect(globe.shown(host.state)).to.equal('off');
    await vi.advanceTimersByTimeAsync(1);
    expect(globe.shown(host.state)).to.equal('auto');
  });

  it('drops the answer to a command for an entity it no longer shows', async () => {
    let fail!: (error: Error) => void;
    callService.mockReturnValueOnce(
      new Promise<void>((_resolve, reject) => {
        fail = reject;
      }),
    );
    globe.set('off');
    globe.flush();
    host.entity = 'select.globe_brightness';
    host.report('high');
    fail(new Error('timeout'));
    await answers();
    expect(globe.busy).to.be.false;
    expect(globe.failed).to.be.false;
    expect(globe.shown(host.state)).to.equal('high');
  });

  it('queues a switch toggled while its command is on its way, the latest winning', async () => {
    const finish = unanswered();
    const lockout = new FakeHost('switch.panel_lockout', 'off', callService);
    const toggle = pickerOn(lockout, {
      send: (value, entity) =>
        lockout.hass.callService('switch', `turn_${value}`, {
          entity_id: entity,
        }),
    });
    for (const value of ['on', 'off', 'on', 'off']) {
      toggle.set(value);
      toggle.flush();
    }
    expect(callService).toHaveBeenCalledTimes(1);
    expect(toggle.shown(lockout.state)).to.equal('off');
    finish();
    await answers();
    expect(callService.mock.calls.map(([, service]) => service)).to.deep.equal([
      'turn_on',
      'turn_off',
    ]);
  });

  it('sends nothing new: only what differs from what the control shows', async () => {
    globe.set('auto');
    globe.flush();
    expect(callService).not.toHaveBeenCalled();
    globe.set('off');
    globe.flush();
    await answers();
    // the robot may be off before it says so, so going back is a change
    globe.set('auto');
    globe.flush();
    expect(options()).to.deep.equal(['off', 'auto']);
  });

  it('waits for a command from another setting on its line', async () => {
    const finish = unanswered();
    const line = new SettingLine();
    const mode = pickerOn(host, { line: () => line });
    const lamp = new FakeHost('select.globe_brightness', 'low', callService);
    const brightness = pickerOn(lamp, { line: () => line });
    mode.set('off');
    mode.flush();
    await answers();
    expect(mode.blocked).to.be.false;
    expect(brightness.blocked).to.be.true;
    brightness.set('high');
    brightness.flush();
    expect(callService).toHaveBeenCalledTimes(1);
    finish();
    await answers();
    expect(options()).to.deep.equal(['off', 'high']);
  });

  it('sends only the parts changed since its last command, and shows them all', async () => {
    interface Look {
      brightness?: number;
      color?: string;
    }
    const lamp = new FakeHost('light.globe', 'on', callService);
    const look = new PendingSetting<Look>(lamp, {
      entity: () => lamp.entity,
      reported: () => ({ brightness: 70, color: '#ffffff' }),
      merge: (earlier, later) => ({ ...earlier, ...later }),
      send: (parts, entity) =>
        lamp.hass.callService('light', 'turn_on', {
          entity_id: entity,
          ...parts,
        }),
      settleMs: TYPING_SETTLES_MS,
    });
    lamp.update();
    look.set({ brightness: 40 });
    look.set({ color: '#ff8040' });
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS);
    look.set({ brightness: 42 });
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS);
    expect(callService.mock.calls.map(([, , data]) => data)).to.deep.equal([
      { entity_id: 'light.globe', brightness: 40, color: '#ff8040' },
      { entity_id: 'light.globe', brightness: 42 },
    ]);
    expect(look.shown(lamp.state)).to.deep.equal({
      brightness: 42,
      color: '#ff8040',
    });
  });

  it('sends a value still resting when its control leaves the page, once', async () => {
    globe.set('off');
    host.leave();
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS);
    expect(options()).to.deep.equal(['off']);

    // nothing was set, or nothing the robot does not already have
    host.leave();
    globe.set('auto');
    host.leave();
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS);
    expect(options()).to.deep.equal(['off']);
  });

  it('keeps commands in turn as the controls on a line leave the page', async () => {
    const finish = unanswered();
    const line = new SettingLine();
    const mode = pickerOn(host, { line: () => line });
    const lamp = new FakeHost('select.globe_brightness', 'low', callService);
    const brightness = pickerOn(lamp, { line: () => line });
    mode.set('off');
    mode.flush();
    mode.set('on');
    brightness.set('high');
    host.leave();
    lamp.leave();
    await answers();
    expect(options()).to.deep.equal(['off']);
    finish();
    await answers();
    expect(options()).to.deep.equal(['off', 'on', 'high']);
  });
});
