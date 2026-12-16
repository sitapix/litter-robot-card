import { choiceOptions } from '../src/cards/editors/choice-fields';
import { localizedOptions } from '../src/cards/editors/select-options';
import { TRANSLATED_LANGUAGES } from '../src/common/localize';
import { MODEL_LABELS } from '../src/common/robot-model';
import { STAT_ITEMS } from '../src/types/config';
import {
  type DemoDraft,
  edit,
  FIELDS,
  held,
  hopperChoices,
  newDraft,
} from './draft';
import type { Model } from './house';
import { addSwatches } from './theme';

type Control = HTMLInputElement | HTMLSelectElement;

export const form = document.querySelector<HTMLFormElement>('#controls')!;

// the choices are the card's own, so the page offers what the editor does
const fill = (name: string, options: { label: string; value: string }[]) => {
  const select = form.elements.namedItem(name) as HTMLSelectElement;
  for (const { label, value } of options) select.add(new Option(label, value));
};

for (const key of ['artwork', 'hopper_artwork', 'details'] as const) {
  fill(key, choiceOptions(key));
}

// each language under its own name, as a profile's language picker lists them
fill(
  'language',
  TRANSLATED_LANGUAGES.map((value) => ({
    value,
    label: new Intl.DisplayNames([value], { type: 'language' }).of(value)!,
  })),
);
fill(
  'model',
  Object.entries(MODEL_LABELS).map(([value, label]) => ({ value, label })),
);

// every stat the details can list, ticked as the card starts
for (const { value, label } of localizedOptions(STAT_ITEMS, 'editor.stats')) {
  const chip = document.createElement('label');
  const box = Object.assign(document.createElement('input'), {
    type: 'checkbox',
    name: 'stats',
    value,
  });
  // Keep the chips in place, but read checked stats in selection order,
  // just as Home Assistant's ordered picker saves them.
  box.addEventListener('input', () => {
    if (!box.checked) return;
    const stats = controls('stats');
    stats.splice(stats.indexOf(box), 1);
    stats.push(box);
  });
  chip.dataset['stat'] = value;
  chip.append(
    box,
    Object.assign(document.createElement('span'), { textContent: label }),
  );
  document.querySelector('#stats')!.append(chip);
}
addSwatches();

// The stats and accent buttons are now in the form. Include the controls
// above the preview too, which belong to the form through their form attribute.
const byName = new Map<string, Control[]>();
for (const element of form.elements) {
  if (
    (element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement) &&
    element.name
  ) {
    byName.set(element.name, [...(byName.get(element.name) ?? []), element]);
  }
}

/**
 * The form's controls for a field.
 * @param {string} name - The field
 * @returns {Control[]} Its controls, none for a name the form lacks
 */
export const controls = (name: string): Control[] => byName.get(name) ?? [];

/**
 * What the form's controls hold under a name, as the shared link writes it:
 * the choice made, the boxes ticked, or a switch's value when on and its
 * `data-off` value when off.
 * @param {string} name - The name
 * @returns {string} Its value
 */
export const read = (name: string): string => {
  const all = controls(name);
  const [first] = all;
  if (
    !(first instanceof HTMLInputElement) ||
    (first.type !== 'radio' && first.type !== 'checkbox')
  ) {
    return first?.value ?? '';
  }
  const on = all
    .filter((input) => (input as HTMLInputElement).checked)
    .map((input) => input.value);
  if (first.type === 'checkbox' && all.length === 1 && !on.length) {
    return first.dataset['off'] ?? '';
  }
  return on.join(',');
};

/**
 * Sets what the form's controls hold under a name. A value they do not
 * offer leaves them as they were. This changes the controls only: the draft
 * hears of it through {@link report}.
 * @param {string} name - The name
 * @param {string} value - Its value, as {@link read} gives it
 */
export const write = (name: string, value: string): void => {
  const all = controls(name);
  const [first] = all;
  if (first instanceof HTMLSelectElement) {
    if (
      first.value !== value &&
      Array.from(first.options).some((option) => option.value === value)
    ) {
      first.value = value;
    }
  } else if (first?.type === 'radio') {
    const chosen = all.find((input) => input.value === value);
    if (chosen) (chosen as HTMLInputElement).checked = true;
  } else if (first?.type === 'checkbox') {
    const on = value.split(',');
    if (name === 'stats')
      all.sort((a, b) => on.indexOf(a.value) - on.indexOf(b.value));
    for (const input of all as HTMLInputElement[]) {
      input.checked = on.includes(input.value);
    }
  } else if (first && first.value !== value) {
    // an unchanged value leaves the caret where the visitor is typing
    first.value = value;
  }
};

/** Offer the hopper states of the model shown. A model without a hopper hides the row. */
const offerHopper = (model: Model): void => {
  const choices = hopperChoices(model);
  const hopper = controls('hopper')[0] as HTMLSelectElement;
  const offered = Array.from(hopper.options, (option) => option.value);
  if (
    !choices.length ||
    choices.map(({ value }) => value).join() === offered.join()
  )
    return;
  hopper.replaceChildren();
  fill('hopper', choices);
};

let shown = newDraft(
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
);

/**
 * The demo draft the form shows.
 * @returns {DemoDraft} The current draft
 */
export const draft = (): DemoDraft => shown;

/**
 * Makes a draft the current one and shows it in the controls: each field's
 * value as the draft holds it for the card and robot row being edited.
 * @param {DemoDraft} next - The draft to show
 */
export const show = (next: DemoDraft): void => {
  shown = next;
  offerHopper(held(next, 'model') as Model);
  for (const name of Object.keys(FIELDS)) write(name, held(next, name));
};

/**
 * Reports an edit made in the controls to the draft, then shows the draft.
 * @param {string} name - The field the visitor changed
 */
export const report = (name: string): void =>
  show(edit(shown, name, read(name)));

show(shown);
