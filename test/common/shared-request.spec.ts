import { sharedRequest } from '@common/shared-request';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('shared-request.ts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks every time when there is nothing to share through', async () => {
    const request = vi.fn().mockResolvedValue(1);
    await sharedRequest(undefined, 'a', 1000, request);
    await sharedRequest(undefined, 'a', 1000, request);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('gives askers of the same thing one request while it is on its way', async () => {
    const owner = {};
    const request = vi.fn().mockResolvedValue('week');
    const answers = await Promise.all([
      sharedRequest(owner, 'a', 0, request),
      sharedRequest(owner, 'a', 0, request),
    ]);
    expect(answers).to.deep.equal(['week', 'week']);
    expect(request).toHaveBeenCalledTimes(1);

    // with nothing kept, the next asker gets a fresh read
    await sharedRequest(owner, 'a', 0, request);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keeps an answer for as long as asked, per key and per owner', async () => {
    const owner = {};
    const request = vi.fn().mockResolvedValue('week');
    await sharedRequest(owner, 'a', 1000, request);
    await sharedRequest(owner, 'a', 1000, request);
    expect(request).toHaveBeenCalledTimes(1);

    await sharedRequest(owner, 'b', 1000, request);
    await sharedRequest({}, 'a', 1000, request);
    expect(request).toHaveBeenCalledTimes(3);

    vi.advanceTimersByTime(1000);
    await sharedRequest(owner, 'a', 1000, request);
    expect(request).toHaveBeenCalledTimes(4);
  });

  it('does not keep a request that failed', async () => {
    const owner = {};
    const request = vi.fn().mockRejectedValue(new Error('offline'));
    for (let attempt = 0; attempt < 2; attempt++) {
      let failed = false;
      await sharedRequest(owner, 'a', 1000, request).catch(() => {
        failed = true;
      });
      expect(failed).to.be.true;
    }
    expect(request).toHaveBeenCalledTimes(2);
  });
});
