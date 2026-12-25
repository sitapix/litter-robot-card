import {
  type ActionDuty,
  type ActionKind,
  actionReading,
  faceActions,
  type RequestPhase,
} from '@common/action-reading';
import type { HassEntities } from '@hass/ws/types';
import { describe, expect, it } from 'vitest';

describe('action-reading.ts', () => {
  const DUTY: ActionDuty = {
    litter_box: 'vacuum.lr_box',
    reset: 'button.lr_reset',
    change_filter: 'button.lr_filter',
    reset_waste_drawer: 'button.lr_drawer',
    waste_drawer: 'sensor.lr_waste',
    status: 'sensor.lr_status',
    online: 'binary_sensor.lr_online',
  };

  /** Home Assistant's states, with these entities in these states. */
  const states = (given: Record<string, string>): HassEntities =>
    Object.fromEntries(
      Object.entries(given).map(([entity_id, state]) => [
        entity_id,
        { entity_id, state, attributes: {} },
      ]),
    ) as unknown as HassEntities;

  /** The reading for a robot reporting `status`, its request at `phase`. */
  const read = (
    kind: ActionKind,
    status?: string,
    phase: RequestPhase = 'idle',
    more: Record<string, string> = {},
  ) =>
    actionReading(
      kind,
      DUTY,
      states(status ? { 'sensor.lr_status': status, ...more } : more),
      phase,
    );

  it('names each action, its sign and what a tap calls', () => {
    const cases = [
      ['vacuum', 'play', 'Start cycle', 'vacuum.lr_box', 'vacuum', 'start'],
      ['reset', 'reset', 'Reset robot', 'button.lr_reset', 'button', 'press'],
      [
        'reset_waste_drawer',
        'drawer',
        'Mark drawer empty',
        'button.lr_drawer',
        'button',
        'press',
      ],
      [
        'change_filter',
        'check',
        undefined,
        'button.lr_filter',
        'button',
        'press',
      ],
    ] as const;
    for (const [kind, symbol, label, entity, domain, service] of cases) {
      const reading = read(kind, 'rdy');
      expect(reading.sign, kind).to.deep.equal({ symbol });
      if (label) expect(reading.label, kind).to.equal(label);
      expect(reading.entity, kind).to.equal(entity);
      expect(reading.call, kind).to.deep.equal({ domain, service });
    }
  });

  it('has no entity for an action the robot lacks', () => {
    expect(actionReading('reset', {}, undefined, 'idle').entity).to.equal('');
  });

  it('leaves the drawer reset off the LR5 and LR5 Pro even when registered', () => {
    for (const device of [
      { model: 'Litter-Robot 5' },
      { model: 'Litter-Robot 5 Pro' },
      { serial_number: 'LR5-123', model: 'Litter-Robot 3' },
    ]) {
      const duty = { ...DUTY, ...device };
      expect(faceActions(duty)).toEqual(['vacuum']);
      expect(
        actionReading('reset_waste_drawer', duty, undefined, 'idle'),
      ).toMatchObject({
        entity: '',
        locked: true,
      });
      expect(actionReading('reset', duty, undefined, 'idle').entity).toBe(
        'button.lr_reset',
      );
    }
    expect(faceActions({ ...DUTY, serial_number: 'LR3-123' })).toEqual([
      'vacuum',
      'reset_waste_drawer',
    ]);
  });

  it('watches its own entity and the robot’s status', () => {
    expect(read('reset').watched).to.deep.equal([
      'button.lr_reset',
      'sensor.lr_status',
      'binary_sensor.lr_online',
    ]);
  });

  it('gives a cycle longer to be reported than a button press', () => {
    expect(read('vacuum').holdMs).to.equal(25_000);
    expect(read('reset').holdMs).to.equal(1500);
  });

  it('reserves every caption the cycle button can come to show', () => {
    expect(read('vacuum').captions).to.have.members([
      'Start cycle',
      'Sending…',
      'Requested',
      'Retry cycle',
      'Waiting',
      'Cleaning',
      'Emptying',
    ]);
    expect(read('reset').captions).to.not.include('Cleaning');
  });

  it('follows its request: sending, sent and failed', () => {
    const sending = read('reset', 'rdy', 'sending');
    expect(sending.label).to.equal('Sending…');
    expect(sending.busy).to.be.true;
    expect(sending.locked).to.be.true;
    expect(sending.announcement).to.equal('Reset robot. Sending…');

    const sent = read('reset', 'rdy', 'sent');
    expect(sent.label).to.equal('Reset sent');
    expect(sent.sign).to.deep.equal({ symbol: 'check' });
    expect(sent.busy).to.be.false;
    expect(sent.locked).to.be.true;

    const failed = read('reset', 'rdy', 'error');
    expect(failed.label).to.equal('Retry reset');
    expect(failed.locked).to.be.false;
    expect(failed.announcement).to.include('Couldn’t send');

    expect(read('reset', 'rdy').announcement).to.equal('');
  });

  it('makes Mark drawer empty the main button while the status says the drawer is full', () => {
    for (const [status, primary] of [
      ['rdy', 'vacuum'],
      ['df2', 'vacuum'],
      ['dfs', 'reset_waste_drawer'],
      ['sdf', 'reset_waste_drawer'],
      ['offline', undefined],
    ] as const) {
      for (const kind of ['vacuum', 'reset_waste_drawer'] as const) {
        expect(read(kind, status).primary, `${kind} at ${status}`).to.equal(
          kind === primary,
        );
      }
    }
  });

  it('shows a clean cycle on the cycle button, busy and locked', () => {
    const reading = read('vacuum', 'ccp');
    expect(reading.label).to.equal('Cleaning');
    expect(reading.busy).to.be.true;
    expect(reading.locked).to.be.true;
  });

  it('tells a scheduled cycle from emptying, and locks both', () => {
    const waiting = read('vacuum', 'cst');
    expect(waiting.label).to.equal('Waiting');
    expect(waiting.busy).to.be.false;
    expect(waiting.locked).to.be.true;
    expect(waiting.sign).to.deep.equal({ icon: 'mdi:timer-outline' });

    const emptying = read('vacuum', 'ec');
    expect(emptying.label).to.equal('Emptying');
    expect(emptying.busy).to.be.true;
    expect(emptying.locked).to.be.true;
  });

  it('locks the cycle button while a cat is in, the drawer is full or the robot is offline', () => {
    for (const status of ['cd', 'dfs', 'sdf', 'offline', 'unavailable']) {
      expect(read('vacuum', status).locked, status).to.be.true;
    }
    expect(read('vacuum', 'rdy').locked).to.be.false;
  });

  it('reads a robot off the cloud as offline, whatever it last reported', () => {
    const reading = read('reset', 'rdy', 'idle', {
      'binary_sensor.lr_online': 'off',
    });
    expect(reading.status).to.equal('offline');
    expect(reading.locked).to.be.true;
  });

  it('locks a button whose own entity is unavailable', () => {
    expect(
      read('reset', 'rdy', 'idle', { 'button.lr_reset': 'unavailable' }),
    ).to.have.property('locked', true);
  });

  it('leaves the other buttons alone during a cycle', () => {
    const reading = read('reset', 'ccp');
    expect(reading.label).to.equal('Reset robot');
    expect(reading.busy).to.be.false;
    expect(reading.locked).to.be.false;
  });

  it('asks for a second tap on what cannot be taken back', () => {
    const waste = (level: string) => ({ 'sensor.lr_waste': level });
    const asks = (
      kind: ActionKind,
      status: string,
      more = {},
      phase: RequestPhase = 'idle',
    ) => read(kind, status, phase, more).confirm;
    expect(asks('vacuum', 'rdy')).to.be.false;
    expect(asks('reset', 'rdy')).to.be.true;
    expect(asks('change_filter', 'rdy')).to.be.true;
    // emptying a drawer that is due is the job at hand
    for (const level of ['24', '79', 'unavailable'])
      expect(asks('reset_waste_drawer', 'rdy', waste(level)), level).to.be.true;
    expect(asks('reset_waste_drawer', 'rdy', waste('80'))).to.be.false;
    for (const status of ['df1', 'df2', 'dfs', 'sdf'])
      expect(asks('reset_waste_drawer', status, waste('24')), status).to.be
        .false;
    // a retry was confirmed the first time
    expect(asks('reset', 'rdy', {}, 'error')).to.be.false;
  });

  it('says what a second tap confirms', () => {
    const reading = read('reset', 'rdy', 'confirm');
    expect(reading.label).to.equal('Confirm?');
    expect(reading.announcement).to.equal(
      'Reset robot. Press again to confirm.',
    );
    expect(reading.locked).to.be.false;
    expect(reading.captions).to.include('Confirm?');
    expect(read('reset_waste_drawer').watched).to.include('sensor.lr_waste');
  });
});
