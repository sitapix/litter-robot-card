import {
  getCardHelpers,
  resetCardHelpersForTests,
  resolveCardHelpers,
  setCardHelpers,
  type CardHelpers,
} from '@hass/helpers/card-helpers';
import { expect } from 'chai';
import { stub } from 'sinon';

describe('card-helpers.ts', () => {
  afterEach(() => {
    resetCardHelpersForTests();
  });

  it('reject when loader is missing', async () => {
    try {
      await resolveCardHelpers(undefined);
      expect.fail('expected rejection');
    } catch (e) {
      expect(e).to.be.instanceOf(Error);
      expect((e as Error).message).to.equal(
        '[custom-card] helpers: missing globalThis.loadCardHelpers',
      );
    }
  });

  it('setCardHelpers / getCardHelpers round-trip', () => {
    const helpers = {
      createRowElement: () => document.createElement('div'),
      createHuiElement: () => document.createElement('div'),
    } as unknown as CardHelpers;

    setCardHelpers(helpers);
    expect(getCardHelpers()).to.equal(helpers);
  });

  it('resolveCardHelpers shares one in-flight load across callers', async () => {
    const mockHelpers = {
      createRowElement: () => document.createElement('div'),
      createHuiElement: () => document.createElement('div'),
    } as unknown as CardHelpers;

    let finish!: (h: CardHelpers) => void;
    const pending = new Promise<CardHelpers>((resolve) => {
      finish = resolve;
    });

    const loader = stub().returns(pending);

    const p1 = resolveCardHelpers(loader);
    const p2 = resolveCardHelpers(loader);

    expect(loader.calledOnce).to.be.true;

    finish(mockHelpers);

    const [a, b] = await Promise.all([p1, p2]);

    expect(a).to.equal(mockHelpers);
    expect(b).to.equal(mockHelpers);
  });

  it('resolveCardHelpers returns immediately when helpers already set', async () => {
    const mockHelpers = {
      createRowElement: () => document.createElement('div'),
      createHuiElement: () => document.createElement('div'),
    } as unknown as CardHelpers;

    setCardHelpers(mockHelpers);

    const loader = stub().resolves({
      createRowElement: () => document.createElement('span'),
      createHuiElement: () => document.createElement('span'),
    } as unknown as CardHelpers);

    const result = await resolveCardHelpers(loader);

    expect(loader.called).to.be.false;
    expect(result).to.equal(getCardHelpers());
  });
});
