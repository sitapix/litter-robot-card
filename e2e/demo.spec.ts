import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

/** The demo page as `yarn demo` builds it for the docs site. */
const SITE = join(process.cwd(), 'site', 'demo');
const ORIGIN = 'http://demo.test';
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
};

const open = async (page: Page, view = ''): Promise<void> => {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = path === '/' ? '/index.html' : path;
    try {
      return await route.fulfill({
        contentType: TYPES[extname(file)] ?? 'application/octet-stream',
        body: await readFile(join(SITE, file)),
      });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  await page.goto(`${ORIGIN}/${view}`);
  await expect(page.locator('#frame > *')).toBeVisible();
};

/** Shows one tab of the settings: two for the pretend robot, two for the card. */
const tab = (page: Page, name: 'Status' | 'Device' | 'Picture' | 'Layout') =>
  page.locator('#tabs').getByText(name, { exact: true }).click();

const status = (page: Page) =>
  page.locator('litter-robot-card litter-robot-litter-status');

test('shows the card on a ready robot', async ({ page }) => {
  await open(page);
  await expect(page.locator('litter-robot-card')).toContainText(
    'Laundry Robot',
  );
  await expect(status(page)).toContainText('Ready');
});

test('a status picked in the form reaches the card', async ({ page }) => {
  await open(page);
  await page.getByText('Drawer full', { exact: true }).click();
  await expect(status(page)).toContainText('Drawer full');
  await page.getByText('Offline', { exact: true }).click();
  await expect(page.locator('litter-robot-card')).toContainText('Offline');
});

test('Start cycle runs a cycle', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start cycle' }).click();
  await expect(page.locator('input[name=status][value=ccp]')).toBeChecked();
  await expect(page.locator('litter-robot-card')).toContainText(/Cleaning/);
});

test('the hopper switch only appears with a hopper, and then shows it', async ({
  page,
}) => {
  await open(page);
  const always = page.locator('#hopper-always');
  await expect(always).toBeHidden();
  await tab(page, 'Device');
  await page.locator('select[name=hopper]').selectOption('enabled');
  await tab(page, 'Layout');
  await expect(always).toBeVisible();
  const card = page.locator('litter-robot-card');
  await expect(card).not.toContainText('LitterHopper ready');
  await always.locator('input').check();
  await expect(card).toContainText('LitterHopper ready');
  // one that needs refilling speaks up whether asked to or not
  await always.locator('input').uncheck();
  await tab(page, 'Device');
  await page.locator('select[name=hopper]').selectOption('empty');
  await expect(card).toContainText('Refill LitterHopper');
});

test('opening the details does not open the controls', async ({ page }) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  await tab(page, 'Layout');
  await page.getByLabel('Details open').check();
  await expect(card.locator('litter-robot-pet-states')).toBeVisible();
  await expect(card.locator('ha-card[data-controls-open]')).toHaveCount(0);
});

test('the page stays put while the card and its settings change', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  for (const choice of ['Mini', 'Pets', 'Wide', 'Dark', 'Robot']) {
    await page.locator('.stage-bar').getByText(choice, { exact: true }).click();
    const [page_, window_] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      innerHeight,
    ]);
    expect(page_).toBe(window_);
    await expect(page.locator('#frame > *')).toBeInViewport();
  }
  // each tab of settings fits its column, so nothing has to scroll
  for (const name of ['Device', 'Picture', 'Layout', 'Status'] as const) {
    await tab(page, name);
    const [content, column] = await page.evaluate(() => {
      const controls = document.querySelector('#controls')!;
      return [controls.scrollHeight, controls.clientHeight];
    });
    expect(content).toBeLessThanOrEqual(column);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
});

test('a shared view comes back as it was left', async ({ page }) => {
  await open(
    page,
    '#card=robot&status=ccp&litter=99&waste=46&expand_details=1&width=720&theme=dark',
  );
  await expect(page.locator('#litter')).toHaveValue('99');
  await expect(page.locator('input[name=width][value="720"]')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(status(page)).toContainText('Cleaning');
  await expect(
    page.locator('litter-robot-card litter-robot-pet-states'),
  ).toBeVisible();
});

test('the globe turns over the photo while a Litter-Robot 5 cleans', async ({
  page,
}) => {
  await open(page);
  // the demo starts with the animation on, to show it
  await tab(page, 'Picture');
  await expect(page.getByLabel('Turn the globe while cleaning')).toBeChecked();
  await tab(page, 'Status');
  const overlay = page.locator('litter-robot-globe-motion');
  const clip = overlay.locator('video');
  await expect(overlay).toBeAttached();
  // nothing is fetched or shown until a cycle runs
  await expect(clip).toHaveCount(0);

  await page.getByText('Cleaning', { exact: true }).click();
  const photo = page.locator('litter-robot-card .robot-image-stack img');
  await expect(photo).toBeVisible();
  const plays = await page.evaluate(
    () =>
      !!document
        .createElement('video')
        .canPlayType('video/mp4; codecs="avc1.42C01E"'),
  );
  if (plays) {
    await expect(clip).toHaveCount(1);
    await expect
      .poll(() => clip.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
    // the clip sits inside the photo, over the globe
    const [inner, outer] = [
      await clip.boundingBox(),
      await photo.boundingBox(),
    ];
    expect(inner!.x).toBeGreaterThan(outer!.x);
    expect(inner!.y + inner!.height).toBeLessThan(outer!.y + outer!.height);
  } else {
    // a browser without the codec keeps the photo
    await expect(clip).toHaveCount(0);
  }

  await page.getByText('Ready', { exact: true }).click();
  await expect(clip).toHaveCount(0);
});

test('shows the matching ramp in the same photo slot when the switch is on', async ({
  page,
}) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const show = page.getByLabel('Show ramp');
  const image = card.locator('.robot-image-stack img').first();
  const original = await image.boundingBox();
  // the model is the pretend robot's; the ramp and colour are the card's
  const model = async (value: string) => {
    await tab(page, 'Device');
    await page
      .getByRole('combobox', { name: 'Model', exact: true })
      .selectOption(value);
    await tab(page, 'Picture');
  };
  await tab(page, 'Picture');
  await expect(show).not.toBeChecked();
  await show.check();
  const ramp = card.locator('img.ramp');
  await expect(ramp).toHaveAttribute('src', /lr5-ramp-white/);
  await expect
    .poll(() => ramp.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const bounds = await card.locator('.ramped-photo').boundingBox();
  for (const prop of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(original![prop] - bounds![prop])).toBeLessThan(1);
  }
  await model('lr5-pro');
  await expect(ramp).toHaveAttribute('src', /lr5-ramp-white/);
  await expect(card.locator('.ramp-robot img')).toHaveAttribute(
    'src',
    /lr5-pro-white/,
  );
  await model('lr4');
  await page.getByText('Black', { exact: true }).click();
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-black/);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('show_ramp: true');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await model('lre');
  await expect(show).toBeHidden();
  await expect(ramp).toHaveCount(0);
});

test('gives the YAML for what is shown', async ({ page }) => {
  await open(page);
  await page.getByText('Mini', { exact: true }).click();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toHaveText(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\nmini: true',
  );
});

test('the pet card takes the place of the robot', async ({ page }) => {
  await open(page);
  await page.locator('.stage-bar').getByText('Pets', { exact: true }).click();
  await expect(page.locator('litter-robot-pet-card')).toContainText('Ada');
});

test('changes just the rear silhouette for the hopper, independently of its status and ramp', async ({
  page,
}) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const body = card.locator('.robot-image-stack img').first();
  const mode = page.getByRole('combobox', {
    name: 'LitterHopper artwork',
    exact: true,
  });
  const hardware = page.getByRole('combobox', {
    name: 'LitterHopper',
    exact: true,
  });
  const model = page.getByRole('combobox', { name: 'Model', exact: true });
  // the robot and its hopper are the pretend house's; the artwork, ramp and
  // colour are the card's, under the other tab
  const fit = async (select: typeof model, value: string) => {
    await tab(page, 'Device');
    await select.selectOption(value);
    await tab(page, 'Picture');
  };
  await expect(body).toHaveAttribute('src', /lr5-white-no-hopper/);
  // an empty hopper adds its own status line, so the photo is measured after it
  await fit(hardware, 'empty');
  await expect(body).toHaveAttribute('src', /lr5-white\.[^/]+\.avif/);
  const bounds = await body.boundingBox();
  await mode.selectOption('none');
  await expect(body).toHaveAttribute('src', /lr5-white-no-hopper/);
  expect(await body.boundingBox()).toEqual(bounds);
  await expect(card).toContainText('Refill LitterHopper');
  await page.getByLabel('Show ramp').check();
  await fit(model, 'lr4');
  await expect(body).toHaveAttribute('src', /lr4-white\.[^/]+\.avif/);
  const withRamp = await body.boundingBox();
  await mode.selectOption('installed');
  await expect(body).toHaveAttribute('src', /lr4-white-with-hopper/);
  await expect
    .poll(() => body.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(560);
  expect(await body.boundingBox()).toEqual(withRamp);
  await expect(card.locator('img.ramp')).toHaveAttribute(
    'src',
    /lr4-ramp-white/,
  );
  await fit(model, 'lr5-pro');
  await page.getByText('Black', { exact: true }).click();
  await mode.selectOption('none');
  await expect(body).toHaveAttribute('src', /lr5-pro-black-no-hopper/);
  await fit(model, 'lre');
  await expect(mode).toBeHidden();
  await expect(card.locator('img.ramp')).toHaveCount(0);
});
