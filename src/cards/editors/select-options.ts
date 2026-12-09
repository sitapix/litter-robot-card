import { localize, type TranslationKey } from '@common/localize';
import type { HaFormSchema } from '@hass/components/ha-form/types';

/** One choice in a ha-form select. */
export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

/**
 * Select options for a config value tuple, in the tuple's order. The label map
 * is keyed by the tuple's union, so a value added to the config type fails to
 * compile until the editor names it.
 * @param {readonly T[]} values - The accepted values, as the config declares them
 * @param {Record<T, string>} labels - What the editor calls each value
 * @returns {SelectOption<T>[]} The options for a select selector
 */
export const selectOptions = <T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
): SelectOption<T>[] =>
  values.map((value) => ({ value, label: labels[value] }));

/**
 * {@link selectOptions}, named in the viewer's language.
 * @param {readonly T[]} values - The accepted values, as the config declares them
 * @param {Record<T, TranslationKey>} keys - The translation naming each value
 * @returns {SelectOption<T>[]} The options for a select selector
 */
export const localizedOptions = <T extends string>(
  values: readonly T[],
  keys: Record<T, TranslationKey>,
): SelectOption<T>[] =>
  values.map((value) => ({ value, label: localize(keys[value]) }));

/**
 * A single-choice select field.
 * @param {string} name - The config key the field edits
 * @param {string} label - What the editor calls the field
 * @param {SelectOption[]} options - The choices, as {@link selectOptions} builds them
 * @param {boolean} [dropdown] - Always a dropdown, where ha-form would lay a short list out as radios
 * @returns {HaFormSchema} The field's schema
 */
export const selectSchema = (
  name: string,
  label: string,
  options: SelectOption[],
  dropdown = false,
): HaFormSchema => ({
  name,
  label,
  selector: { select: dropdown ? { mode: 'dropdown', options } : { options } },
});

/**
 * An on/off switch field.
 * @param {string} name - The config key the field edits
 * @param {string} label - What the editor calls the field
 * @returns {HaFormSchema} The field's schema
 */
export const booleanSchema = (name: string, label: string): HaFormSchema => ({
  name,
  label,
  selector: { boolean: {} },
});
