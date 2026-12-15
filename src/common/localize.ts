import en from '../translations/en.json';

/**
 * The card's own words. English (`src/translations/en.json`) is the source:
 * its keys are the only keys, and any other language may hold any part of
 * them. A language is one more file there and one more line here.
 */
export type TranslationKey = keyof typeof en;

type Translation = Partial<Record<TranslationKey, string>>;

// Keep English in the card. Each other language is a separate module.
const LANGUAGES = new Map<string, () => Promise<{ default: Translation }>>([
  ['de', () => import('../translations/de.json')],
  ['es', () => import('../translations/es.json')],
  ['fr', () => import('../translations/fr.json')],
  ['nl', () => import('../translations/nl.json')],
]);

/** The languages the card has words in, English first. */
export const TRANSLATED_LANGUAGES = ['en', ...LANGUAGES.keys()];

const words = new Map<string, Translation>([['en', en]]);
const loading = new Set<string>();
const listeners = new Set<() => void>();

/** Let a view redraw when the words it was waiting for arrive. */
export const watchTranslations = (redraw: () => void): (() => void) => {
  listeners.add(redraw);
  return () => listeners.delete(redraw);
};

/**
 * The viewer's language. Everything on a dashboard is read by one person in
 * one language, so it is set once for the page (each card does, from `hass`)
 * and the words are read without `hass` being handed down to them.
 */
let current = 'en';
let activeTags = ['en'];

/** Try a regional translation before the shared language, e.g. pt-BR then pt. */
const tags = (language: string): string[] => {
  const tag = language.replace('_', '-');
  const base = tag.toLowerCase().split('-')[0]!;
  return tag === base ? [base] : [tag, base];
};

const load = async (tag: string): Promise<void> => {
  const read = LANGUAGES.get(tag);
  if (!read || words.has(tag) || loading.has(tag)) return;
  loading.add(tag);
  try {
    words.set(tag, (await read()).default);
  } catch (error) {
    // Keep the English fallback. Selecting this language again can retry.
    console.warn(`Litter-Robot Card could not load ${tag}`, error);
    return;
  } finally {
    loading.delete(tag);
  }
  // The viewer may have switched languages while this request was in flight.
  if (activeTags.includes(tag)) {
    for (const redraw of listeners) redraw();
  }
};

/**
 * Sets the language the card speaks.
 * @param {string} [language] - A language tag, such as `de` or `pt-BR`
 * @returns {boolean} Whether that changed the language
 */
export const setLanguage = (language: string | undefined): boolean => {
  const next = language || 'en';
  if (next === current) return false;
  current = next;
  activeTags = tags(next);
  for (const tag of activeTags) void load(tag);
  return true;
};

const fill = (
  text: string,
  values?: Record<string, string | number>,
): string =>
  values
    ? text.replace(/\{(\w+)\}/g, (hole, name: string) =>
        name in values ? String(values[name]) : hole,
      )
    : text;

/** A language's own words for a key: `pt-BR` reads `pt-BR`, then `pt`. */
const find = (language: string, key: TranslationKey): string | undefined => {
  for (const tag of language === current ? activeTags : tags(language)) {
    const text = words.get(tag)?.[key];
    if (text !== undefined) return text;
  }
  return undefined;
};

/**
 * The words for a key in one language, with no falling back to English: for
 * the wording Home Assistant also has, where its translation beats our
 * English.
 * @param {unknown} language - A language tag
 * @param {TranslationKey} key - What to say
 * @param {Record<string, string | number>} [values] - What fills its `{holes}`
 * @returns {string | undefined} The words, or `undefined` without any
 */
export const localizeIn = (
  language: unknown,
  key: TranslationKey,
  values?: Record<string, string | number>,
): string | undefined => {
  if (typeof language !== 'string') return undefined;
  const text = find(language, key);
  return text === undefined ? undefined : fill(text, values);
};

/**
 * The words for a key in the viewer's language, or in English where that
 * language has none yet.
 * @param {TranslationKey} key - What to say
 * @param {Record<string, string | number>} [values] - What fills its `{holes}`
 * @returns {string} The words
 */
export const localize = (
  key: TranslationKey,
  values?: Record<string, string | number>,
): string => fill(find(current, key) ?? en[key], values);
