import { SentRequest } from '@cards/components/sent-request';
import type { ReactiveControllerHost } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('sent-request.ts', () => {
  let request: SentRequest;
  let updates: number;

  beforeEach(() => {
    vi.useFakeTimers();
    updates = 0;
    request = new SentRequest({
      addController: () => {},
      requestUpdate: () => updates++,
    } as unknown as ReactiveControllerHost);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is sending, then sent for as long as it is held', async () => {
    const released = vi.fn();
    const sending = request.send(() => Promise.resolve(), {
      holdMs: 500,
      released,
    });
    expect(request.phase).to.equal('sending');
    expect(request.pending).to.be.true;
    await sending;
    expect(request.phase).to.equal('sent');

    vi.advanceTimersByTime(499);
    expect(released).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(request.phase).to.equal('idle');
    expect(released).toHaveBeenCalledOnce();
    expect(updates).to.equal(3);
  });

  it('ends the hold early once the robot has reported', async () => {
    const released = vi.fn();
    await request.send(() => Promise.resolve(), { holdMs: 500, released });
    request.release();
    expect(request.phase).to.equal('idle');
    vi.advanceTimersByTime(500);
    expect(released).toHaveBeenCalledOnce();
  });

  it('reports a failure and stays failed until something else is sent', async () => {
    const settled = vi.fn();
    await request.send(() => Promise.reject(new Error('offline')), {
      holdMs: 500,
      settled,
    });
    expect(request.phase).to.equal('error');
    expect(settled.mock.calls[0]!).to.deep.equal([true]);
    vi.advanceTimersByTime(500);
    expect(request.phase).to.equal('error');
  });

  it('drops an answer that arrives after a reset or for something else', async () => {
    const settled = vi.fn();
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
    expect(settled).not.toHaveBeenCalled();
  });
});
