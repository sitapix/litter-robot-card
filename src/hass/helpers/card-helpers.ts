import type { LovelaceCardConfig } from '../data/lovelace/config/card';
import type {
  LovelaceElement,
  LovelaceElementConfig,
} from '../panels/lovelace/elements/types';
import type {
  LovelaceRow,
  LovelaceRowConfig,
} from '../panels/lovelace/entity-rows/types';
import type { LovelaceCard } from '../panels/lovelace/types';

declare global {
  var loadCardHelpers: (() => Promise<CardHelpers>) | undefined;
  var litterRobotCardHelpers: CardHelpers | undefined;
}

export interface CardHelpers {
  createCardElement: (config: LovelaceCardConfig) => LovelaceCard;
  createRowElement: (config: LovelaceRowConfig) => LovelaceRow;
  createHuiElement: (config: LovelaceElementConfig) => LovelaceElement;
}

let _helpersPromise: Promise<CardHelpers> | undefined;

/** Clears singleton state (unit tests only). */
export function resetCardHelpersForTests(): void {
  _helpersPromise = undefined;
  Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');
}

export function setCardHelpers(helpers: CardHelpers): void {
  globalThis.litterRobotCardHelpers = helpers;
}

export function getCardHelpers(): CardHelpers | undefined {
  return globalThis.litterRobotCardHelpers;
}

export function resolveCardHelpers(
  loader: (() => Promise<CardHelpers>) | undefined,
): Promise<CardHelpers> {
  const existing = getCardHelpers();
  if (existing) {
    return Promise.resolve(existing);
  }

  if (_helpersPromise !== undefined) {
    return _helpersPromise;
  }

  if (!loader) {
    return Promise.reject(
      new Error('[custom-card] helpers: missing globalThis.loadCardHelpers'),
    );
  }

  _helpersPromise = loader().then((helpers) => {
    setCardHelpers(helpers);
    return helpers;
  });

  return _helpersPromise;
}
