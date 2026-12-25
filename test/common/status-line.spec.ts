import type { DutyReport } from '@/types/types';
import { setLanguage } from '@common/localize';
import { type StatusChip, statusLine } from '@common/status-line';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';
import { describe, expect, it, vi } from 'vitest';

describe('status-line.ts', () => {
  const duty = {
    name: 'Laundry',
    model: 'Litter-Robot 5',
    serial_number: 'LR5-1',
    status: 'sensor.status',
    online: 'binary_sensor.online',
    sleeping: 'binary_sensor.sleeping',
    sleep_end: 'sensor.sleep_end',
    cycle_delay: 'select.delay',
    next_filter_replacement: 'sensor.filter',
    last_seen: 'sensor.last_seen',
    drawer_removed: 'binary_sensor.drawer',
    bonnet_removed: 'binary_sensor.bonnet',
    laser_dirty: 'binary_sensor.laser',
    power_status: 'binary_sensor.power',
    hopper_status: 'sensor.hopper',
    hopper_connected: 'binary_sensor.hopper',
  } as unknown as DutyReport;

  /** A house whose entities are in these states. */
  const house = (
    states: Record<string, string>,
    language = 'en',
  ): HomeAssistant =>
    ({
      language,
      states: Object.fromEntries(
        Object.entries(states).map(([id, state]) => [
          id,
          { entity_id: id, state, attributes: {} },
        ]),
      ),
    }) as unknown as HomeAssistant;

  const line = (
    states: Record<string, string>,
    config?: Partial<Config>,
    language?: string,
  ) => statusLine(duty, house(states, language), config);

  const kinds = (chips: StatusChip[]) => chips.map(({ kind }) => kind);
  const chip = (chips: StatusChip[], kind: StatusChip['kind']) =>
    chips.find((each) => each.kind === kind);

  describe('when the time explains the status', () => {
    const now = Date.parse('2026-12-14T12:00:00Z');
    const at = (minutes: number) =>
      new Date(now + minutes * 60_000).toISOString();

    it('counts from when waiting started and stops at the estimate', () => {
      const hass = house({ 'sensor.status': 'cst', 'select.delay': '7' });
      hass.states['sensor.status']!.last_changed = at(-3.5);
      const read = (time: number) => statusLine(duty, hass, {}, time);
      const waiting = read(now);
      expect(waiting.chips[0]?.words).to.equal('Cleaning in about 4 min');
      expect(waiting.refreshAt).to.equal(now + 30_000);
      expect(read(now + 30_000).chips[0]?.words).to.equal(
        'Cleaning in about 3 min',
      );
      expect(read(now + 210_000).chips[0]?.words).to.equal('Waiting to clean');
      expect(read(now + 210_000).refreshAt).to.be.undefined;
      expect(
        statusLine(duty, hass, { show_timing: false }, now).chips[0]?.words,
      ).to.equal('Waiting to clean');
    });

    it('never guesses a wait from invalid, future or edited readings', () => {
      for (const [start, delay, edited] of [
        ['unknown', '7', at(-20)],
        [at(1), '7', at(-20)],
        [at(-1), '7', at(0)],
        [at(-2), 'unknown', at(-20)],
        [at(0), '0', at(-20)],
        [at(-2), '3 min', at(-20)],
      ] as const) {
        const hass = house({ 'sensor.status': 'cst', 'select.delay': delay });
        hass.states['sensor.status']!.last_changed = start;
        hass.states['select.delay']!.last_changed = edited;
        expect(statusLine(duty, hass, {}, now).chips[0]?.words).to.equal(
          'Waiting to clean',
        );
      }
    });

    it('formats a future sleep end in the chosen zone only while sleeping', () => {
      const hass = house({
        'sensor.status': 'rdy',
        'binary_sensor.sleeping': 'on',
        'sensor.sleep_end': at(60),
      });
      Object.assign(hass, {
        locale: { time_zone: 'server', time_format: '24', language: 'en' },
        config: { time_zone: 'America/Chicago' },
      });
      const reading = statusLine(duty, hass, {}, now);
      expect(reading.chips[0]?.words).to.equal('Sleeping until 07:00');
      expect(reading.refreshAt).to.equal(now + 3_600_000);
      expect(
        statusLine(duty, hass, { show_timing: false }, now).chips[0]?.words,
      ).to.equal('Sleeping');
      for (const end of ['unknown', at(-1), at(0), at(1600)]) {
        hass.states['sensor.sleep_end']!.state = end;
        expect(statusLine(duty, hass, {}, now).chips[0]?.words).to.equal(
          'Sleeping',
        );
      }
      hass.states['sensor.sleep_end']!.state = at(60);
      hass.states['sensor.status']!.state = 'ccp';
      expect(statusLine(duty, hass, {}, now).chips[0]?.words).to.equal(
        'Cleaning',
      );
    });

    it('leaves the wait untimed while the robot reports it is sleeping', () => {
      const hass = house({
        'sensor.status': 'cst',
        'select.delay': '7',
        'binary_sensor.sleeping': 'on',
      });
      hass.states['sensor.status']!.last_changed = at(-1);
      const reading = statusLine(duty, hass, {}, now);
      expect(reading.chips[0]?.words).to.equal('Waiting to clean');
      expect(reading.refreshAt).to.be.undefined;
    });

    it('wakes for a filter reminder between two minutes of a wait', () => {
      const hass = house({
        'sensor.status': 'cst',
        'select.delay': '7',
        'sensor.filter': at(0.5),
      });
      hass.states['sensor.status']!.last_changed = at(-1);
      expect(statusLine(duty, hass, {}, now).refreshAt).to.equal(now + 30_000);
      const due = statusLine(duty, hass, {}, now + 30_000);
      expect(kinds(due.chips)).to.deep.equal(['status', 'filter']);
      expect(due.refreshAt).to.equal(now + 60_000);
    });

    it('only reminds when due and keeps faults visible', () => {
      const hass = house({ 'sensor.status': 'rdy', 'sensor.filter': at(5) });
      const before = statusLine(duty, hass, {}, now);
      expect(kinds(before.chips)).to.deep.equal(['status']);
      expect(before.refreshAt).to.equal(now + 300_000);
      const due = now + 300_000;
      const reading = statusLine(duty, hass, {}, due);
      expect(kinds(reading.chips)).to.deep.equal(['filter']);
      expect(reading.chips[0]).to.include({
        words: 'Replace filter',
        entity: 'sensor.filter',
        attention: true,
      });
      expect(
        statusLine(duty, hass, { show_filter_reminder: false }, due).chips[0]
          ?.kind,
      ).to.equal('status');
      hass.states['sensor.status']!.state = 'hpf';
      expect(kinds(statusLine(duty, hass, {}, due).chips)).to.deep.equal([
        'status',
        'filter',
      ]);
      for (const date of ['unknown', 'unavailable', '7', '']) {
        hass.states['sensor.filter']!.state = date;
        expect(kinds(statusLine(duty, hass, {}, due).chips)).to.deep.equal([
          'status',
        ]);
      }
    });
  });

  describe('the robot', () => {
    it('shows the status of a robot with nothing wrong, quietly and with no sign', () => {
      const { chips, wasteCueSaid } = line({ 'sensor.status': 'rdy' });
      expect(kinds(chips)).to.deep.equal(['status']);
      const [status] = chips;
      expect(status).to.include({
        entity: 'sensor.status',
        attention: false,
        quiet: true,
      });
      expect(status!.sign).to.be.undefined;
      expect(status!.advice).to.be.undefined;
      // Home Assistant has the words for Ready
      expect(status!.words).to.have.nested.property('state.state', 'rdy');
      expect(wasteCueSaid).to.be.false;
    });

    it('signs a status at work, and sets one that needs the owner in full ink', () => {
      // a robot at work has news, so its status is not set quiet
      expect(chip(line({ 'sensor.status': 'ccp' }).chips, 'status')!.quiet).to
        .be.undefined;
      expect(
        chip(line({ 'sensor.status': 'ccp' }).chips, 'status'),
      ).to.have.nested.property('sign.symbol', 'cycle');
      expect(chip(line({ 'sensor.status': 'dfs' }).chips, 'status')?.attention)
        .to.be.true;
    });

    it('keeps the remaining cycles separate from the drawer warning', async () => {
      // The card loads the viewer's language before drawing the translated status.
      setLanguage('fr-CA');
      await vi.dynamicImportSettled();
      setLanguage('en');

      for (const [code, language, words, countdown] of [
        ['df1', 'en', 'Drawer almost full', '2 cycles left'],
        ['df2', 'en', 'Drawer almost full', '1 cycle left'],
        ['DF1', 'fr-CA', 'Tiroir presque plein', 'Encore 2 cycles'],
      ] as const) {
        const [status] = line({ 'sensor.status': code }, {}, language).chips;
        expect(status, code).to.include({ attention: true, words, countdown });
      }
      const [fallback] = line({ 'sensor.status': 'df2' }, {}, 'ja').chips;
      expect(fallback?.words).to.have.nested.property('state.state', 'df2');
      expect(fallback?.countdown).to.be.undefined;
    });

    it('leaves the wording to Home Assistant in a language the card has no words in', () => {
      const status = chip(
        line({ 'sensor.status': 'cst' }, {}, 'ja').chips,
        'status',
      );
      expect(status?.words).to.have.nested.property('state.state', 'cst');
    });

    it('has no chip for a status sensor with no state', () => {
      expect(line({}).chips).to.be.empty;
    });

    it('also opens the status when it alone reports that the robot is offline', () => {
      const [offline] = line({ 'sensor.status': 'offline' }).chips;
      expect(offline).to.include({
        kind: 'offline',
        entity: 'sensor.status',
        words: 'Offline',
      });
    });

    it('goes by offline, whatever status was last reported, and says since when', () => {
      const offline = line({
        'sensor.status': 'rdy',
        'binary_sensor.online': 'off',
        'binary_sensor.sleeping': 'on',
        'sensor.last_seen': '2026-12-09T08:00:00+00:00',
      });
      expect(offline.status).to.equal('offline');
      expect(kinds(offline.chips)).to.deep.equal(['offline']);
      const [chipped] = offline.chips;
      expect(chipped).to.include({ entity: 'binary_sensor.online' });
      expect(chipped!.sign).to.deep.equal({
        symbol: 'offline',
        severity: 'warning',
      });
      expect(chipped!.attention).to.be.true;
      expect(offline.stale).to.be.true;
      expect(line({ 'sensor.status': 'rdy' }).stale).to.be.false;
      expect(chipped!.advice?.text).to.contain('Wi\u2011Fi');
      expect(chipped!.words).to.equal('Offline');
      expect(chipped!.detail?.time.toISOString()).to.equal(
        '2026-12-09T08:00:00.000Z',
      );
      expect(chipped!.detail).to.include({ before: 'Last seen ', after: '' });
    });

    it('reserves the long relative times in the viewer’s language', () => {
      const [offline] = line(
        {
          'binary_sensor.online': 'off',
          'sensor.last_seen': '2026-12-09T08:00:00Z',
        },
        {},
        'fr',
      ).chips;
      expect(offline!.detail?.samples).to.include('la semaine dernière');
    });

    it('says only "Offline" when it cannot tell since when', () => {
      const readings: Record<string, string>[] = [
        {},
        { 'sensor.last_seen': 'unknown' },
      ];
      for (const seen of readings) {
        const [offline] = line({
          'binary_sensor.online': 'off',
          ...seen,
        }).chips;
        expect(offline!.words).to.equal('Offline');
        expect(offline!.detail).to.be.undefined;
      }
    });

    it('says an idle robot in its sleep window is sleeping', () => {
      const asleep = { 'binary_sensor.sleeping': 'on' };
      expect(
        chip(line({ ...asleep, 'sensor.status': 'rdy' }).chips, 'sleeping'),
      ).to.include({ entity: 'binary_sensor.sleeping', words: 'Sleeping' });
      expect(
        kinds(line({ ...asleep, 'sensor.status': 'ccp' }).chips),
      ).to.deep.equal(['status']);
    });

    it('gives a fault its next step and the article for this robot', () => {
      const status = chip(line({ 'sensor.status': 'hpf' }).chips, 'status');
      expect(status?.advice?.text).to.be.a('string');
      expect(status?.advice?.helpUrl).to.contain(
        'litter-robot-5-position-fault',
      );
    });

    it('links the LR4 drawer instructions without asking for a drawer reset', () => {
      const robot = { ...duty, serial_number: 'LR4-123' } as DutyReport;
      const [status] = statusLine(
        robot,
        house({ 'sensor.status': 'dfs' }),
      ).chips;
      expect(status!.advice?.text).to.equal('Empty the waste drawer.');
      expect(status!.advice?.helpUrl).to.contain('litter-robot-4-drawer-full');
    });

    it('asks to mark a full drawer empty only when the card offers the action', () => {
      const robot = { ...duty, reset_waste_drawer: 'button.drawer' };
      const lr3 = {
        ...robot,
        model: 'Litter-Robot 3',
        serial_number: 'LR3-123',
      };
      for (const code of ['dfs', 'sdf']) {
        const home = house({ 'sensor.status': code });
        expect(statusLine(robot, home).chips[0]?.advice?.text).toBe(
          'Empty the waste drawer.',
        );
        expect(statusLine(lr3, home).chips[0]?.advice?.text).toBe(
          'Empty the waste drawer, then mark it empty.',
        );
      }
    });

    it('opens the hopper connection if the status entity has no reading', () => {
      const chip = statusLine(duty, house({ 'binary_sensor.hopper': 'on' }), {
        hopper_status: 'always',
      }).chips[0];
      expect(chip?.entity).to.equal('binary_sensor.hopper');
    });

    it('counts the waste cue as said only while the status names a full drawer', () => {
      expect(line({ 'sensor.status': 'dfs' }).wasteCueSaid).to.be.true;
      expect(line({ 'sensor.status': 'df1' }).wasteCueSaid).to.be.false;
      expect(
        line({ 'sensor.status': 'dfs', 'binary_sensor.online': 'off' })
          .wasteCueSaid,
      ).to.be.false;
    });
  });

  describe('alerts', () => {
    it('raises each by the state that means trouble, before the robot’s own line', () => {
      const { chips } = line({
        'sensor.status': 'ccp',
        'binary_sensor.drawer': 'on',
        'binary_sensor.laser': 'off',
        'binary_sensor.power': 'off',
      });
      expect(
        chips.map(({ kind, entity, words }) => [kind, entity, words]),
      ).to.deep.equal([
        ['alert', 'binary_sensor.drawer', 'Reinsert waste drawer'],
        ['alert', 'binary_sensor.power', 'Check power supply'],
        // a robot at work still says so beside its alerts
        ['status', 'sensor.status', chips[2]!.words],
      ]);
      expect(chips[0]).to.include({ attention: true });
      expect(chips[0]!.sign).to.deep.equal({
        symbol: 'warning',
        severity: 'warning',
      });
    });

    it('stand in for "ready" and for the status that repeats them, with no advice', () => {
      expect(
        kinds(
          line({ 'sensor.status': 'rdy', 'binary_sensor.drawer': 'on' }).chips,
        ),
      ).to.deep.equal(['alert']);
      const bonnet = line({
        'sensor.status': 'br',
        'binary_sensor.bonnet': 'on',
      }).chips;
      expect(kinds(bonnet)).to.deep.equal(['alert']);
      expect(bonnet[0]!.advice).to.be.undefined;
      // a bonnet status with some other alert is still its own news
      expect(
        kinds(
          line({ 'sensor.status': 'br', 'binary_sensor.drawer': 'on' }).chips,
        ),
      ).to.deep.equal(['alert', 'status']);
    });
  });

  describe('the hopper', () => {
    const hopper = (
      status: string | undefined,
      connected: string | undefined,
      config?: Partial<Config>,
    ) =>
      chip(
        line(
          {
            'sensor.status': 'rdy',
            ...(status && { 'sensor.hopper': status }),
            ...(connected && { 'binary_sensor.hopper': connected }),
          },
          config,
        ).chips,
        'hopper',
      );

    it('says nothing when it is ready, removed or not reporting', () => {
      expect(hopper('Ready', 'on')).to.be.undefined;
      expect(hopper(undefined, 'off')).to.be.undefined;
      expect(hopper(undefined, undefined)).to.be.undefined;
    });

    it('names a ready hopper as a quiet note when asked to always', () => {
      const note = hopper('Ready', 'on', { hopper_status: 'always' });
      expect(note).to.include({
        entity: 'sensor.hopper',
        attention: false,
        note: true,
        words: 'LitterHopper ready',
      });
      expect(note!.sign).to.be.undefined;
    });

    it('opens the sensor that actually supplied the connection message', () => {
      const always = { hopper_status: 'always' } as const;
      expect(hopper('unavailable', 'on', always)?.entity).to.equal(
        'binary_sensor.hopper',
      );
      expect(hopper('ready', 'off', always)?.entity).to.equal(
        'binary_sensor.hopper',
      );
    });

    it('asks for a refill, with the sign of how serious it is, after the robot’s line', () => {
      const { chips } = line({
        'sensor.status': 'rdy',
        'sensor.hopper': 'Empty',
        'binary_sensor.hopper': 'on',
      });
      expect(kinds(chips)).to.deep.equal(['status', 'hopper']);
      expect(chips[1]).to.include({
        attention: true,
        words: 'Refill LitterHopper',
      });
      expect(chips[1]!.sign).to.deep.equal({
        symbol: 'warning',
        severity: 'warning',
      });
    });

    it('opens its connection sensor where there is no status sensor', () => {
      const robot = { ...duty, hopper_status: null } as unknown as DutyReport;
      const [, hopper] = statusLine(
        robot,
        house({ 'sensor.status': 'rdy', 'binary_sensor.hopper': 'off' }),
        { hopper_status: 'always' },
      ).chips;
      expect(hopper).to.include({ entity: 'binary_sensor.hopper' });
    });
  });

  describe('the reminder to clean', () => {
    const cleaning = (state?: string) =>
      chip(
        line(
          {
            'sensor.status': 'rdy',
            ...(state && { 'input_boolean.clean': state }),
          },
          { cleaning_entity: 'input_boolean.clean' },
        ).chips,
        'cleaning',
      );

    it('comes last, while its entity is active', () => {
      expect(cleaning('on')).to.deep.equal({
        kind: 'cleaning',
        entity: 'input_boolean.clean',
        attention: true,
        sign: { icon: 'mdi:broom', severity: 'warning' },
        words: 'Needs cleaning',
      });
    });

    it('says nothing while it is inactive, missing or not configured', () => {
      expect(cleaning('off')).to.be.undefined;
      expect(cleaning()).to.be.undefined;
      expect(kinds(line({ 'sensor.status': 'rdy' }).chips)).to.deep.equal([
        'status',
      ]);
    });

    it('treats an acknowledged alert (off) as active and an idle one as not', () => {
      const alert = (state: string) =>
        chip(
          line({ 'alert.clean': state }, { cleaning_entity: 'alert.clean' })
            .chips,
          'cleaning',
        );
      expect(alert('off')).to.exist;
      expect(alert('idle')).to.be.undefined;
    });
  });
});
