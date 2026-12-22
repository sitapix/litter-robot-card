import '@cards/components/controls/controls-entity';
import { TYPING_SETTLES_MS } from '@cards/components/pending-setting';
import { deviceControls } from '@common/device-controls';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { DutyReport } from '@type/types';
import { html } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('LR5 device settings', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const duty: Partial<DutyReport> = {
    name: 'Laundry',
    night_light: 'light.globe',
    globe_light: 'select.mode',
    globe_brightness: 'select.preset',
    cycle_delay: 'select.delay',
    next_filter_replacement: 'sensor.due',
    change_filter: 'button.filter',
    reset: 'button.reset',
    sleep_schedule: {
      monday: {
        enabled: 'switch.mon',
        start: 'time.mon_start',
        end: 'time.mon_end',
      },
      tuesday: { enabled: 'switch.tue' },
    },
  };

  const entity = (state: string, attributes = {}) => ({ state, attributes });
  const mount = async (
    extraStates = {},
    callService = vi.fn().mockResolvedValue(undefined),
  ) => {
    const hass = {
      language: 'en',
      entities: {},
      connection: { subscribeMessage: () => Promise.resolve(() => {}) },
      formatEntityState: (s: { state: string }, value = s.state) =>
        value.replace(/^./, (letter) => letter.toUpperCase()),
      states: {
        'light.globe': entity('on', {
          brightness: 178,
          rgb_color: [255, 255, 255],
        }),
        'select.mode': entity('auto', { options: ['auto', 'on', 'off'] }),
        'select.preset': entity('unknown', {
          options: ['low', 'medium', 'high'],
        }),
        'select.delay': entity('7', {
          options: ['3', '7'],
          friendly_name: 'Laundry Clean cycle wait time minutes',
        }),
        'sensor.due': entity('2027-01-03T01:41:27Z'),
        'button.filter': entity('unknown'),
        ...extraStates,
      },
      callService,
    } as unknown as HomeAssistant;
    const el = await fixture(
      html`<litter-robot-controls-entity
        panel
        .hass=${hass}
        .duty=${duty}
        .controls=${deviceControls(duty, hass.states)}
      ></litter-robot-controls-entity>`,
    );
    const root = el.shadowRoot!;
    return { root, callService, hass };
  };

  it('summarizes the night light by mode and shows brightness with its slider', async () => {
    const { root, callService } = await mount();
    expect(
      root.querySelector('.controls-view')?.getAttribute('aria-label'),
    ).to.equal('Device controls for Laundry');
    const delay = root.querySelector('litter-robot-controls-entity-row')!;
    expect(
      delay.shadowRoot?.querySelector('#setting-name')?.textContent,
    ).to.equal('Cycle delay');
    expect(delay.shadowRoot?.querySelector('.value')?.textContent).to.equal(
      '7 min',
    );
    const light = root.querySelector('litter-robot-night-light')!;
    const controls = light.shadowRoot!;
    expect(
      controls.querySelector('summary .summary-value')?.textContent,
    ).to.equal('Auto');
    expect(
      controls.querySelectorAll('litter-robot-controls-entity-row'),
    ).to.have.length(1);
    expect(
      controls.querySelector('litter-robot-controls-entity-row')?.entity,
    ).to.equal('select.mode');
    controls.querySelector('summary')!.click();
    const brightness =
      controls.querySelector<HTMLInputElement>('input[type=range]')!;
    expect(controls.querySelector('output')?.textContent).to.equal('70%');
    expect(brightness.getAttribute('aria-valuetext')).to.equal('70%');
    vi.useFakeTimers();
    brightness.value = '42';
    brightness.dispatchEvent(new Event('input'));
    expect(callService).not.toHaveBeenCalled();
    brightness.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS / 2);
    await light.updateComplete;
    expect(controls.querySelector('output')?.textContent).to.equal('42%');
    // sending must not disable the slider: that would drop keyboard focus
    expect(brightness.disabled).to.be.false;
    const color =
      controls.querySelector<HTMLInputElement>('input[type=color]')!;
    color.value = '#ff8040';
    color.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS / 2);
    await light.updateComplete;
    // the well keeps the colour picked while the light catches up
    expect(color.value).to.equal('#ff8040');
    expect(callService.mock.calls).to.deep.equal([
      ['light', 'turn_on', { entity_id: 'light.globe', brightness_pct: 42 }],
      [
        'light',
        'turn_on',
        { entity_id: 'light.globe', rgb_color: [255, 128, 64] },
      ],
    ]);
  });

  it('holds the light and its mode back while a command to the other is on its way', async () => {
    let finish!: () => void;
    const send = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { root } = await mount({}, send);
    const light = root.querySelector('litter-robot-night-light')!;
    const picker = light
      .shadowRoot!.querySelector('litter-robot-controls-entity-row')!
      .shadowRoot!.querySelector('select')!;
    const range =
      light.shadowRoot!.querySelector<HTMLInputElement>('input[type=range]')!;
    vi.useFakeTimers();
    picker.value = 'off';
    picker.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(0);
    expect(range.disabled).to.be.true;
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(range.disabled).to.be.false;

    range.value = '42';
    range.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS / 2);
    expect(picker.disabled).to.be.true;
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(picker.disabled).to.be.false;
  });

  it('puts the reported brightness back and says so when a save fails', async () => {
    const send = vi.fn().mockRejectedValue(new Error('Offline'));
    const { root } = await mount({}, send);
    const light = root.querySelector('litter-robot-night-light')!;
    const brightness =
      light.shadowRoot!.querySelector<HTMLInputElement>('input[type=range]')!;
    vi.useFakeTimers();
    brightness.value = '30';
    brightness.dispatchEvent(new Event('input'));
    brightness.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(TYPING_SETTLES_MS / 2);
    await light.updateComplete;
    expect(brightness.value).to.equal('70');
    expect(
      light.shadowRoot!.querySelector('[role=status]')?.textContent,
    ).to.contain('Try again');
  });

  it('shows available weekdays and times, and sends filter replacement to its own button', async () => {
    const { root, callService } = await mount({
      'switch.mon': entity('off'),
      'time.mon_start': entity('21:00:00'),
    });
    const details = Array.from(root.querySelectorAll('details'));
    const schedule = details.find((el) =>
      el.querySelector('summary')?.textContent?.includes('Sleep schedule'),
    )!;
    schedule.querySelector('summary')!.click();
    expect(
      Array.from(
        schedule.querySelectorAll('litter-robot-controls-entity-row'),
        (row) => [row.label, row.entity],
      ),
    ).to.deep.equal([
      ['Monday', 'switch.mon'],
      ['Start time', 'time.mon_start'],
    ]);
    const maintenance = details.find((el) =>
      el.querySelector('summary')?.textContent?.includes('Filter maintenance'),
    )!;
    maintenance.querySelector('summary')!.click();
    expect(
      maintenance.querySelector('litter-robot-controls-entity-row')?.entity,
    ).to.equal('sensor.due');
    // the action sits on the sheet, paired under the group it belongs to
    expect(maintenance.querySelector('litter-robot-status-panel-item')).to.be
      .null;
    const replaced = Array.from(maintenance.closest('.paired')!.children)
      .find((el) => el.localName === 'litter-robot-status-panel-item')!
      .shadowRoot!.querySelector('button')!;
    replaced.click();
    expect(callService).not.toHaveBeenCalled();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000);
    replaced.click();
    clock.mockRestore();
    expect(callService.mock.calls[0]!).to.deep.equal([
      'button',
      'press',
      { entity_id: 'button.filter' },
    ]);
    expect(
      root.querySelector<
        HTMLElementTagNameMap['litter-robot-status-panel-item']
      >('litter-robot-status-panel-item[item-type=reset]')?.entity,
    ).to.equal('button.reset');
  });

  it('omits the weekly schedule when its registry entries have no live entities', async () => {
    const { root } = await mount();
    expect(root.textContent).not.to.contain('Sleep schedule');
  });
});
