import '@cards/components/pet-states/pet-states';
import type { WeekRead } from '@cards/components/pet-states/week';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';

describe('a pet’s grouped trends', () => {
  const days = Array.from({ length: 7 }, (_, i) => Date.UTC(2026, 11, i + 1));
  const read = (values: (number | null)[]): WeekRead => ({
    series: { days, values },
    pending: false,
    error: false,
    retry: vi.fn(),
  });
  const show = async (visits: WeekRead, weight?: WeekRead) => {
    const hass = { language: 'en' } as HomeAssistant;
    const week = await fixture<HTMLElementTagNameMap['litter-robot-pet-week']>(
      html`<litter-robot-pet-week .hass=${hass} .visits=${visits} .weight=${weight} unit="kg" name="Ada"></litter-robot-pet-week>`,
    );
    const root = week.shadowRoot!;
    const readings = () =>
      Array.from(root.querySelectorAll('.metric b'), (el) => el.textContent);
    return { week, root, readings };
  };

  it('shows the recorded sum and coverage, keeping gaps separate from zero', async () => {
    const { week, root, readings } = await show(
      read([null, null, null, null, 0, null, 3]),
    );
    expect(readings()).toEqual(['3 · 2/7 days']);
    expect(
      root.querySelector('.plot')?.getAttribute('aria-valuetext'),
    ).toContain('Visits 3 · 2/7 days');
    expect(
      Array.from(root.querySelectorAll('td'), (cell) =>
        cell.textContent.trim(),
      ),
    ).toEqual(['—', '—', '—', '—', '0', '—', '3']);
    week.visits = read([1, 0, 0, 2, 0, 0, 3]);
    await week.updateComplete;
    expect(readings()).toEqual(['6 total']);
  });

  it('distinguishes an empty week, seven recorded zeros and a partial week of zeros', async () => {
    const { week, root, readings } = await show(read(days.map(() => null)));
    expect(root.textContent).toContain('No readings');
    week.visits = read(days.map(() => 0));
    week.weight = read(days.map(() => 4));
    await week.updateComplete;
    expect(root.textContent).toContain('No visits recorded');
    expect(root.textContent).toContain('Weight shows the last reported value.');
    expect(root.querySelector('.plot')).toBeNull();
    week.visits = read([0, 0, 0, null, 0, 0, 0]);
    await week.updateComplete;
    expect(readings()).toEqual(['4.00 kg', '0 · 6/7 days']);
  });

  it('keeps visits readable while weight loads and retries only the failed read', async () => {
    const visits = read([1, 0, 0, 2, 0, 0, 3]);
    const retry = vi.fn();
    const { week, root, readings } = await show(visits, {
      series: undefined,
      pending: true,
      error: false,
      retry,
    });
    expect(root.textContent).toContain('Loading history');
    expect(readings()).toEqual(['6 total']);
    week.weight = { series: undefined, pending: false, error: true, retry };
    await week.updateComplete;
    root.querySelector('button')!.click();
    expect(retry).toHaveBeenCalledOnce();
    expect(visits.retry).not.toHaveBeenCalled();
    week.weight = read([4.1, 4.2, null, 4.4, 4.3, 4.1, 4.2]);
    await week.updateComplete;
    expect(readings()).toEqual(['4.10–4.40 kg', '6 total']);
    expect(root.querySelector('[role="status"]')).toBeNull();
  });
});
