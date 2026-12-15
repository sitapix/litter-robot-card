import {
  type CardHelpers,
  getCardHelpers,
  resetCardHelpersForTests,
  resolveCardHelpers,
  setCardHelpers,
} from '@hass/helpers/card-helpers';
import { afterEach, describe, expect, it, vi } from 'vitest';

const cardHelpers = (): CardHelpers => ({
  createCardElement: vi.fn(),
  createRowElement: vi.fn(),
});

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
    const helpers = cardHelpers();

    setCardHelpers(helpers);
    expect(getCardHelpers()).to.equal(helpers);
  });

  it('resolveCardHelpers shares one in-flight load across callers', async () => {
    const mockHelpers = cardHelpers();

    let finish!: (h: CardHelpers) => void;
    const pending = new Promise<CardHelpers>((resolve) => {
      finish = resolve;
    });

    const loader = vi.fn().mockReturnValue(pending);

    const p1 = resolveCardHelpers(loader);
    const p2 = resolveCardHelpers(loader);

    expect(loader).toHaveBeenCalledOnce();

    finish(mockHelpers);

    const [a, b] = await Promise.all([p1, p2]);

    expect(a).to.equal(mockHelpers);
    expect(b).to.equal(mockHelpers);
  });

  it('resolveCardHelpers returns immediately when helpers already set', async () => {
    const mockHelpers = cardHelpers();

    setCardHelpers(mockHelpers);

    const loader = vi.fn();

    const result = await resolveCardHelpers(loader);

    expect(loader).not.toHaveBeenCalled();
    expect(result).to.equal(getCardHelpers());
  });
});
