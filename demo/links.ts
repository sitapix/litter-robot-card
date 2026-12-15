import { DEFAULT_MODEL } from '../src/common/robot-model';
import { COMPACT_DEFAULTS } from '../src/types/config';
import {
  controls,
  hopperChoices,
  initial,
  read,
  settingNames,
  write,
} from './form';
import type { DemoSettings } from './settings';

/** What the compact layout starts with in place of the form's own start. */
const COMPACT_START = new Map(
  Object.entries(COMPACT_DEFAULTS).map(([name, value]) => [
    name,
    String(value),
  ]),
);

/**
 * What the form holds under a name before anything is chosen, for the card
 * shown. Compact starts with tanks and hides the picture and buttons.
 * @param {string} name - The name
 * @param {string} kind - The card shown
 * @returns {string | undefined} Its value
 */
const startOf = (name: string, kind: string): string | undefined =>
  (kind === 'compact' ? COMPACT_START.get(name) : undefined) ??
  initial.get(name);

// Keep each preview's settings when switching cards. The pretend robot,
// preview width, theme and language stay the same across all three.
const drafts = new Map<string, Map<string, string>>();
let currentCard: string | undefined;

export const followLayout = (): void => {
  const next = read('card');
  if (currentCard) {
    drafts.set(
      currentCard,
      new Map([...settingNames].map((key) => [key, read(key)])),
    );
  }
  currentCard = next;
  const saved = drafts.get(next);
  for (const name of settingNames)
    write(name, saved?.get(name) ?? startOf(name, next)!);
};

export const restore = (): void => {
  const view = new URLSearchParams(location.hash.slice(1));
  // the card first: it decides where the rest starts from
  write('card', view.get('card') ?? read('card'));
  write('model', view.get('model') ?? DEFAULT_MODEL);
  hopperChoices(view.get('hopper') ?? '');
  followLayout();
  for (const [name, value] of view) write(name, value);
};

// Keep dormant choices in the form so switching back restores them. A
// shared link needs only what the current preview can use.
export const remember = ({ kind, offered, stats }: DemoSettings): void => {
  const view = new URLSearchParams();
  for (const name of initial.keys()) {
    if (settingNames.has(name)) {
      if (!offered.has(name)) continue;
    } else if (
      kind === 'pets' &&
      !['card', 'width', 'theme', 'language', 'accent'].includes(name)
    ) {
      continue;
    }
    if (controls(name).every((control) => control.disabled)) continue;
    const value = name === 'stats' ? stats.join(',') : read(name).trim();
    if (value !== startOf(name, kind)) view.set(name, value);
  }
  const hash = String(view);
  history.replaceState(
    null,
    '',
    hash ? `#${hash}` : location.pathname + location.search,
  );
};
