import '@cards/components/pet-states/pet-states';
import { DAY } from '@common/day';
import type { HomeAssistant } from '@hass/types';
import { fixture, waitUntil } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';

describe('a pet’s grouped trends', () => {
  const today = new Date().setUTCHours(0, 0, 0, 0);
  const weight = 'sensor.ada_weight';
  const visits = 'sensor.ada_visits';
  const rows = (values: (number | null)[]) =>
    values.map((value, i) => ({
      start: today - (values.length - i) * DAY,
      mean: value,
      change: value,
    }));
  const show = async (callWS: ReturnType<typeof vi.fn>, both = false) => {
    const hass = {
      language: 'en',
      config: { time_zone: 'UTC' },
      connection: {},
      callWS,
    } as unknown as HomeAssistant;
    const week = await fixture<HTMLElementTagNameMap['litter-robot-pet-week']>(
      html`<litter-robot-pet-week .hass=${hass} .active=${true}
        .pet=${{ id: 'ada', name: 'Ada', weight, visits }}
        .trends=${{ weight: both ? [weight] : [], visits: [visits] }} unit="kg" name="Ada"></litter-robot-pet-week>`,
    );
    await week.updateComplete;
    const root = week.shadowRoot!;
    const readings = () =>
      Array.from(root.querySelectorAll('.metric b'), (el) =>
        el.textContent.trim(),
      );
    return { week, root, readings };
  };

  it('averages recorded days, with a mark for zero and gaps for missing days', async () => {
    const callWS = vi.fn().mockResolvedValue({
      [visits]: rows([null, null, null, null, 0, null, 3]),
    });
    const { root, readings } = await show(callWS);
    expect(readings()).toEqual(['1.5 / day']);
    expect(
      root.querySelector('.plot')?.getAttribute('aria-valuetext'),
    ).toContain('Visits 1.5 / day 2/7 days');
    // the chart takes its own drags, so a sheet never pulls from it
    expect(root.querySelector('.plot[data-own-drag]')).not.toBeNull();
    expect(root.querySelectorAll('.bars rect')).toHaveLength(2);
    expect(root.querySelectorAll('.bars rect[data-zero]')).toHaveLength(1);
    expect(
      Array.from(root.querySelectorAll('td'), (cell) =>
        cell.textContent.trim(),
      ),
    ).toEqual(['—', '—', '—', '—', '0', '—', '3']);
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('keeps the pager on empty and quiet pages and distinguishes partial zeros', async () => {
    const { root } = await show(vi.fn().mockResolvedValue({}));
    expect(root.textContent).toContain('No readings');
    expect(root.querySelector('.previous')).not.toBeNull();
    const quiet = await show(
      vi.fn().mockResolvedValue({
        [weight]: rows(Array(7).fill(4)),
        [visits]: rows(Array(7).fill(0)),
      }),
      true,
    );
    expect(quiet.root.textContent).toContain('No visits recorded');
    expect(quiet.root.textContent).toContain(
      'Weight shows the last reported value.',
    );
    expect(quiet.root.querySelector('.plot')).toBeNull();
    const partial = await show(
      vi.fn().mockResolvedValue({
        [weight]: rows(Array(7).fill(4)),
        [visits]: rows([0, 0, 0, null, 0, 0, 0]),
      }),
      true,
    );
    expect(partial.readings()).toEqual(['4.00 kg', '0 / day']);
    expect(partial.root.textContent).toContain('6/7 days');
  });

  it('can clear a calendar selection even on a page with no readings', async () => {
    const callWS = vi.fn().mockResolvedValue({});
    const { root, week } = await show(callWS);
    const input = root.querySelector('input')!;
    input.valueAsNumber = today - DAY;
    input.dispatchEvent(new Event('change'));
    await week.updateComplete;
    expect(root.querySelector('.plot')).toBeNull();
    root.querySelector<HTMLButtonElement>('.clear')!.click();
    await week.updateComplete;
    expect(input.value).toBe('');
    expect(root.activeElement).toBe(input);
    expect(root.querySelector('.clear')).toBeNull();
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('keeps visits readable while weight loads and retries only the failed read', async () => {
    let fail!: (reason: Error) => void;
    const pending = new Promise((_, reject) => {
      fail = reject;
    });
    const callWS = vi
      .fn()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce({ [visits]: rows([1, 0, 0, 2, 0, 0, 3]) })
      .mockResolvedValueOnce({
        [weight]: rows([4.1, 4.2, null, 4.4, 4.3, 4.1, 4.2]),
      });
    const { root, readings } = await show(callWS, true);
    expect(root.textContent).toContain('Loading history');
    expect(readings()).toEqual(['0.9 / day']);
    fail(new Error('unavailable'));
    await waitUntil(() => !!root.querySelector('.notice button'));
    root.querySelector<HTMLButtonElement>('.notice button')!.click();
    await waitUntil(() => readings().length === 2);
    expect(callWS.mock.calls.map((call) => call[0].types)).toEqual([
      ['mean'],
      ['change'],
      ['mean'],
    ]);
    expect(readings()).toEqual(['4.22 kg', '0.9 / day']);
    expect(root.querySelectorAll('.trace')).toHaveLength(2);
    expect(root.querySelector('[role="status"]')).toBeNull();
  });

  it('reads each page once, ignores stale results and keeps day changes local', async () => {
    let finish!: (value: object) => void;
    const prior = new Promise((resolve) => {
      finish = resolve;
    });
    const current = { [visits]: rows(Array(30).fill(3)) };
    const callWS = vi
      .fn()
      .mockResolvedValueOnce(current)
      .mockResolvedValueOnce(current)
      .mockReturnValueOnce(prior);
    const { week, root, readings } = await show(callWS);
    const click = (selector: string) =>
      root.querySelector<HTMLButtonElement>(selector)!.click();
    click('.ranges button:last-child');
    await waitUntil(() => root.querySelectorAll('tbody tr').length === 30);
    expect(callWS.mock.calls[1]?.[0].start_time).toBe(
      new Date(today - 31 * DAY).toISOString(),
    );
    const input = root.querySelector('input')!;
    const pick = (daysAgo: number) => {
      input.valueAsNumber = today - daysAgo * DAY;
      input.dispatchEvent(new Event('change'));
    };
    pick(19);
    await week.updateComplete;
    expect(readings()).toEqual(['3']);
    expect(root.querySelector('.plot')?.getAttribute('aria-valuenow')).toBe(
      '12',
    );
    click('.clear');
    await week.updateComplete;
    expect(readings()).toEqual(['3 / day']);
    expect(callWS).toHaveBeenCalledTimes(2);
    pick(31);
    await week.updateComplete;
    expect(callWS.mock.calls[2]?.[0].start_time).toBe(
      new Date(today - 61 * DAY).toISOString(),
    );
    click('.next');
    await waitUntil(() => readings().length > 0);
    finish({});
    await new Promise((resolve) => setImmediate(resolve));
    expect(readings()).toEqual(['3 / day']);
    click('.ranges button:first-child');
    await waitUntil(() => root.querySelectorAll('tbody tr').length === 7);
    expect(callWS).toHaveBeenCalledTimes(3);
  });

  it('keeps an older selected date in view across ranges and clears it locally', async () => {
    const callWS = vi.fn().mockResolvedValue({
      [weight]: rows(Array(30).fill(4)),
      [visits]: rows(Array.from({ length: 30 }, (_, i) => i + 1)),
    });
    const { week, root, readings } = await show(callWS, true);
    const [seven, thirty] =
      root.querySelectorAll<HTMLButtonElement>('.ranges button');
    const input = root.querySelector('input')!;
    const index = () =>
      root.querySelector('.plot')?.getAttribute('aria-valuenow');
    thirty!.click();
    await waitUntil(() => root.querySelectorAll('tbody tr').length === 30);
    input.valueAsNumber = today - 19 * DAY;
    input.dispatchEvent(new Event('change'));
    await week.updateComplete;
    expect(index()).toBe('12');
    expect(root.querySelectorAll('.axis span')).toHaveLength(4);
    const day = root.querySelector('.clear bdi')!.textContent;
    expect(readings()).toEqual(['4.00 kg', '12']);
    expect(root.querySelector('.ranges button')).toBe(seven);
    seven!.click();
    await waitUntil(() => index() === '3');
    expect(root.querySelectorAll('.axis span')).toHaveLength(7);
    expect(root.querySelector('.clear bdi')!.textContent).toBe(day);
    expect(readings()).toEqual(['4.00 kg', '12']);
    expect(root.querySelectorAll('.marker')).toHaveLength(2);
    expect(callWS).toHaveBeenCalledTimes(6);
    thirty!.click();
    await waitUntil(() => index() === '12');
    expect(root.querySelector('.clear bdi')!.textContent).toBe(day);
    thirty!.click();
    await week.updateComplete;
    expect(index()).toBe('0');
    expect(input.value).toBe('');
    expect(readings()).toEqual(['4.00 kg', '15.5 / day']);
    expect(callWS).toHaveBeenCalledTimes(6);
  });

  it('ticks once when a touch drag reaches a different day, even across a gap', async () => {
    const callWS = vi.fn().mockResolvedValue({
      [weight]: rows([4, 4.1, 4, null, 4, 4.2, 4.3]),
      [visits]: rows([1, 2, 3, null, 5, 6, 7]),
    });
    const { week, root, readings } = await show(callWS, true);
    const plot = root.querySelector<HTMLElement>('.plot')!;
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 300, 120),
    );
    Object.assign(plot, { setPointerCapture: vi.fn() });
    const pointer = (type: string, x: number, pointerType = 'touch') =>
      plot.dispatchEvent(
        new PointerEvent(type, {
          pointerType,
          pointerId: 1,
          isPrimary: true,
          button: 0,
          clientX: x,
        }),
      );
    const ticks: unknown[] = [];
    const listen = (event: Event) => ticks.push((event as CustomEvent).detail);
    window.addEventListener('haptic', listen);
    try {
      pointer('pointermove', 150, 'mouse');
      pointer('pointerleave', 300, 'mouse');
      pointer('pointerdown', 10);
      pointer('pointermove', 20);
      expect(ticks).toEqual([]);
      pointer('pointermove', 150);
      pointer('pointermove', 152);
      await week.updateComplete;
      expect(ticks).toEqual(['selection']);
      expect(readings()).toEqual(['—', '—']);
      const day = root.querySelector('.axis span:nth-child(4)')!.textContent;
      expect(root.querySelector('.preview .weekday')!.textContent).toBe(day);
      expect(plot.getAttribute('aria-valuetext')).toContain(day);
      pointer('pointermove', 295);
      pointer('pointermove', 350);
      pointer('pointerup', 350);
      await week.updateComplete;
      expect(readings()).toEqual(['4.30 kg', '7']);
      expect(root.querySelector('.clear')).not.toBeNull();
      pointer('pointerdown', 10);
      pointer('pointercancel', 10);
      await week.updateComplete;
      expect(readings()).toEqual(['4.30 kg', '7']);
      expect(ticks).toEqual(['selection', 'selection']);
      expect(callWS).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener('haptic', listen);
    }
  });

  it('moves the selection with the keyboard and keeps Escape from the sheet', async () => {
    const callWS = vi.fn().mockResolvedValue({
      [visits]: rows([1, 2, 3, 4, 5, 6, 7]),
    });
    const { week, root, readings } = await show(callWS);
    await waitUntil(() => !!root.querySelector('.plot'));
    const plot = root.querySelector<HTMLElement>('.plot')!;
    const escaped = vi.fn();
    week.addEventListener('keydown', escaped);
    const press = async (key: string) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      plot.dispatchEvent(event);
      await week.updateComplete;
      return event.defaultPrevented;
    };
    const index = () => plot.getAttribute('aria-valuenow');
    expect(await press('End')).toBe(true);
    expect(index()).toBe('7');
    expect(readings()).toEqual(['7']);
    await press('ArrowLeft');
    expect(index()).toBe('6');
    expect(root.querySelectorAll('rect[data-selected]')).toHaveLength(1);
    expect(root.querySelector('.clear')).not.toBeNull();
    expect(await press('Home')).toBe(true);
    expect(index()).toBe('0');
    expect(await press('Enter')).toBe(false);
    expect(escaped).toHaveBeenCalledTimes(4);
    await press('ArrowRight');
    expect(index()).toBe('1');
    expect(await press('Escape')).toBe(true);
    expect(index()).toBe('0');
    expect(root.activeElement).toBe(plot);
    expect(escaped).toHaveBeenCalledTimes(5);
    // with no day shown, Escape is the sheet's
    expect(await press('Escape')).toBe(false);
    expect(escaped).toHaveBeenCalledTimes(6);
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('defers history until opening a cat and shares a batch across cats', async () => {
    const pets = ['ada', 'bo'].map((name) => ({
      id: name,
      name,
      weight: `sensor.${name}_weight`,
      visits: `sensor.${name}_visits`,
    }));
    const callWS = vi
      .fn()
      .mockResolvedValue({ [weight]: rows([5]), [visits]: rows([3]) });
    const hass = {
      language: 'en',
      config: { time_zone: 'UTC' },
      connection: {},
      callWS,
      states: {},
    };
    const trends = {
      weight: pets.map((p) => p.weight),
      visits: pets.map((p) => p.visits),
    };
    const list = await fixture<
      HTMLElementTagNameMap['litter-robot-pet-states']
    >(
      html`<litter-robot-pet-states .hass=${hass} .pets=${pets} .trends=${trends}></litter-robot-pet-states>`,
    );
    expect(callWS).not.toHaveBeenCalled();
    for (const item of list.shadowRoot!.querySelectorAll('details')) {
      item.open = true;
      await waitUntil(
        () => item.querySelector('litter-robot-pet-week')!.active,
      );
    }
    expect(callWS.mock.calls.map((call) => call[0].statistic_ids)).toEqual([
      trends.weight,
      trends.visits,
    ]);
    const [ada, bo] = list.shadowRoot!.querySelectorAll(
      'litter-robot-pet-week',
    );
    const history = (element: typeof ada) => element!.shadowRoot!;
    history(ada)
      .querySelector<HTMLButtonElement>('.ranges button:last-child')!
      .click();
    await waitUntil(
      () => history(ada).querySelectorAll('tbody tr').length === 30,
    );
    expect(history(bo).querySelector('[aria-pressed=true]')?.textContent).toBe(
      '7D',
    );
    expect(callWS).toHaveBeenCalledTimes(4);
    history(bo)
      .querySelector<HTMLButtonElement>('.ranges button:last-child')!
      .click();
    await bo!.updateComplete;
    expect(callWS).toHaveBeenCalledTimes(4);
  });
});
