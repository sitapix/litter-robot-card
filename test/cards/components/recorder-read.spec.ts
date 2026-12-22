import { RecorderRead } from '@cards/components/recorder-read';
import {
  ACTIVITY_TODAY,
  type ActivityAsked,
  LAST_VISITS,
  PET_WEEK,
  type WeekAsked,
} from '@delegates/utils/recorder-views';
import type { HomeAssistant } from '@hass/types';
import type { PetReport } from '@type/types';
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

/** Stands in for an element: it holds a `hass` and updates as Lit would. */
class Host {
  private readonly _controllers: ReactiveController[] = [];

  constructor(public hass: HomeAssistant) {}

  readonly updateComplete = Promise.resolve(true);

  addController(controller: ReactiveController): void {
    this._controllers.push(controller);
  }

  removeController(): void {}

  requestUpdate(): void {
    void Promise.resolve().then(() => this.update());
  }

  update(): void {
    for (const controller of this._controllers) controller.hostUpdate?.();
  }

  connect(): void {
    for (const controller of this._controllers) controller.hostConnected?.();
    this.update();
  }

  disconnect(): void {
    for (const controller of this._controllers) controller.hostDisconnected?.();
  }

  /** Hands over a new `hass`, as the card does, and updates. */
  set(hass: HomeAssistant): void {
    this.hass = hass;
    this.update();
  }
}

/** A sensor's state, with its unit when it has one. */
interface Reading {
  state: string;
  unit?: string;
}

describe('recorder-read.ts', () => {
  let callWS: Mock;
  let connection: object;

  /** A house on the shared connection, in a time zone, with these states. */
  const house = (
    states: Record<string, string | Reading> = {},
    { zone = 'UTC', on = connection }: { zone?: string; on?: object } = {},
  ): HomeAssistant =>
    ({
      callWS,
      connection: on,
      config: { time_zone: zone },
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, reading]) => {
          const { state, unit } =
            typeof reading === 'string' ? { state: reading } : reading;
          return [
            entity_id,
            { entity_id, state, attributes: { unit_of_measurement: unit } },
          ];
        }),
      ),
    }) as unknown as HomeAssistant;

  /** Lets every answer on its way land. */
  const answered = () => new Promise((resolve) => setImmediate(resolve));

  beforeEach(() => {
    vi.useFakeTimers({
      now: Date.parse('2026-12-09T12:00:00Z'),
      // setImmediate stays real, to let answers land
      toFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'Date',
      ],
      // jsdom clears its own frame timer on its own schedule
      shouldClearNativeTimers: true,
    });
    callWS = vi.fn().mockResolvedValue({});
    // each test reads through its own connection, so none shares another's reads
    connection = {};
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('today’s activity', () => {
    const pets: PetReport[] = [
      { id: 'a', name: 'Ada', visits: 'sensor.ada_visits' },
      { id: 'b', name: 'Bo', visits: 'sensor.bo_visits' },
    ];

    const show = (hass: HomeAssistant, asked: ActivityAsked = { pets }) => {
      const host = new Host(hass);
      const read = new RecorderRead(host, ACTIVITY_TODAY, () => asked);
      host.connect();
      return { host, read };
    };

    it('reads the day at once, the pets and the robot in one request', async () => {
      show(house({ 'sensor.status': 'rdy' }), {
        pets,
        statuses: ['sensor.status'],
      });
      expect(callWS).toHaveBeenCalledTimes(1);
      expect(callWS.mock.calls[0]![0]).to.deep.include({
        type: 'history/history_during_period',
        start_time: '2026-12-09T00:00:00.000Z',
        entity_ids: ['sensor.ada_visits', 'sensor.bo_visits', 'sensor.status'],
        significant_changes_only: false,
      });

      // with no prompt, the first read stays the only one
      await vi.advanceTimersByTimeAsync(8000);
      expect(callWS).toHaveBeenCalledTimes(1);
    });

    it('reads a visit once the sensors are still, and again once the recorder has written it', async () => {
      const { host } = show(house({ 'sensor.ada_visits': '0' }));

      host.set(house({ 'sensor.ada_visits': '1' }));
      await vi.advanceTimersByTimeAsync(100);
      // a second visit before the sensors are still restarts the wait
      host.set(house({ 'sensor.ada_visits': '2' }));
      await vi.advanceTimersByTimeAsync(149);
      expect(callWS).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(callWS).toHaveBeenCalledTimes(2);

      await vi.advanceTimersByTimeAsync(7999);
      expect(callWS).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(callWS).toHaveBeenCalledTimes(3);
    });

    it('confirms a visit that arrives with the first update of a new day', async () => {
      vi.setSystemTime(Date.parse('2026-12-09T23:59:59Z'));
      const { host } = show(house({ 'sensor.ada_visits': '0' }));
      await answered();
      vi.setSystemTime(Date.parse('2026-12-10T00:00:02Z'));
      host.set(house({ 'sensor.ada_visits': '1' }));
      expect(callWS).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(8500);
      expect(callWS).toHaveBeenCalledTimes(3);
      expect(callWS.mock.calls[2]![0].start_time).to.equal(
        '2026-12-10T00:00:00.000Z',
      );
    });

    it('waits for a positive counter and shares the history read with a visit log', async () => {
      const quiet = house({ 'sensor.ada_visits': '0' });
      const host = new Host(quiet);
      const read = new RecorderRead(host, LAST_VISITS, () => ({ pets }));
      host.connect();
      await answered();
      expect(callWS).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
      const visit = house({ 'sensor.ada_visits': '1' });
      host.set(visit);
      show(visit);
      expect(callWS).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(8500);
      expect(callWS).toHaveBeenCalledTimes(2);
      host.set(quiet);
      expect(read.value).toBeUndefined();
    });

    it('refreshes the shared log when the second robot finishes a cycle', async () => {
      const { host } = show(house({ 'sensor.a': 'rdy', 'sensor.b': 'ccp' }), {
        pets,
        statuses: ['sensor.a', 'sensor.b'],
      });
      host.set(house({ 'sensor.a': 'rdy', 'sensor.b': 'rdy' }));
      await vi.advanceTimersByTimeAsync(150);
      expect(callWS).toHaveBeenCalledTimes(2);
      expect(callWS.mock.calls[1]![0].entity_ids).toEqual([
        'sensor.ada_visits',
        'sensor.bo_visits',
        'sensor.a',
        'sensor.b',
      ]);
    });

    it('reads again only when a clean cycle finishes, or may have', async () => {
      const { host } = show(house({ 'sensor.status': 'p' }), {
        pets,
        statuses: ['sensor.status'],
      });
      const report = async (status: string) => {
        host.set(house({ 'sensor.status': status }));
        await vi.advanceTimersByTimeAsync(150);
      };

      // a pause that ends settles the robot, but no cycle finished
      await report('rdy');
      expect(callWS).toHaveBeenCalledTimes(1);

      // a cycle that ran to its end adds a row
      await report('ccp');
      expect(callWS).toHaveBeenCalledTimes(1);
      await report('rdy');
      expect(callWS).toHaveBeenCalledTimes(2);

      // one may have finished behind an interruption or a gap
      let reads = 2;
      for (const was of ['csi', 'offline', 'unavailable']) {
        await vi.advanceTimersByTimeAsync(10_000);
        reads = callWS.mock.calls.length;
        await report(was);
        expect(callWS, was).toHaveBeenCalledTimes(reads);
        await report('rdy');
        expect(callWS, was).toHaveBeenCalledTimes(reads + 1);
      }
    });

    it('reads the new day when the day turns on a dashboard left open', async () => {
      vi.setSystemTime(Date.parse('2026-12-09T23:55:00Z'));
      show(house());

      await vi.advanceTimersByTimeAsync(600_000);
      expect(callWS).toHaveBeenCalledTimes(2);
      expect(callWS.mock.calls[1]![0].start_time).to.equal(
        '2026-12-10T00:00:00.000Z',
      );
    });

    it('clears the old robot’s events while waiting for the new robot', async () => {
      const now = Date.now() / 1000;
      callWS.mockResolvedValueOnce({
        'sensor.first': [
          { s: 'ccp', lu: now - 60 },
          { s: 'rdy', lu: now },
        ],
      });
      const question = { pets: [], statuses: ['sensor.first'] };
      const { host, read } = show(house(), question);
      await answered();
      expect(read.value).to.have.length(1);
      question.statuses = ['sensor.second'];
      host.set(house());
      expect(read.value).to.be.undefined;
      expect(read.pending).to.be.true;
      await answered();
      expect(read.value).to.deep.equal([]);
    });

    it('reads afresh when it comes back on the page', async () => {
      const { host } = show(house());
      host.disconnect();
      // what happened while it was away went unheard
      await vi.advanceTimersByTimeAsync(60_000);
      expect(callWS).toHaveBeenCalledTimes(1);

      host.connect();
      expect(callWS).toHaveBeenCalledTimes(2);
    });

    it('shares one read between the logs on a connection', () => {
      show(house());
      show(house());
      expect(callWS).toHaveBeenCalledTimes(1);

      show(house({}, { on: {} }));
      expect(callWS).toHaveBeenCalledTimes(2);
    });
  });

  describe('the week', () => {
    const weight = 'sensor.mabel_weight';
    const asked: WeekAsked = { entities: [weight], metric: 'weight' };

    const show = (hass: HomeAssistant) => {
      const host = new Host(hass);
      const read = new RecorderRead(host, PET_WEEK, () => asked);
      host.connect();
      return { host, read };
    };

    it('shares one read between the trends on a connection, for a while', async () => {
      show(house({ [weight]: { state: '4.2', unit: 'kg' } }));
      show(house({ [weight]: { state: '4.2', unit: 'kg' } }));
      await answered();
      expect(callWS).toHaveBeenCalledTimes(1);
      expect(callWS.mock.calls[0]![0]).to.deep.include({
        type: 'recorder/statistics_during_period',
        statistic_ids: [weight],
        types: ['mean'],
      });

      // a trend opened a minute later is handed the same week
      await vi.advanceTimersByTimeAsync(60_000);
      const late = show(house({ [weight]: { state: '4.2', unit: 'kg' } }));
      await answered();
      expect(callWS).toHaveBeenCalledTimes(1);
      expect(late.read.value?.readings[weight]).to.have.length(7);

      // another connection reads for itself
      show(house({ [weight]: { state: '4.2', unit: 'kg' } }, { on: {} }));
      expect(callWS).toHaveBeenCalledTimes(2);
    });

    it('reads a new week for a changed unit and keeps it through a new reading', async () => {
      const { host } = show(house({ [weight]: { state: '4.2', unit: 'kg' } }));
      await answered();

      host.set(house({ [weight]: { state: '4.3', unit: 'kg' } }));
      expect(callWS).toHaveBeenCalledTimes(1);

      host.set(house({ [weight]: { state: '9.5', unit: 'lb' } }));
      expect(callWS).toHaveBeenCalledTimes(2);
    });

    it('reads a new week when the server’s time zone changes', async () => {
      const utc = house();
      const { host, read } = show(utc);
      await answered();

      host.hass = house({}, { zone: 'America/Chicago' });
      expect(read.hassChanged(utc)).to.be.true;
      host.update();
      expect(callWS).toHaveBeenCalledTimes(2);
    });

    it('ignores a new hass that changes nothing it reads', async () => {
      const before = house({ 'sensor.elsewhere': 'on' });
      const { host, read } = show(before);
      await answered();

      host.hass = house({ 'sensor.elsewhere': 'off' });
      expect(read.hassChanged(before)).to.be.false;
      host.update();
      expect(callWS).toHaveBeenCalledTimes(1);
    });

    it('reads the new week when the day turns', async () => {
      vi.setSystemTime(Date.parse('2026-12-09T23:55:00Z'));
      show(house());
      await answered();

      await vi.advanceTimersByTimeAsync(600_000);
      expect(callWS).toHaveBeenCalledTimes(2);
    });

    it('says when a read failed, and reads again when asked', async () => {
      callWS.mockRejectedValue(new Error('recorder off'));
      const { read } = show(house());
      expect(read.pending).to.be.true;
      await answered();
      expect(read.pending).to.be.false;
      expect(read.error).to.be.an('error');
      expect(read.value).to.be.undefined;

      callWS.mockResolvedValue({
        [weight]: [{ start: Date.parse('2026-12-08T00:00:00Z'), mean: 4.2 }],
      });
      read.retry();
      expect(read.pending).to.be.true;
      await answered();
      expect(callWS).toHaveBeenCalledTimes(2);
      expect(read.pending).to.be.false;
      expect(read.error).to.be.undefined;
      expect(read.value?.readings[weight]?.at(-1)).to.equal(4.2);
    });

    it('keeps only the later of two reads', async () => {
      let answerFirst!: (week: object) => void;
      callWS.mockReturnValueOnce(
        new Promise((resolve) => {
          answerFirst = resolve;
        }),
      );
      const utc = house();
      const { host, read } = show(utc);

      host.set(house({}, { zone: 'America/Chicago' }));
      await answered();
      const later = read.value;
      expect(later).to.exist;

      answerFirst({
        [weight]: [{ start: Date.parse('2026-12-08T00:00:00Z'), mean: 9 }],
      });
      await answered();
      expect(read.value).to.equal(later);
    });
  });
});
