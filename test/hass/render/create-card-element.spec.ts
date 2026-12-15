import {
  resetCardHelpersForTests,
  setCardHelpers,
} from '@hass/helpers/card-helpers';
import { createCardElement } from '@hass/render/create-card-element';
import type { HomeAssistant } from '@hass/types';
import { nothing } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('create-card-element.ts', () => {
  afterEach(() => {
    resetCardHelpersForTests();
  });

  it('returns nothing when card helpers are unavailable', () => {
    const result = createCardElement({} as HomeAssistant, {
      type: 'entities',
    });

    expect(result).to.equal(nothing);
  });

  it('creates element and assigns hass', () => {
    const card = Object.assign(document.createElement('div'), {
      setConfig: vi.fn(),
    });
    const mockCreate = vi.fn(() => card);
    setCardHelpers({
      createCardElement: mockCreate,
      createRowElement: vi.fn(),
    });

    const hass = {} as HomeAssistant;
    const config = { type: 'entities' };

    const element = createCardElement(hass, config);

    expect(mockCreate).toHaveBeenCalledExactlyOnceWith(config);
    expect(element).to.equal(card);
    expect(card).to.have.property('hass', hass);
  });
});
