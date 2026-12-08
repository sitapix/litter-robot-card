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
