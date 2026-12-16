import type { CustomCardsWindow } from '@hass/data/lovelace_custom_cards';
import type { CardHelpers } from '@hass/helpers/card-helpers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const registry = globalThis as CustomCardsWindow;

describe('index.ts', () => {
  const loadCardHelpers = vi.fn<() => Promise<CardHelpers>>();

  beforeEach(() => {
    // The registry captures customCards when the module loads.
    vi.resetModules();
    Reflect.deleteProperty(registry, 'customCards');
    loadCardHelpers.mockClear().mockResolvedValue({
      createRowElement: vi.fn(),
      createCardElement: vi.fn(),
    });
    vi.stubGlobal('loadCardHelpers', loadCardHelpers);
    vi.spyOn(customElements, 'define').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');
    Reflect.deleteProperty(registry, 'customCards');
  });

  it('should call loadCardHelpers when available (preload)', async () => {
    await import('@/index.ts');

    expect(loadCardHelpers).toHaveBeenCalledOnce();
  });

  it('registers the cards first and both editors once on demand', async () => {
    // Load the components first so only the public registrations are counted.
    const [{ LitterRobotCard }, { LitterRobotPetCard }] = await Promise.all([
      import('@cards/robot/card'),
      import('@cards/pet/card'),
    ]);
    const customElementsStub = vi.mocked(customElements.define).mockClear();
    await import('@/index.ts');
    expect(customElementsStub.mock.calls.map(([name]) => name)).to.deep.equal([
      'litter-robot-card',
      'litter-robot-pet-card',
    ]);
    customElementsStub.mockClear();
    const [first, pet, second] = await Promise.all([
      LitterRobotCard.getConfigElement(),
      LitterRobotPetCard.getConfigElement(),
      LitterRobotCard.getConfigElement(),
    ]);
    expect(first?.localName).to.equal('litter-robot-card-editor');
    expect(pet?.localName).to.equal('litter-robot-pet-card-editor');
    expect(first).not.to.equal(second);
    expect(customElementsStub.mock.calls.map(([name]) => name)).to.deep.equal([
      'litter-robot-card-editor',
      'litter-robot-pet-card-editor',
    ]);
  });

  it('should add card configuration with all fields to window.customCards', async () => {
    await import('@/index.ts');

    const { getEntitySuggestion, getPetEntitySuggestion } = await import(
      '@delegates/utils/entity-suggestion'
    );
    expect(registry.customCards).to.have.lengthOf(2);
    expect(registry.customCards?.[0]).to.deep.equal({
      type: 'litter-robot-card',
      name: 'Litter-Robot Card',
      description:
        'Shows status, levels and controls for one or more Litter-Robots.',
      preview: true,
      documentationURL:
        'https://sitapix.github.io/litter-robot-card/CONFIGURATION/',
      getEntitySuggestion,
    });
    expect(registry.customCards?.[1]).to.deep.equal({
      type: 'litter-robot-pet-card',
      name: 'Litter-Robot Pet Card',
      description: 'Shows your cats’ visits and weight.',
      preview: true,
      documentationURL:
        'https://sitapix.github.io/litter-robot-card/configuration/PET-CARD/',
      getEntitySuggestion: getPetEntitySuggestion,
    });
  });

  it('should preserve existing cards when adding new card', async () => {
    registry.customCards = [
      {
        type: 'existing-card',
        name: 'Existing Card',
        description: 'Existing Card Description',
        preview: true,
        documentationURL: 'https://github.com/sitapix/litter-robot-card',
      },
    ];

    await import('@/index.ts');

    expect(registry.customCards).to.have.lengthOf(3);
    expect(registry.customCards?.[0]).to.deep.equal({
      type: 'existing-card',
      name: 'Existing Card',
      description: 'Existing Card Description',
      preview: true,
      documentationURL: 'https://github.com/sitapix/litter-robot-card',
    });
  });
});
