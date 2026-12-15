import {
  type LitterRobotVisitLog,
  VISITS_SHOWN,
} from '@cards/components/visit-log/visit-log';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { PetReport } from '@type/types';
import { html } from 'lit';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

describe('visit-log.ts (LitterRobotVisitLog)', () => {
  const pets: PetReport[] = [
    { id: 'a', name: 'Ada', visits: 'sensor.ada_visits' },
    { id: 'b', name: 'Bo', visits: 'sensor.bo_visits' },
  ];

  let callWS: Mock;

  /** The house, with these entities in these states. */
  const hass = (states: Record<string, string> = {}): HomeAssistant =>
    ({
      callWS,
      locale: { language: 'en', time_format: '24' },
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, state]) => [
          entity_id,
          { entity_id, state, attributes: {} },
        ]),
      ),
    }) as unknown as HomeAssistant;

  const mount = async (
    list = pets,
    status?: string,
  ): Promise<LitterRobotVisitLog> => {
    const el = await fixture<LitterRobotVisitLog>(
      html`<litter-robot-visit-log
        .hass=${hass(status ? { 'sensor.status': status } : {})}
        .pets=${list}
        .statusEntity=${status ? 'sensor.status' : null}
      ></litter-robot-visit-log>`,
    );
    // let the history request settle and the result render
    await Promise.resolve();
    await el.updateComplete;
    await el.updateComplete;
    return el;
  };

  // seconds since the epoch for a time today, so it falls inside the window
  const today = (hours: number, minutes: number): number => {
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.getTime() / 1000;
  };

  beforeEach(() => {
    callWS = vi.fn();
  });

  it('lists who went and when, most recent first', async () => {
    callWS.mockResolvedValue({
      'sensor.ada_visits': [
        { s: '0', lu: today(0, 0) },
        { s: '1', lu: today(0, 5) },
      ],
      'sensor.bo_visits': [
        { s: '0', lu: today(0, 0) },
        { s: '1', lu: today(0, 9) },
      ],
    });
    const el = await mount();

    const rows = [...el.shadowRoot!.querySelectorAll('.visit')].map((row) => [
      row.querySelector('.visit-name')?.textContent,
      row.querySelector('.visit-time')?.textContent,
    ]);
    expect(rows).to.deep.equal([
      ['Bo', '00:09'],
      ['Ada', '00:05'],
    ]);
  });

  it('reads only robot history without pet counters and counts completed cycles', async () => {
    callWS.mockResolvedValue({
      'sensor.status': [
        { s: 'ccp', lu: today(0, 1) },
        { s: 'rdy', lu: today(0, 2) },
        { s: 'ccp', lu: today(0, 3) },
        { s: 'p', lu: today(0, 4) },
        { s: 'ccp', lu: today(0, 5) },
        { s: 'rdy', lu: today(0, 6) },
      ],
    });
    const el = await mount([], 'rdy');
    expect(callWS.mock.calls[0]![0].entity_ids).to.deep.equal([
      'sensor.status',
    ]);
    expect(el.shadowRoot!.querySelector('h4')!.textContent).to.include(
      '2 cycles',
    );
    expect(
      [...el.shadowRoot!.querySelectorAll('.visit-time')].map(
        (t) => t.textContent,
      ),
    ).to.deep.equal(['00:06', '00:02']);
  });

  it('lists a finished clean cycle among the visits', async () => {
    callWS.mockResolvedValue({
      'sensor.ada_visits': [
        { s: '0', lu: today(0, 0) },
        { s: '1', lu: today(0, 5) },
      ],
      'sensor.status': [
        { s: 'ccp', lu: today(0, 6) },
        { s: 'rdy', lu: today(0, 8) },
      ],
    });
    const el = await mount(pets, 'rdy');

    const rows = [...el.shadowRoot!.querySelectorAll('.visit')].map((row) => [
      row.querySelector('.visit-name')?.textContent,
      !!row.querySelector('.event-sign'),
    ]);
    expect(rows).to.deep.equal([
      ['Cycle completed', true],
      ['Ada', false],
    ]);
  });

  it('folds a busy day to the latest visits until asked for all, and folds it back', async () => {
    const total = VISITS_SHOWN + 3;
    callWS.mockResolvedValue({
      'sensor.ada_visits': Array.from({ length: total + 1 }, (_, count) => ({
        s: String(count),
        lu: today(0, count),
      })),
    });
    const el = await mount();
    const rows = () => el.shadowRoot!.querySelectorAll('.visit').length;

    expect(rows()).to.equal(VISITS_SHOWN);
    const more = el.shadowRoot!.querySelector<HTMLButtonElement>('.more')!;
    expect(more.textContent?.trim()).to.equal(`Show all ${total} visits`);

    more.click();
    await el.updateComplete;
    expect(rows()).to.equal(total);
    // what was opened in place closes in place, by the same button
    expect(more.textContent?.trim()).to.equal('Show less');
    expect(more.getAttribute('aria-expanded')).to.equal('true');

    more.click();
    await el.updateComplete;
    expect(rows()).to.equal(VISITS_SHOWN);
    expect(more.textContent?.trim()).to.equal(`Show all ${total} visits`);
  });

  it('offers nothing more when the whole day fits', async () => {
    callWS.mockResolvedValue({
      'sensor.ada_visits': [
        { s: '0', lu: today(0, 0) },
        { s: '1', lu: today(0, 5) },
      ],
    });
    const el = await mount();
    expect(el.shadowRoot!.querySelector('.more')).to.be.null;
  });

  it('says so when nobody has been today', async () => {
    callWS.mockResolvedValue({});
    const el = await mount();
    expect(el.shadowRoot!.querySelector('.note')?.textContent).to.equal(
      'Nothing yet today.',
    );
  });

  it('says so when the history cannot be read', async () => {
    callWS.mockRejectedValue(new Error('recorder off'));
    const el = await mount();
    const note = el.shadowRoot!.querySelector('.note')!;
    expect(note.textContent).to.include('Couldn’t load today’s activity.');

    // and offers another go, which clears the notice when it works
    callWS.mockResolvedValue({});
    note.querySelector('button')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.note')?.textContent).to.equal(
      'Nothing yet today.',
    );
  });

  it('renders nothing and asks for nothing without visit sensors', async () => {
    const el = await mount([{ id: 'c', name: 'Cy' }]);
    expect(callWS).not.toHaveBeenCalled();
    expect(el.shadowRoot!.querySelector('.log, .note')).to.be.null;
  });
});
