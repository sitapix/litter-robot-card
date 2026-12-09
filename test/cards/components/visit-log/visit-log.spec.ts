import {
  LitterRobotVisitLog,
  VISITS_SHOWN,
} from '@cards/components/visit-log/visit-log';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { PetReport } from '@type/types';
import { expect } from 'chai';
import { html } from 'lit';
import { stub, useFakeTimers, type SinonStub } from 'sinon';

describe('visit-log.ts (LitterRobotVisitLog)', () => {
  const pets: PetReport[] = [
    { id: 'a', name: 'Ada', visits: 'sensor.ada_visits' },
    { id: 'b', name: 'Bo', visits: 'sensor.bo_visits' },
  ];

  let callWS: SinonStub;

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
    callWS = stub();
  });

  it('asks for the history of the visit sensors since midnight', async () => {
    callWS.resolves({});
    await mount();

    const request = callWS.firstCall.args[0] as Record<string, unknown>;
    expect(request.type).to.equal('history/history_during_period');
    expect(request.entity_ids).to.deep.equal([
      'sensor.ada_visits',
      'sensor.bo_visits',
    ]);
    expect(request.significant_changes_only).to.equal(false);
    const start = new Date(request.start_time as string);
    expect([start.getHours(), start.getMinutes()]).to.deep.equal([0, 0]);
  });

  it('lists who went and when, most recent first', async () => {
    callWS.resolves({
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

  it('folds a busy day to the latest visits until asked for all', async () => {
    const total = VISITS_SHOWN + 3;
    callWS.resolves({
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
    expect(el.shadowRoot!.querySelector('.more')).to.be.null;
  });

  it('offers nothing more when the whole day fits', async () => {
    callWS.resolves({
      'sensor.ada_visits': [
        { s: '0', lu: today(0, 0) },
        { s: '1', lu: today(0, 5) },
      ],
    });
    const el = await mount();
    expect(el.shadowRoot!.querySelector('.more')).to.be.null;
  });

  it('says so when nobody has been today', async () => {
    callWS.resolves({});
    const el = await mount();
    expect(el.shadowRoot!.querySelector('.note')?.textContent).to.equal(
      'Nothing yet today.',
    );
  });

  it('says so when the history cannot be read', async () => {
    callWS.rejects(new Error('recorder off'));
    const el = await mount();
    const note = el.shadowRoot!.querySelector('.note')!;
    expect(note.textContent).to.include('Couldn’t load today’s activity.');

    // and offers another go, which clears the notice when it works
    callWS.resolves({});
    note.querySelector('button')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.note')?.textContent).to.equal(
      'Nothing yet today.',
    );
  });

  it('reads the day again once the recorder has had time to write a visit', async () => {
    const clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      callWS.resolves({});
      const el = await mount();
      // opening the list is one read: no change prompted it
      clock.tick(8000);
      expect(callWS.callCount).to.equal(1);

      // a visit is read once the sensors are still, and once more after the
      // recorder has had time to write it
      el.hass = hass({ 'sensor.ada_visits': '1' });
      await el.updateComplete;
      await clock.tickAsync(150);
      expect(callWS.callCount).to.equal(2);
      await clock.tickAsync(8000);
      expect(callWS.callCount).to.equal(3);
    } finally {
      clock.restore();
    }
  });

  it('reads the day again when a clean cycle finishes, and not for other statuses', async () => {
    const clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      callWS.resolves({});
      const el = await mount(pets, 'offline');
      // a read asks for the pets' counters and the robot's status apart
      const reads = () => callWS.callCount / 2;
      expect(reads()).to.equal(1);
      const report = async (status: string) => {
        el.hass = hass({ 'sensor.status': status });
        await el.updateComplete;
        await clock.tickAsync(150);
      };

      // coming back online settles the robot, but no cycle finished
      await report('rdy');
      expect(reads()).to.equal(1);

      // a cycle that ran to its end adds a row
      await report('ccp');
      expect(reads()).to.equal(1);
      await report('rdy');
      expect(reads()).to.equal(2);
    } finally {
      clock.restore();
    }
  });

  it('renders nothing and asks for nothing without visit sensors', async () => {
    const el = await mount([{ id: 'c', name: 'Cy' }]);
    expect(callWS.called).to.be.false;
    expect(el.shadowRoot!.querySelector('.log, .note')).to.be.null;
  });
});
