import { localize, type TranslationKey } from '@common/localize';
import type { HaFormSelector } from '@hass/components/ha-form/types';

/** One choice in a ha-form select. */
export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

/** Every `S` that English names as `<P>.<S>`. */
type NamedUnder<P extends string> = TranslationKey extends infer K
  ? K extends `${P}.${infer S}`
    ? S
    : never
  : never;

/**
 * Select options for a config value tuple, in the tuple's order, each named by
 * the translation `<prefix>.<value>`. The key is checked against English, so a
 * value added to the config fails to compile until the editor names it.
 * @param {readonly T[]} values - The accepted values, as the config declares them
 * @param {P} prefix - The translations' common prefix, e.g. `editor.period`
 * @returns {SelectOption<T>[]} The options for a select selector
 */
export const localizedOptions = <P extends string, T extends NamedUnder<P>>(
  values: readonly T[],
  prefix: P,
): SelectOption<T>[] =>
  values.map((value) => ({
    value,
    label: localize(`${prefix}.${value}` as TranslationKey),
  }));

/**
 * A single-choice select field.
 * @param {string} name - The config key the field edits
 * @param {string} label - What the editor calls the field
 * @param {SelectOption[]} options - The choices, as {@link localizedOptions} builds them
 * @returns {HaFormSelector} The field's schema
 */
export const selectSchema = (
  name: string,
  label: string,
  options: SelectOption[],
): HaFormSelector => ({
  name,
  label,
  selector: { select: { options } },
});

/**
 * An on/off switch field.
 * @param {string} name - The config key the field edits
 * @param {string} label - What the editor calls the field
 * @returns {HaFormSelector} The field's schema
 */
export const booleanSchema = (name: string, label: string): HaFormSelector => ({
  name,
  label,
  selector: { boolean: {} },
});
