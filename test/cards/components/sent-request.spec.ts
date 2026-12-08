import { SentRequest } from '@cards/components/sent-request';
import { expect } from 'chai';
import type { ReactiveControllerHost } from 'lit';
import { stub, useFakeTimers, type SinonFakeTimers } from 'sinon';

describe('sent-request.ts', () => {
  let clock: SinonFakeTimers;
  let request: SentRequest;
  let updates: number;

  beforeEach(() => {
    clock = useFakeTimers();
    updates = 0;
    request = new SentRequest({
      addController: () => {},
      requestUpdate: () => updates++,
    } as unknown as ReactiveControllerHost);
  });

  afterEach(() => {
    clock.restore();
  });

  it('is sending, then sent for as long as it is held', async () => {
    const released = stub();
    const sending = request.send(() => Promise.resolve(), {
      holdMs: 500,
      released,
    });
    expect(request.phase).to.equal('sending');
    expect(request.pending).to.be.true;
    await sending;
    expect(request.phase).to.equal('sent');

    clock.tick(499);
    expect(released.called).to.be.false;
    clock.tick(1);
    expect(request.phase).to.equal('idle');
    expect(released.calledOnce).to.be.true;
    expect(updates).to.equal(3);
  });

  it('ends the hold early once the robot has reported', async () => {
    const released = stub();
    await request.send(() => Promise.resolve(), { holdMs: 500, released });
    request.release();
    expect(request.phase).to.equal('idle');
    clock.tick(500);
    expect(released.calledOnce).to.be.true;
  });

  it('reports a failure and stays failed until something else is sent', async () => {
    const settled = stub();
    await request.send(() => Promise.reject(new Error('offline')), {
      holdMs: 500,
      settled,
    });
    expect(request.phase).to.equal('error');
    expect(settled.firstCall.args).to.deep.equal([true]);
    clock.tick(500);
    expect(request.phase).to.equal('error');
  });

  it('drops an answer that arrives after a reset or for something else', async () => {
    const settled = stub();
    const sending = request.send(() => Promise.resolve(), {
      holdMs: 500,
      settled,
    });
    request.reset();
    await sending;
    expect(request.phase).to.equal('idle');

    await request.send(() => Promise.resolve(), {
      holdMs: 500,
      settled,
      current: () => false,
    });
    expect(settled.called).to.be.false;
  });
});
