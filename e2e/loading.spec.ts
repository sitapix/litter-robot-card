import { expect, type Page, test } from '@playwright/test';
import { ROBOT } from '../demo/house';
import { type CardClass, mount } from './card';

const changeLanguage = (page: Page, language: string) =>
  page.evaluate((next) => {
    (window as unknown as { changeLanguage(tag: string): void }).changeLanguage(
      next,
    );
  }, language);

for (const installation of ['marketplace', 'hacs'] as const) {
  test(`${installation} loads one picture, the selected language and both editors from the release`, async ({
    page,
  }) => {
    const requests: string[] = [];
    const pictures: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('.avif')) pictures.push(url.pathname);
      if (url.pathname.endsWith('.js'))
        requests.push(url.pathname.split('/').pop()! + url.search);
    });
    await mount(page, { device_id: ROBOT }, { installation });
    const image = page.locator('litter-robot-card img').first();
    await image.evaluate((img: HTMLImageElement) => img.decode());
    expect(pictures).toHaveLength(1);
    await expect(page.getByText('Waste drawer', { exact: true })).toBeVisible();
    expect(
      requests.some((name) => /^(en|de|es|fr|nl|editors)\./.test(name)),
    ).toBe(false);
    expect(
      await page.evaluate(
        () => !!customElements.get('litter-robot-card-editor'),
      ),
    ).toBe(false);

    const startup = requests.length;
    await changeLanguage(page, 'de-DE');
    await expect(
      page.getByText('Abfallschublade', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Aktivität & Details', { exact: true }),
    ).toBeVisible();
    await changeLanguage(page, 'en');
    await expect(page.getByText('Waste drawer', { exact: true })).toBeVisible();
    await changeLanguage(page, 'de');
    await expect(
      page.getByText('Abfallschublade', { exact: true }),
    ).toBeVisible();
    expect(requests.slice(startup)).toEqual([
      expect.stringMatching(/^de\..+\.js$/),
    ]);

    const editors = await page.evaluate(async () =>
      Promise.all(
        ['litter-robot-card', 'litter-robot-pet-card'].map(async (name) => {
          const Card = customElements.get(name) as CardClass;
          const editor = await Card.getConfigElement();
          return editor?.localName;
        }),
      ),
    );
    expect(editors).toEqual([
      'litter-robot-card-editor',
      'litter-robot-pet-card-editor',
    ]);
    expect(requests.slice(startup + 1)).toEqual([
      expect.stringMatching(/^editors\..+\.js$/),
    ]);
  });
}

test('leaves YAML editing available when the visual editors are missing', async ({
  page,
}) => {
  await mount(page, { device_id: ROBOT });
  await page.route('**/editors.*.js', (route) =>
    route.fulfill({ status: 404 }),
  );
  const available = await page.evaluate(async () => {
    const Card = customElements.get('litter-robot-card') as CardClass;
    return (await Card.getConfigElement()) !== undefined;
  });
  expect(available).toBe(false);
  await expect(page.getByText('Waste drawer', { exact: true })).toBeVisible();
});

test('keeps English when a language is missing and still loads another language', async ({
  page,
}) => {
  await mount(page, {}, {}, 360, 'litter-robot-pet-card');
  await page.route('**/es.*.js', (route) => route.fulfill({ status: 404 }));
  const failed = page.waitForResponse('**/es.*.js');
  await changeLanguage(page, 'es');
  expect((await failed).status()).toBe(404);
  await expect(page.locator('.card-title')).toHaveText('Pets');
  await changeLanguage(page, 'fr-CA');
  await expect(page.locator('.card-title')).toHaveText('Animaux');
});
