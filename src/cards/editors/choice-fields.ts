import { offeredChoices } from '@/config/view';
import { localize, type TranslationKey } from '@common/localize';
import { MODEL_LABELS, type ModelKey } from '@common/robot-model';
import type { HaFormSelector } from '@hass/components/ha-form/types';
import type { ChoiceKey, ChoiceValue, Config } from '@type/config';
import { type SelectOption, selectSchema } from './select-options';

/** The translation that names a choice setting. */
type FieldName = `editor.${ChoiceKey}`;

/**
 * The translation that names one of a setting's choices. A robot model is the
 * exception: its name is its maker's, the same in every language.
 */
type ChoiceName = {
  [K in ChoiceKey]: `editor.${K}.${Exclude<ChoiceValue<K>, ModelKey>}`;
}[ChoiceKey];

/**
 * What the editor (and the demo) call every choice setting and each of its
 * choices is in the translations, under `editor.<setting>` and
 * `editor.<setting>.<choice>`. A new setting or a new choice fails to compile
 * here until English names it.
 * @param {FieldName | ChoiceName} key - The name's translation
 * @returns {string} The name, in the viewer's language
 */
const named = (key: FieldName | ChoiceName): string =>
  localize(key satisfies TranslationKey);

const isModel = (choice: string): choice is ModelKey => choice in MODEL_LABELS;

/**
 * A choice setting's options, in the config's order.
 * @param {ChoiceKey} key - The setting
 * @param {Config} [config] - The card config, which may leave a choice out
 * @returns {SelectOption[]} Its choices, as the editor names them
 */
export const choiceOptions = <K extends ChoiceKey>(
  key: K,
  config?: Config,
): SelectOption<ChoiceValue<K>>[] =>
  offeredChoices(config, key).map((value) => ({
    value,
    label: isModel(value)
      ? MODEL_LABELS[value]
      : named(`editor.${key}.${value}` as ChoiceName),
  }));

/**
 * The editor field for a choice setting.
 * @param {ChoiceKey} key - The setting
 * @param {Config} [config] - The card config, which may leave a choice out
 * @returns {HaFormSelector} Its select field
 */
export const choiceSchema = (key: ChoiceKey, config?: Config): HaFormSelector =>
  selectSchema(key, named(`editor.${key}`), choiceOptions(key, config));
