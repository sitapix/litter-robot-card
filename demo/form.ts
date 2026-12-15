import { choiceOptions } from '../src/cards/editors/choice-fields';
import { localizedOptions } from '../src/cards/editors/select-options';
import { TRANSLATED_LANGUAGES } from '../src/common/localize';
import { DEFAULT_MODEL, MODEL_LABELS } from '../src/common/robot-model';
import {
  DEFAULT_GRAPH_PRESENTATION,
  PET_METRICS,
  STAT_ITEMS,
} from '../src/types/config';
import { canFitHopper, type Model } from './house';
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

export const controls = (name: string): Control[] => byName.get(name) ?? [];

export const settingNames = new Set(
  Array.from(
    form.querySelectorAll<HTMLElement>('[data-setting]'),
    (part) => part.dataset['setting']!,
  ),
);

/**
 * What the form holds under a name, as the address writes it: the choice
 * made, the boxes ticked, or a switch's value when on and its `data-off`
 * value when off.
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
 * Sets what the form holds under a name; a value it does not offer, as from
 * an old address, leaves it as it was.
 * @param {string} name - The name
 * @param {string} value - Its value, as {@link read} gives it
 */
export const write = (name: string, value: string): void => {
  const all = controls(name);
  const [first] = all;
  if (first instanceof HTMLSelectElement) {
    if (Array.from(first.options).some((option) => option.value === value)) {
      first.value = value;
    }
  } else if (first?.type === 'radio') {
    const chosen = all.find((input) => input.value === value);
    if (chosen) (chosen as HTMLInputElement).checked = true;
  } else if (first?.type === 'checkbox') {
    const on = value.split(',');
    for (const input of all as HTMLInputElement[]) {
      input.checked = on.includes(input.value);
    }
  } else if (first) {
    first.value = value;
  }
};

// The same refill warning comes from different readings on the LR4 and LR5.
export const hopperChoices = (previous = read('hopper')): void => {
  const model = read('model') as Model;
  if (!canFitHopper(model)) return;
  const lr4 = model === 'lr4';
  const ready = lr4 ? 'enabled' : 'ready';
  const refill = lr4 ? 'empty' : 'litter_low';
  const hopper = controls('hopper')[0] as HTMLSelectElement;
  hopper.replaceChildren();
  fill('hopper', [
    { value: '', label: 'Not fitted' },
    { value: ready, label: lr4 ? 'Enabled' : 'Ready' },
    { value: refill, label: lr4 ? 'Empty' : 'Litter low' },
    ...(lr4
      ? [{ value: 'motor_fault_short', label: 'Motor fault' }]
      : [
          { value: 'jammed', label: 'Jammed' },
          { value: 'offline', label: 'Offline' },
        ]),
    { value: 'disabled', label: 'Disabled' },
  ]);
  if (['enabled', 'ready'].includes(previous)) write('hopper', ready);
  else if (['empty', 'litter_low'].includes(previous)) write('hopper', refill);
  else write('hopper', previous);
};

write('model', DEFAULT_MODEL);
for (const metric of PET_METRICS) write(metric, DEFAULT_GRAPH_PRESENTATION);

// the visitor's own theme, unless the address says otherwise
write(
  'theme',
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
);

/** What the form holds before anything is chosen: the address leaves it out. */
export const initial = new Map(
  [...byName.keys()].map((name) => [name, read(name)]),
);
