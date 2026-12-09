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

const chooseRobotColor = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: 'Robot color' })
    .getByText(name, { exact: true })
    .click();

const rampPicker = (page: Page) =>
  page.getByRole('combobox', { name: 'Ramp', exact: true });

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

test('shows the ramp in the same photo slot with its own color or the robot color', async ({
  page,
}) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const finish = rampPicker(page);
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
  const ramp = card.locator('img.ramp');
  await expect(finish).toHaveValue('none');
  await expect(ramp).toHaveCount(0);
  await finish.selectOption('auto');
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
  const body = card.locator('.ramp-robot img');
  await finish.selectOption('black');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-black/);
  await expect(body).toHaveAttribute('src', /lr4-white/);
  await chooseRobotColor(page, 'Black');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-black/);
  await finish.selectOption('white');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-white/);
  await expect(body).toHaveAttribute('src', /lr4-black/);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('ramp: white');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await expect(finish).toHaveValue('white');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-white/);
  await finish.selectOption('auto');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-black/);
  await finish.selectOption('none');
  await expect(ramp).toHaveCount(0);
  await expect(image).toHaveAttribute('src', /lr4-black/);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).not.toContainText('ramp');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await model('lre');
  await expect(finish).toBeHidden();
  await expect(ramp).toHaveCount(0);
});

test('restores a mixed-color demo link in the mini Picture section', async ({
  page,
}) => {
  await open(
    page,
    '#tab=picture&card=mini&mini_image=1&model=lr4&color=black&ramp=white',
  );
  const finish = rampPicker(page);
  const ramp = page.locator('litter-robot-card img.ramp');
  await expect(finish).toHaveValue('white');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-white/);
  await page.getByRole('checkbox', { name: 'Robot photo' }).uncheck();
  await expect(finish).toBeHidden();
  await expect(ramp).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Robot photo' }).check();
  await expect(finish).toHaveValue('white');
  await expect(ramp).toHaveAttribute('src', /lr4-ramp-white/);
});

test('the LR4 ramp meets the entrance and fits the photographed footprint', async ({
  page,
}) => {
  await open(page, '#model=lr4&tab=picture&ramp=auto');
  const ramp = page.locator('litter-robot-card img.ramp');
  for (const finish of ['White', 'Black']) {
    await chooseRobotColor(page, finish);
    await expect(ramp).toHaveAttribute(
      'src',
      new RegExp('lr4-ramp-' + finish.toLowerCase()),
    );
    const profile = await ramp.evaluate(async (image: HTMLImageElement) => {
      await image.decode();
      const photo = image
        .parentElement!.querySelector('.ramp-robot img')!
        .getBoundingClientRect();
      const frame = image.getBoundingClientRect();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);

      // Landmarks from the installed-ramp reference, measured from the corner
      // of a 560-wide robot photo. They exercise the card's placement as well
      // as the shape of the foreground, in either finish.
      const pixel = (x: number, y: number) =>
        ctx.getImageData(
          Math.round(
            ((photo.left - frame.left + (x * photo.width) / 560) *
              canvas.width) /
              frame.width,
          ),
          Math.round(
            ((photo.top - frame.top + (y * photo.width) / 560) *
              canvas.height) /
              frame.height,
          ),
          1,
          1,
        ).data;
      return {
        hinge: pixel(401, 352)[3],
        // The rear edge covers the curved sill all the way to the far tab.
        coversSill: [
          [350, 351],
          [380, 349],
          [407, 346],
          [429, 342],
          [445, 339],
          [457, 335],
          [464, 333],
        ].every(([x, y]) => pixel(x, y)[3] === 255),
        nearFoot: pixel(458, 814)[3],
        farFoot: pixel(761, 711)[3],
        // Two points just inside the rounded edge and one below its taper.
        farFootContour: [
          pixel(737, 705)[3],
          pixel(739, 711)[3],
          pixel(735, 715)[3],
        ],
        // Sample the molded edges where the two feet meet the floor.
        footFinishes: [pixel(473, 832), pixel(756, 715)].map(([red]) =>
          red > 160 ? 'White' : 'Black',
        ),
        beneathApron: pixel(624, 764)[3],
        behindNearRail: pixel(314, 570)[3],
        beyondFrontFoot: pixel(803, 703)[3],
        // Compare both ends of each landing with the rolled riser behind it.
        treadRelief: [
          [436, 503, 427, 448],
          [580, 478, 506, 438],
          [506, 653, 463, 586],
          [684, 618, 606, 562],
        ].every(([x, y, rx, ry]) => pixel(x, y)[0] > pixel(rx, ry)[0] + 6),
      };
    });
    expect(profile).toEqual({
      hinge: 255,
      coversSill: true,
      nearFoot: 255,
      farFoot: 255,
      farFootContour: [255, 255, 0],
      footFinishes: [finish, finish],
      beneathApron: 0,
      behindNearRail: 0,
      beyondFrontFoot: 0,
      treadRelief: true,
    });
  }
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
  await rampPicker(page).selectOption('auto');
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
  await chooseRobotColor(page, 'Black');
  await mode.selectOption('none');
  await expect(body).toHaveAttribute('src', /lr5-pro-black-no-hopper/);
  await fit(model, 'lre');
  await expect(mode).toBeHidden();
  await expect(card.locator('img.ramp')).toHaveCount(0);
});

test('another robot can be chosen for the picture alone', async ({ page }) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const body = card.locator('.robot-image-stack img').first();
  await tab(page, 'Picture');
  const shown = page.getByRole('combobox', {
    name: 'Robot shown',
    exact: true,
  });
  await shown.selectOption('lr4');
  await expect(body).toHaveAttribute('src', /lr4-white/);
  // the picture's own options follow the robot it shows
  await expect(page.getByLabel('Turn the globe while cleaning')).toBeHidden();
  await rampPicker(page).selectOption('auto');
  await expect(card.locator('img.ramp')).toHaveAttribute('src', /lr4-ramp/);
  await shown.selectOption('lr3');
  await expect(body).toHaveAttribute('src', /lr3-white\.[^/]+\.svg$/);
  await expect(card.locator('img.ramp')).toHaveCount(0);
  await chooseRobotColor(page, 'Black');
  await expect(body).toHaveAttribute('src', /lr3-black\.[^/]+\.svg$/);
  await shown.selectOption('lre');
  await expect(body).toHaveAttribute('src', /lre-black/);
  await expect(rampPicker(page)).toBeHidden();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('artwork: lre');
  await expect(page.locator('#yaml')).not.toContainText('animate_cleaning');
});

test('the picture takes a side of the card, or shrinks beside the name', async ({
  page,
}) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const photo = card.locator('.robot-image-stack');
  const name = card.locator('.card-title');
  // large and on the left to begin with: the picture leads, the name follows
  const [left, title] = [await photo.boundingBox(), await name.boundingBox()];
  expect(left!.x + left!.width).toBeLessThanOrEqual(title!.x);
  await tab(page, 'Picture');
  const pick = (choice: string) =>
    page.locator('#large-option').getByText(choice, { exact: true }).click();
  await pick('Right');
  const [right, after] = [await photo.boundingBox(), await name.boundingBox()];
  expect(right!.x).toBeGreaterThan(after!.x + after!.width);
  await pick('Small');
  const small = await photo.boundingBox();
  expect(left!.width).toBeGreaterThan(small!.width * 1.5);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('picture_size: small');
  await expect(page.locator('#yaml')).not.toContainText('picture_side');
});

test('the main button is tinted, or filled when asked', async ({ page }) => {
  await open(page);
  const fill = (name: string) =>
    page
      .getByRole('button', { name })
      .evaluate((button) => getComputedStyle(button).backgroundColor);
  // tinted, it is the grey of the button beside it
  const grey = await fill('Mark drawer empty');
  expect(await fill('Start cycle')).toBe(grey);
  await tab(page, 'Layout');
  await page.getByText('Filled', { exact: true }).click();
  await expect.poll(() => fill('Start cycle')).not.toBe(grey);
  expect(await fill('Mark drawer empty')).toBe(grey);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('button_style: filled');
});
