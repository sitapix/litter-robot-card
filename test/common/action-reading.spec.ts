import {
  type ActionDuty,
  type ActionKind,
  actionReading,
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
      'Cycling',
      'Emptying',
    ]);
    expect(read('reset').captions).to.not.include('Cycling');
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
    expect(reading.label).to.equal('Cycling');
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
});
