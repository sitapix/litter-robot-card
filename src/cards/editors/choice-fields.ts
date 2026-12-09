import { MODEL_LABELS } from '@common/robot-model';
import type { HaFormSchema } from '@hass/components/ha-form/types';
import { CONFIG_CHOICES, type ChoiceKey } from '@type/config';
import {
  selectOptions,
  selectSchema,
  type SelectOption,
} from './select-options';

/** How the editor presents one choice setting. */
interface ChoiceField<K extends ChoiceKey> {
  /** What the editor calls the setting */
  label: string;

  /** What it calls each choice */
  options: Record<(typeof CONFIG_CHOICES)[K][number], string>;

  /** Laid out as radio buttons where the list is short, not a dropdown */
  radios?: true;
}

/**
 * What the editor (and the demo) call every choice setting and each of its
 * choices. Keyed by the config's own table, so a new setting or a new choice
 * fails to compile until it is named here.
 */
export const CHOICE_FIELDS: { [K in ChoiceKey]: ChoiceField<K> } = {
  color: {
    label: 'Robot color',
    options: { white: 'White', black: 'Black' },
    radios: true,
  },
  artwork: {
    label: 'Robot shown in the picture',
    options: { auto: 'Automatic: this robot', ...MODEL_LABELS },
  },
  picture_size: {
    label: 'Picture size',
    options: {
      large: 'Large, down the side',
      small: 'Small, beside the name',
    },
  },
  picture_side: {
    label: 'Picture side',
    options: { left: 'Left', right: 'Right' },
  },
  mini_levels: {
    label: 'Levels',
    options: {
      stacked: 'One above the other',
      side_by_side: 'Side by side, for a shorter card',
    },
  },
  ramp: {
    label: 'Ramp',
    options: {
      none: 'Built-in step only',
      auto: 'Match robot color',
      white: 'White ramp',
      black: 'Black ramp',
    },
  },
  hopper_artwork: {
    label: 'LitterHopper artwork',
    options: { auto: 'Automatic', installed: 'Installed', none: 'No hopper' },
    radios: true,
  },
  controls_style: {
    label: 'Open device controls',
    options: {
      card: 'Over the card',
      auto: 'Automatic: sheet on phones, popover elsewhere',
      popover: 'Popover',
      sheet: 'Sheet',
    },
  },
  button_style: {
    label: 'Main action button',
    options: {
      tinted: 'Tinted: coloured label on grey',
      filled: 'Filled: white label on colour',
    },
  },
};

/**
 * A choice setting's options, in the config's order.
 * @param {ChoiceKey} key - The setting
 * @returns {SelectOption[]} Its choices, as the editor names them
 */
export const choiceOptions = (key: ChoiceKey): SelectOption[] =>
  selectOptions<string>(CONFIG_CHOICES[key], CHOICE_FIELDS[key].options);

/**
 * The editor field for a choice setting.
 * @param {ChoiceKey} key - The setting
 * @returns {HaFormSchema} Its select field
 */
export const choiceSchema = (key: ChoiceKey): HaFormSchema =>
  selectSchema(
    key,
    CHOICE_FIELDS[key].label,
    choiceOptions(key),
    !CHOICE_FIELDS[key].radios,
  );
