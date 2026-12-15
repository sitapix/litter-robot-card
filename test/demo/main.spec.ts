import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

it('restores a shared demo and keeps each layout’s settings in its own link and YAML', async ({
  onTestFinished,
}) => {
  const html = readFileSync('demo/index.html', 'utf8');
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.replaceChildren(...page.body.children);
  const url = location.href;
  history.replaceState(null, '', '#card=compact&gauges=bars&title=Laundry%3A');
  vi.stubGlobal('loadCardHelpers', vi.fn().mockResolvedValue({}));
  vi.spyOn(console, 'info').mockImplementation(() => {});
  // jsdom has no modal dialog. The demo fills in the YAML before opening it.
  Object.assign(document.querySelector('#yaml-dialog')!, {
    showModal: vi.fn(),
  });
  onTestFinished(() => {
    document.body.replaceChildren();
    history.replaceState(null, '', url);
    vi.unstubAllGlobals();
  });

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
  expect(compact).toContain('title: "Laundry:"');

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
    'type: custom:litter-robot-pet-card\nweight:\n  presentation: "off"',
  );
  expect(location.hash).toContain('weight=off');
  choose('full');
  expect(weight.checked && visits.checked).toBe(true);
  expect(yaml()).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID',
  );
  choose('compact');
  expect(yaml()).toBe(compact);
  expect(new URLSearchParams(location.hash.slice(1)).get('gauges')).toBe(
    'bars',
  );
});
