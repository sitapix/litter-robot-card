import { sharedRequest } from '@common/shared-request';
import { expect } from 'chai';
import { stub, useFakeTimers, type SinonFakeTimers } from 'sinon';

describe('shared-request.ts', () => {
  let clock: SinonFakeTimers;

  beforeEach(() => {
    clock = useFakeTimers();
  });

  afterEach(() => {
    clock.restore();
  });

  it('asks every time when there is nothing to share through', async () => {
    const request = stub().resolves(1);
    await sharedRequest(undefined, 'a', 1000, request);
    await sharedRequest(undefined, 'a', 1000, request);
    expect(request.callCount).to.equal(2);
  });

  it('gives askers of the same thing one request while it is on its way', async () => {
    const owner = {};
    const request = stub().resolves('week');
    const answers = await Promise.all([
      sharedRequest(owner, 'a', 0, request),
      sharedRequest(owner, 'a', 0, request),
    ]);
    expect(answers).to.deep.equal(['week', 'week']);
    expect(request.callCount).to.equal(1);

    // with nothing kept, the next asker gets a fresh read
    await sharedRequest(owner, 'a', 0, request);
    expect(request.callCount).to.equal(2);
  });

  it('keeps an answer for as long as asked, per key and per owner', async () => {
    const owner = {};
    const request = stub().resolves('week');
    await sharedRequest(owner, 'a', 1000, request);
    await sharedRequest(owner, 'a', 1000, request);
    expect(request.callCount).to.equal(1);

    await sharedRequest(owner, 'b', 1000, request);
    await sharedRequest({}, 'a', 1000, request);
    expect(request.callCount).to.equal(3);

    clock.tick(1000);
    await sharedRequest(owner, 'a', 1000, request);
    expect(request.callCount).to.equal(4);
  });

  it('does not keep a request that failed', async () => {
    const owner = {};
    const request = stub().rejects(new Error('offline'));
    for (let attempt = 0; attempt < 2; attempt++) {
      let failed = false;
      await sharedRequest(owner, 'a', 1000, request).catch(() => {
        failed = true;
      });
      expect(failed).to.be.true;
    }
    expect(request.callCount).to.equal(2);
  });
});
