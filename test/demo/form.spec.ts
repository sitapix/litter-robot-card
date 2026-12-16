import { openDemoPage } from '@test/helpers/demo-page';
import { expect, it } from 'vitest';
import {
  edit,
  FIELDS,
  hopperChoices,
  newDraft,
  SETTINGS,
} from '../../demo/draft';

it('has a control for every field of the demo draft, with the same choices in the same order', async ({
  onTestFinished,
}) => {
  onTestFinished(openDemoPage('#'));
  const { controls, form, read, show } = await import('../../demo/form');

  const named = new Set<string>();
  for (const element of form.elements) {
    const { name } = element as HTMLInputElement;
    if (name && !(element instanceof HTMLOutputElement)) named.add(name);
  }
  expect([...named]).toEqual(Object.keys(FIELDS));
  expect([
    ...new Set(
      Array.from(
        form.querySelectorAll<HTMLElement>('[data-setting]'),
        (part) => part.dataset['setting'],
      ),
    ),
  ]).toEqual(SETTINGS);

  for (const [name, field] of Object.entries(FIELDS)) {
    const all = controls(name);
    const [first] = all;
    const offered =
      first instanceof HTMLSelectElement
        ? Array.from(first.options, (option) => option.value)
        : all.map((control) => control.value);
    if (field.type === 'choice' && name !== 'hopper')
      expect(offered, name).toEqual(field.values);
    if (field.type === 'list') expect(offered, name).toEqual(field.values);
    if (field.type === 'switch') {
      expect(offered, name).toEqual([field.on]);
      expect(first!.dataset['off'], name).toBe(field.off);
    }
    // the form starts by showing a draft with nothing chosen
    expect(read(name), name).toBe(field.start);
  }

  // the hopper's choices follow the model shown
  show(edit(edit(newDraft(), 'model', 'lr4'), 'hopper', 'empty'));
  const hopper = controls('hopper')[0] as HTMLSelectElement;
  expect(Array.from(hopper.options, (option) => option.value)).toEqual(
    hopperChoices('lr4').map(({ value }) => value),
  );
  expect(read('hopper')).toBe('empty');
});
