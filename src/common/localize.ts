import de from '../translations/de.json';
import en from '../translations/en.json';
import es from '../translations/es.json';
import fr from '../translations/fr.json';
import nl from '../translations/nl.json';

/**
 * The card's own words. English (`src/translations/en.json`) is the source:
 * its keys are the only keys, and any other language may hold any part of
 * them. A language is one more file there and one more line here.
 */
export type TranslationKey = keyof typeof en;

type Translation = Partial<Record<TranslationKey, string>>;

const LANGUAGES: Record<string, Translation> = { en, de, es, fr, nl };

/** The languages the card has words in, English first. */
export const TRANSLATED_LANGUAGES = Object.keys(LANGUAGES);

/**
 * The viewer's language. Everything on a dashboard is read by one person in
 * one language, so it is set once for the page (each card does, from `hass`)
 * and the words are read without `hass` being handed down to them.
 */
let current = 'en';

/**
 * Sets the language the card speaks.
 * @param {string} [language] - A language tag, such as `de` or `pt-BR`
 * @returns {boolean} Whether that changed the language
 */
export const setLanguage = (language: string | undefined): boolean => {
  const next = language || 'en';
  if (next === current) return false;
  current = next;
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
  const tag = language.replace('_', '-');
  return (
    LANGUAGES[tag]?.[key] ??
    LANGUAGES[tag.toLowerCase().split('-')[0] ?? '']?.[key]
  );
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
