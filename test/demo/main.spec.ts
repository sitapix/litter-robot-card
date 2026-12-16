import { openDemoPage } from '@test/helpers/demo-page';
import { expect, it } from 'vitest';

it('restores a shared demo and keeps each layout’s settings in its own link and YAML', async ({
  onTestFinished,
}) => {
  onTestFinished(openDemoPage('#card=compact&gauges=bars&title=Laundry%3A'));

  await import('../../demo/main');
  const choose = (card: string) =>
    document
      .querySelector<HTMLInputElement>(`input[name=card][value=${card}]`)!
      .click();
  const yaml = () => {
    document.querySelector<HTMLButtonElement>('#get-yaml')!.click();
    return document.querySelector('#yaml')!.textContent;
  };
  const compact = yaml();
  expect(compact).toContain('layout: compact');
  expect(compact).toContain('gauges: bars');
  expect(compact).toContain("title: 'Laundry:'");

  choose('group');
  const robotButton = (name: string) =>
    document
      .querySelector<HTMLButtonElement>(`#robot-list [aria-label="${name}"]`)!
      .click();
  const add = () =>
    document.querySelector<HTMLButtonElement>('#add-robot')!.click();
  const edit = (selector: string, value: string) => {
    const input = document.querySelector<HTMLInputElement | HTMLSelectElement>(
      selector,
    )!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const models = () =>
    Array.from(
      document.querySelectorAll<HTMLSelectElement>('#robot-list select'),
      (select) => select.value,
    );
  expect(yaml()).toBe(
    'type: custom:litter-robot-card\nrobots:\n  - device_id: YOUR_DEVICE_ID_1\n  - device_id: YOUR_DEVICE_ID_2\n    color: black',
  );
  expect(location.hash).toContain('card=group');
  add();
  expect(location.hash).toContain('count=3');
  add();
  add();
  add();
  expect(models()).toEqual(['lr5', 'lr4', 'lr5-pro', 'lr3', 'lre', 'lr5']);
  edit('#robot-list [aria-label="Preview model for Robot 6"]', 'lr5-pro');
  edit('#robot-list input', 'Upstairs');
  document
    .querySelector<HTMLInputElement>('[name=color][value=black]')!
    .click();
  robotButton('Move Upstairs up');
  expect(models()).toEqual(['lr5', 'lr4', 'lr5-pro', 'lr3', 'lr5-pro', 'lre']);
  expect(yaml()).toContain(
    '  - device_id: YOUR_DEVICE_ID_5\n    title: Upstairs\n    color: black',
  );
  expect(yaml()).not.toMatch(/\ntitle:|model:|artwork:|robot-device/);
  const guide = document.querySelectorAll('#yaml-robots dd')[4]!;
  expect(guide.firstChild!.textContent).toBe('Upstairs');
  expect(guide.querySelector('span')!.textContent).toBe('Litter-Robot 5 Pro');
  expect(location.hash).toContain('r6.model=lr5-pro');
  expect(location.hash).toContain('r6.title=Upstairs');
  robotButton('Edit Hall Robot');
  robotButton('Remove Hall Robot');
  edit('#robot-list [aria-label="Preview model for Laundry Robot"]', 'lr3');
  expect(models()).toEqual(['lr3', 'lr5-pro', 'lr3', 'lr5-pro', 'lre']);
  expect(
    document.querySelector<HTMLInputElement>('[name=litter]')!.disabled,
  ).toBe(true);
  robotButton('Edit Upstairs');
  expect(
    document.querySelector<HTMLInputElement>('[name=litter]')!.disabled,
  ).toBe(false);
  const multiple = yaml();
  expect(multiple).toContain(
    '  - device_id: YOUR_DEVICE_ID_4\n    title: Upstairs',
  );
  expect(multiple).not.toContain('YOUR_DEVICE_ID_6');
  const link = location.hash;

  choose('pets');
  expect(yaml()).toBe('type: custom:litter-robot-pet-card');
  expect(location.hash).not.toMatch(/title|gauges/);
  const weight =
    document.querySelector<HTMLInputElement>('input[name=weight]')!;
  const visits =
    document.querySelector<HTMLInputElement>('input[name=visits]')!;
  expect(weight.checked && visits.checked).toBe(true);
  weight.click();
  expect(yaml()).toBe(
    "type: custom:litter-robot-pet-card\nweight:\n  presentation: 'off'",
  );
  expect(location.hash).toContain('weight=off');
  choose('full');
  expect(weight.checked && visits.checked).toBe(true);
  expect(yaml()).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID',
  );
  choose('compact');
  expect(yaml()).toBe(compact);
  choose('group');
  expect(yaml()).toBe(multiple);
  expect(location.hash).toBe(link);
  for (let i = 0; i < 4; i++)
    document
      .querySelector<HTMLButtonElement>('#robot-list [title="Remove robot"]')!
      .click();
  expect(yaml()).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID',
  );
  expect(
    document.querySelector<HTMLButtonElement>(
      '#robot-list [title="Remove robot"]',
    )!.disabled,
  ).toBe(true);
  add();
  expect(yaml()).toContain('robots:');
  expect(yaml()).not.toMatch(/controls_style:|picture:|show_actions:/);
  const remove = () =>
    document
      .querySelector<HTMLButtonElement>('#robot-list [title="Remove robot"]')!
      .click();
  remove();
  document
    .querySelector<HTMLInputElement>('[name=picture][value=small]')!
    .click();
  document.querySelector<HTMLInputElement>('[name=show_actions]')!.click();
  edit('[name=controls_style]', 'popup');
  const single = yaml();
  expect(single).toContain('picture: small');
  expect(single).toContain('show_actions: false');
  expect(single).toContain('controls_style: popup');
  add();
  expect(yaml()).toContain('picture: small');
  expect(yaml()).toContain('show_actions: false');
  expect(yaml()).toContain('controls_style: popup');
  expect(location.hash).toContain('picture=small');
  choose('pets');
  choose('group');
  remove();
  expect(yaml()).toBe(single);
  document
    .querySelector<HTMLInputElement>('[name=picture][value=medium]')!
    .click();
  add();
  expect(
    document.querySelector<HTMLInputElement>('[name=picture]:checked')!.value,
  ).toBe('small');
  expect(yaml()).toContain('picture: medium');
  expect(location.hash).toContain('picture=medium');
  remove();
  expect(
    document.querySelector<HTMLInputElement>('[name=picture]:checked')!.value,
  ).toBe('medium');
  expect(yaml()).toBe(single.replace('picture: small', 'picture: medium'));
  choose('compact');
  expect(new URLSearchParams(location.hash.slice(1)).get('gauges')).toBe(
    'bars',
  );
});
