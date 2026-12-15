import { expect, type Page, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { MODEL_KEYS, ROBOT_COLORS } from '../src/types/config';
import { checkIcons } from './icon-alignment';

/** The demo page as `pnpm demo` builds it for the docs site. */
const SITE = join(process.cwd(), 'site', 'demo');
const ORIGIN = 'http://demo.test';
const DEMO = '/litter-robot-card/demo/';
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

const open = async (page: Page, view = ''): Promise<void> => {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!path.startsWith(DEMO)) return route.fulfill({ status: 404 });
    const file = path.slice(DEMO.length) || 'index.html';
    try {
      return await route.fulfill({
        contentType: TYPES[extname(file)] ?? 'application/octet-stream',
        body: await readFile(join(SITE, file)),
      });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  await page.goto(`${ORIGIN}${DEMO}${view}`);
  await expect(page.locator('#frame > *')).toBeVisible();
};

/** Shows one tab of the settings: two for the pretend robot, three for the card. */
const tab = (
  page: Page,
  name: 'Status' | 'Device' | 'Picture' | 'Layout' | 'Details',
) => page.locator('#tabs').getByText(name, { exact: true }).click();

/** Picks one of a row of choices, by the row's name and the choice's. */
const choose = (page: Page, group: string, choice: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByText(choice, { exact: true })
    .click();

const chooseRobotColor = (page: Page, name: string) =>
  choose(page, 'Robot color', name);

const hopperArtwork = (page: Page) =>
  page.getByRole('combobox', { name: 'LitterHopper artwork', exact: true });

const bundledAvif = (name: string) => new RegExp(`/${name}\\.[^./]+\\.avif$`);

const status = (page: Page) =>
  page.locator('litter-robot-card [data-chip=status]');

const yaml = async (page: Page) => {
  await page.getByRole('button', { name: 'Get YAML' }).click();
  const text = await page.locator('#yaml').textContent();
  await page.keyboard.press('Escape');
  return text;
};

for (const layout of ['compact', 'full']) {
  test(`${layout} keeps stacked alerts clear of the menu as each warning clears`, async ({
    page,
  }) => {
    await open(
      page,
      `#model=lr5-pro&card=${layout}&picture=small&show_controls=true&hopper=ready&title=Milo`,
    );
    const update = (readings: Record<string, string>) =>
      page.evaluate((values) => {
        const { home } = (
          window as unknown as {
            demo: { home: { set(values: Record<string, string>): void } };
          }
        ).demo;
        home.set(values);
      }, readings);
    await update({
      drawer_removed: 'on',
      bonnet_removed: 'on',
      laser_dirty: 'on',
      status_code: 'br',
      hopper_status: 'litter_low',
      next_filter_replacement: '2020-01-01T00:00:00Z',
    });
    const chips = page.locator('#frame [data-chip]');
    const warnings = [
      'Reinsert waste drawer',
      'Refit bonnet',
      'Clean laser sensors',
      'Refill LitterHopper',
      'Replace filter',
    ];
    await expect(chips).toHaveText(warnings);
    const menu = page.locator('.controls-menu-trigger');
    for (const width of [200, 260, 290, 390]) {
      await page.locator('#frame').evaluate((frame, w) => {
        frame.style.setProperty('inline-size', `${w}px`, 'important');
        frame.style.transition = 'none';
      }, width);
      const button = (await menu.boundingBox())!;
      const first = (await chips.first().boundingBox())!;
      expect(first.y, `${width}px`).toBeGreaterThanOrEqual(
        button.y + button.height - 1,
      );
      const last = (await chips.last().boundingBox())!;
      const gauges = (await page.locator('litter-robot-levels').boundingBox())!;
      expect(gauges.y).toBeGreaterThanOrEqual(last.y + last.height);
    }
    await menu.click();
    await expect(page.locator('.controls-rows')).toBeVisible();
    await page.locator('.panel-close').click();
    await expect(chips).toHaveText(warnings);
    const updates: Record<string, string>[] = [
      { drawer_removed: 'off' },
      { bonnet_removed: 'off', status_code: 'rdy' },
      { laser_dirty: 'off' },
      { hopper_status: 'ready' },
      { next_filter_replacement: 'unknown' },
    ];
    for (const reading of updates) {
      await update(reading);
      warnings.shift();
      await expect(chips).toHaveText(warnings.length ? warnings : ['Ready']);
    }
  });
}

test('shows the card on a ready robot', async ({ page }) => {
  await open(page);
  await expect(page.locator('litter-robot-card')).toContainText(
    'Laundry Robot',
  );
  await expect(status(page)).toContainText('Ready');
});

test('Home Assistant icons line up with waiting and paused states', async ({
  page,
}) => {
  await open(page, '#status=cst&details=expanded');
  await expect(status(page).locator('ha-icon svg')).toBeVisible();
  await expect(
    page.locator('.action-symbol ha-icon svg').first(),
  ).toBeVisible();
  await checkIcons(page);
  await page.getByText('Paused', { exact: true }).click();
  await expect(
    status(page).locator('ha-icon[icon="mdi:pause-circle"]'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await checkIcons(page);
});

test('a status picked in the form reaches the card', async ({ page }) => {
  await open(page);
  await page.getByText('Drawer full', { exact: true }).click();
  await expect(status(page)).toContainText('Drawer full');
  await expect(page.locator('input[name=waste]')).toHaveValue('100');
  await tab(page, 'Device');
  await page.locator('input[name=waste]').press('Home');
  await expect(status(page)).toContainText('Ready');
  await tab(page, 'Status');
  await choose(page, 'Robot status', 'Offline');
  await expect(page.locator('litter-robot-card')).toContainText('Offline');
  await page.getByRole('button', { name: 'Send a cat in' }).click();
  await expect(page.locator('[data-chip=offline]')).toHaveCount(0);
  await expect(page.locator('input[name=status][value=cd]')).toBeChecked();
});

test('changing models hides unsupported sensors and restores the previous hopper', async ({
  page,
}) => {
  await open(page, '#tab=device&hopper=litter_low&card=compact&gauges=bars');
  const model = page.locator('select[name=model]');
  const card = page.locator('litter-robot-card');
  await model.selectOption('lr3');
  await expect(page.locator('select[name=hopper]')).toBeHidden();
  await expect(page.locator('input[name=litter]')).toBeHidden();
  await expect(card.locator('litter-robot-gauge')).toHaveCount(1);
  await tab(page, 'Layout');
  await expect(page.getByLabel('Levels side by side')).toBeHidden();
  await tab(page, 'Device');
  await model.selectOption('lr5');
  await expect(page.locator('select[name=hopper]')).toHaveValue('litter_low');
  await expect(card.locator('litter-robot-gauge')).toHaveCount(2);
  await expect(card).toContainText('Refill LitterHopper');
});

test('switching from LR4 to LR3 replaces the delay choices and restores the drawer countdown', async ({
  page,
}) => {
  await open(page, '#tab=device&model=lr4&status=df1');
  const card = page.locator('litter-robot-card');
  await expect(status(page)).toContainText('Ready');
  const menu = card.locator('.controls-menu-trigger');
  const delay = card.getByRole('combobox', { name: 'Cycle delay' });
  await menu.click();
  await delay.selectOption('30');
  await card.locator('.panel-close').click();
  await page.locator('select[name=model]').selectOption('lr3');
  await expect(status(page)).toContainText('2 cycles left');
  await menu.click();
  await expect(delay).toHaveValue('7');
  await expect(delay.locator('option')).toHaveText([
    '3 min',
    '7 min',
    '15 min',
  ]);
});

test('Start cycle runs a cycle', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start cycle' }).click();
  await expect(page.locator('input[name=status][value=ccp]')).toBeChecked();
  await expect(page.locator('litter-robot-card')).toContainText(/Cleaning/);
});

test('the hopper switch explains automatic alerts only while off', async ({
  page,
}) => {
  await open(page, '#tab=layout');
  const always = page.getByLabel('Always show LitterHopper status', {
    exact: true,
  });
  const hint = page.locator('#hopper-status-hint');
  await expect(always).toBeHidden();
  await expect(hint).toBeHidden();
  await tab(page, 'Device');
  await page.locator('select[name=hopper]').selectOption('ready');
  await tab(page, 'Layout');
  await expect(always).toBeVisible();
  await expect(hint).toBeVisible();
  await expect(always).toHaveAccessibleDescription(
    /refills, jams, motor faults or an offline hopper/,
  );
  const card = page.locator('litter-robot-card');
  await expect(card).not.toContainText('LitterHopper ready');
  await always.check();
  await expect(hint).toBeHidden();
  await expect(always).toHaveAccessibleDescription('');
  await expect(card).toContainText('LitterHopper ready');
  expect(await yaml(page)).toContain('hopper_status: always');
  // one that needs refilling speaks up whether asked to or not
  await always.uncheck();
  await expect(hint).toBeVisible();
  expect(await yaml(page)).not.toContain('hopper_status:');
  await tab(page, 'Device');
  await page.locator('select[name=hopper]').selectOption('litter_low');
  await expect(card).toContainText('Refill LitterHopper');
  await tab(page, 'Layout');
  await page.getByLabel('Preview model').selectOption('lr3');
  await expect(hint).toBeHidden();
});

test('opening the details does not open the controls', async ({ page }) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  await tab(page, 'Details');
  await page.getByLabel('Open details').selectOption('expanded');
  await expect(card.locator('litter-robot-pet-states')).toBeVisible();
  await expect(card.locator('ha-card[data-controls-open]')).toHaveCount(0);
});

test('timing and filter reminders follow their switches and model', async ({
  page,
}) => {
  await open(page, '#status=cst');
  await expect(status(page)).toContainText('Cleaning in about 7 min');
  await page.getByLabel('Show cleaning and sleep times').uncheck();
  await expect(status(page)).toContainText('Waiting to clean');
  await tab(page, 'Device');
  await page.getByLabel('Filter due').check();
  const filter = page.locator('[data-chip=filter]');
  await expect(filter).toContainText('Replace filter');
  await tab(page, 'Status');
  await page.getByLabel('Filter replacement reminder').uncheck();
  await expect(filter).toHaveCount(0);
  await tab(page, 'Device');
  await page.locator('select[name=model]').selectOption('lr3');
  await expect(page.getByLabel('Filter due')).toBeHidden();
  await tab(page, 'Status');
  await expect(page.getByLabel('Filter replacement reminder')).toBeHidden();
});

test('the selected option fits its label as settings and available choices change', async ({
  page,
}) => {
  await open(page, '#tab=picture');
  for (const width of [320, 375, 1024]) {
    await page.setViewportSize({ width, height: 850 });
    for (const card of ['Full', 'Compact']) {
      await choose(page, 'Card', card);
      await tab(page, 'Picture');
      const groups = page.locator('.segments:visible');
      const problems = await groups.evaluateAll((groups) =>
        groups
          .filter((group) => {
            const selected = group.querySelector(
              'label:not([hidden]) :checked + span',
            );
            if (!selected || getComputedStyle(selected).boxShadow === 'none')
              return true;
            return [...group.querySelectorAll('label:not([hidden]) span')].some(
              (label) => label.scrollWidth > label.clientWidth + 1,
            );
          })
          .map((group) => group.getAttribute('aria-label')),
      );
      expect(problems, `${card} at ${width}px`).toEqual([]);
    }
  }
});

test('the page stays put while the card and its settings change', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  for (const choice of ['Compact', 'Pets', 'Wide', 'Dark', 'Full']) {
    await page.locator('.stage-bar').getByText(choice, { exact: true }).click();
    const [page_, window_] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      innerHeight,
    ]);
    expect(page_).toBe(window_);
    await expect(page.locator('#frame > *')).toBeInViewport();
  }
  // each tab of settings fits its column, so nothing has to scroll
  for (const name of [
    'Device',
    'Picture',
    'Layout',
    'Details',
    'Status',
  ] as const) {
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
    '#card=full&status=ccp&litter=99&waste=46&details=expanded&width=720&theme=dark&unknown_option=true',
  );
  await expect(page).not.toHaveURL(/unknown_option/);
  await expect(page.locator('#litter')).toHaveValue('99');
  await expect(page.locator('input[name=width][value="720"]')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(status(page)).toContainText('Cleaning');
  await expect(
    page.locator('litter-robot-card litter-robot-pet-states'),
  ).toBeVisible();
});

test('restores a black robot demo link in the compact Picture section', async ({
  page,
}) => {
  await open(
    page,
    '#tab=picture&card=compact&picture=small&model=lr4&color=black',
  );
  const hopper = hopperArtwork(page);
  const photo = page.locator('litter-robot-card .compact-image img');
  await expect(hopper).toHaveValue('auto');
  await expect(photo).toHaveAttribute('src', bundledAvif('lr4-black'));
  await choose(page, 'Picture', 'None');
  await expect(hopper).toBeHidden();
  await expect(photo).toHaveCount(0);
  await choose(page, 'Picture', 'Small');
  await expect(hopper).toHaveValue('auto');
  await expect(photo).toHaveAttribute('src', bundledAvif('lr4-black'));
});

test('each preview starts with the same defaults as a new card', async ({
  page,
}) => {
  await open(page);
  const robot = 'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID';
  expect(await yaml(page)).toBe(robot);
  await choose(page, 'Card', 'Compact');
  expect(await yaml(page)).toBe(`${robot}\nlayout: compact`);
  await choose(page, 'Card', 'Pets');
  await expect(page.locator('litter-robot-pet-states')).toBeVisible();
  await expect(page.locator('litter-robot-pet-trend')).toHaveCount(0);
  expect(await yaml(page)).toBe('type: custom:litter-robot-pet-card');
});

test('a model change removes unsupported settings from YAML and the link, but keeps the draft', async ({
  page,
}) => {
  await open(
    page,
    '#tab=details&hopper=litter_low&filter_due=true&show_filter_reminder=false&hopper_status=always&hopper_artwork=installed&stats=pet_weight,total_cycles,next_filter_replacement,waste_drawer,hopper_connected',
  );
  const model = page.getByLabel('Preview model');
  const base = 'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID';
  const hopper = 'hopper_status: always\nhopper_artwork: installed';
  const lr5 = await yaml(page);
  expect(lr5).toBe(
    `${base}\nhopper_status: always\nshow_filter_reminder: false\nhopper_artwork: installed\nstats:\n  - pet_weight\n  - next_filter_replacement\n  - total_cycles\n  - waste_drawer\n  - hopper_connected`,
  );
  await model.selectOption('lr4');
  expect(await yaml(page)).toBe(
    `${base}\n${hopper}\nstats:\n  - pet_weight\n  - total_cycles\n  - waste_drawer\n  - hopper_connected`,
  );
  await expect(
    page.getByText('Next filter replacement', { exact: true }),
  ).toBeHidden();
  await expect(page.locator('#stats-hint')).toContainText(
    'Total cycles and Hopper connected',
  );
  await model.selectOption('lr3');
  const lr3 = `${base}\nstats:\n  - total_cycles\n  - waste_drawer`;
  expect(await yaml(page)).toBe(lr3);
  expect(
    Object.fromEntries(new URLSearchParams(new URL(page.url()).hash.slice(1))),
  ).toEqual({
    tab: 'details',
    model: 'lr3',
    stats: 'total_cycles,waste_drawer',
  });
  await model.selectOption('lr5');
  expect(await yaml(page)).toBe(lr5);
  await model.selectOption('lr3');
  await page.reload();
  expect(await yaml(page)).toBe(lr3);
});

test('the drawer countdown and hardware alerts follow the preview model, independently of the picture', async ({
  page,
}) => {
  await open(page, '#model=lr3&artwork=lr4');
  const model = page.getByLabel('Preview model');
  await choose(page, 'Robot status', '1 cycle left');
  await expect(status(page)).toContainText('1 cycle left');
  await expect(page.locator('#waste')).toHaveValue('95');
  await tab(page, 'Device');
  await page.getByLabel('Power warning').check();
  const card = page.locator('litter-robot-card');
  await expect(card).toContainText('Check power supply');
  await expect(page.getByLabel('Dirty laser sensors')).toBeHidden();
  await model.selectOption('lr4');
  await expect(card).toContainText('Check power supply');
  await page.getByLabel('Power warning').uncheck();
  await expect(status(page)).toContainText('Ready');
  await page.getByLabel('Dirty laser sensors').check();
  await expect(card).toContainText('Clean laser sensors');
  await tab(page, 'Status');
  await expect(page.getByText('1 cycle left', { exact: true })).toBeHidden();
  await choose(page, 'Robot status', 'Interrupted');
  await expect(
    card.getByRole('button', { name: 'Start cycle' }),
  ).toBeDisabled();
  await model.selectOption('lr5');
  await expect(card).not.toContainText('Check power supply');
  expect(await yaml(page)).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\nartwork: lr4',
  );
});

test('hidden picture choices and robot readings stay out of the copied card and shared pet link', async ({
  page,
}) => {
  await open(page, '#model=lr3&tab=picture&status=df2&power_warning=true');
  await chooseRobotColor(page, 'Grey');
  await expect(page.locator('#picture-hint')).toContainText('black means Grey');
  expect(await yaml(page)).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\ncolor: black',
  );
  await choose(page, 'Picture', 'None');
  await expect(page).not.toHaveURL(/color=/);
  expect(await yaml(page)).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\npicture: none',
  );
  await choose(page, 'Card', 'Pets');
  await expect(page.getByLabel('Preview model')).toBeHidden();
  expect(new URL(page.url()).hash).toBe('#card=pets');
  expect(await yaml(page)).toBe('type: custom:litter-robot-pet-card');
  await choose(page, 'Card', 'Full');
  await choose(page, 'Picture', 'Large');
  await expect(page.getByRole('radio', { name: 'Grey' })).toBeChecked();
});

test('Copy YAML selects the card text when the browser cannot write to the clipboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 610 });
  await open(page, '#title=on&accent=orange');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await page.getByRole('button', { name: 'Copy YAML' }).click();
  await expect(page.locator('#copied')).toContainText('Text selected');
  await expect(
    page.getByRole('button', { name: 'Close', exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Copy YAML' })).toBeInViewport({
    ratio: 1,
  });
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\ntitle: "on"',
  );
});

test('copying the theme and card keeps their YAML separate', async ({
  page,
}) => {
  await open(
    page,
    '#card=compact&theme=dark&accent=teal&model=lr4&hopper=enabled&show_controls=true',
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset['copied'] = text;
        },
      },
    });
  });
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await page.getByRole('button', { name: 'Copy theme' }).click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-copied',
    (await page.locator('#theme-yaml').textContent())!,
  );
  await page.getByRole('button', { name: 'Copy YAML' }).click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-copied',
    'type: custom:litter-robot-card\ndevice_id: YOUR_DEVICE_ID\nlayout: compact\nshow_controls: true',
  );
});

test('LR4 and LR5 give a refill warning with their own hopper readings', async ({
  page,
}) => {
  await open(
    page,
    '#tab=device&model=lr4&hopper=empty&details=expanded&stats=hopper_status,hopper_connected',
  );
  const hopper = page.locator('[name=hopper]');
  const stats = page.locator('litter-robot-stat .stat-value');
  await expect(stats).toHaveText(['Empty', 'Connected']);
  await expect(hopper.locator('option')).toHaveText([
    'Not fitted',
    'Enabled',
    'Empty',
    'Motor fault',
    'Disabled',
  ]);
  await page.getByLabel('Preview model').selectOption('lr5');
  await expect(hopper).toHaveValue('litter_low');
  await expect(stats).toHaveText(['Litter low', 'Connected']);
  await expect(page.locator('[data-chip=hopper]')).toContainText(
    'Refill LitterHopper',
  );
  await hopper.selectOption('disabled');
  await expect(stats).toHaveText(['Disabled', 'Disconnected']);
  await expect(page.locator('[data-chip=hopper]')).toHaveCount(0);
});

test('the pet card takes the place of the robot', async ({ page }) => {
  await open(page);
  await page.locator('.stage-bar').getByText('Pets', { exact: true }).click();
  await expect(page.locator('litter-robot-pet-card')).toContainText('Ada');
});

test('keeps the three previews independent and quotes titles ending in a colon', async ({
  page,
}) => {
  await open(page, '#tab=layout');
  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Laundry:');
  await choose(page, 'Card', 'Compact');
  await expect(title).toHaveValue('');
  await page.getByLabel('Levels as tanks').uncheck();
  await choose(page, 'Card', 'Pets');
  await title.fill('Cats');
  await choose(page, 'Card', 'Compact');
  await expect(page.getByLabel('Levels as tanks')).not.toBeChecked();
  await choose(page, 'Card', 'Full');
  await expect(title).toHaveValue('Laundry:');
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('title: "Laundry:"');
});

test('short settings leave the dashboard still and the first action fully visible', async ({
  page,
}) => {
  await open(
    page,
    '#card=compact&width=720&gauges=bars&levels=side_by_side&show_controls=true',
  );
  const card = page.locator('litter-robot-card');
  await expect(card).toHaveCSS('width', '720px');
  const before = (await card.boundingBox())!;
  await page.getByRole('button', { name: /Device controls for/ }).click();
  const action = page.getByRole('button', { name: 'Start cycle' });
  await expect(action).toBeVisible();
  const first = (await action.boundingBox())!;
  expect(first.height).toBeGreaterThanOrEqual(44);
  expect(first.y).toBeGreaterThanOrEqual(before.y);
  expect(first.y + first.height).toBeLessThanOrEqual(before.y + before.height);
  expect(await card.boundingBox()).toEqual(before);
  await page.getByRole('button', { name: 'Close device controls' }).click();
  await expect(action).toHaveCount(0);
  expect(await card.boundingBox()).toEqual(before);
});

test('the pet list returns when the last trend is turned off', async ({
  page,
}) => {
  await open(page, '#card=pets&theme=dark');
  const list = page.getByLabel('Show pets');
  const rows = page.locator('litter-robot-pet-states');
  await page.getByLabel('Weight trend').check();
  await expect(page).toHaveURL(/weight=trend/);
  expect(await yaml(page)).toBe(
    'type: custom:litter-robot-pet-card\nweight:\n  presentation: trend',
  );
  await list.uncheck();
  await expect(rows).toHaveCount(0);
  await page.getByLabel('Weight trend').uncheck();
  await expect(page).not.toHaveURL(/weight=/);
  await expect(rows).toBeVisible();
  await expect(list).toBeChecked();
  await expect(list).toBeDisabled();
  await expect(page.locator('#pet-list-hint')).toBeVisible();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toHaveText(
    'type: custom:litter-robot-pet-card',
  );
  await page.keyboard.press('Escape');
  await page.getByLabel('Visits trend').check();
  await list.uncheck();
  await expect(rows).toHaveCount(0);
  await expect(page.locator('litter-robot-pet-trend')).toBeVisible();
});

test('changing the hopper picture preserves the card layout and reported status', async ({
  page,
}) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const body = card.locator('.robot-image-stack img').first();
  const mode = hopperArtwork(page);
  const hardware = page.getByRole('combobox', {
    name: 'LitterHopper',
    exact: true,
  });
  const model = page.getByRole('combobox', {
    name: 'Preview model',
    exact: true,
  });
  // the robot and its hopper are the pretend house's; the artwork and
  // colour are the card's, under the other tab
  const changeDevice = async (select: typeof model, value: string) => {
    await tab(page, 'Device');
    await select.selectOption(value);
    await tab(page, 'Picture');
  };
  await expect(body).toHaveAttribute('src', bundledAvif('lr5-white-no-hopper'));
  // an empty hopper adds its own status line, so the photo is measured after it
  await changeDevice(hardware, 'litter_low');
  await expect(body).toHaveAttribute('src', bundledAvif('lr5-white'));
  const bounds = await body.boundingBox();
  await mode.selectOption('none');
  await expect(body).toHaveAttribute('src', bundledAvif('lr5-white-no-hopper'));
  expect(await body.boundingBox()).toEqual(bounds);
  await expect(card).toContainText('Refill LitterHopper');
  await changeDevice(model, 'lr4');
  await expect(body).toHaveAttribute('src', bundledAvif('lr4-white'));
  const bare = await body.boundingBox();
  await mode.selectOption('installed');
  await expect(body).toHaveAttribute(
    'src',
    bundledAvif('lr4-white-with-hopper'),
  );
  expect(await body.boundingBox()).toEqual(bare);
  await changeDevice(model, 'lr5-pro');
  await chooseRobotColor(page, 'Black');
  await mode.selectOption('none');
  await expect(body).toHaveAttribute(
    'src',
    bundledAvif('lr5-pro-black-no-hopper'),
  );
  await changeDevice(model, 'lre');
  await expect(mode).toBeHidden();
});

test('the preview explains the available buttons even when the picture shows another model', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(
    page,
    '#model=lr4&tab=picture&artwork=lr5&color=black&gauges=tanks',
  );
  const model = page.getByLabel('Preview model');
  const artwork = page.getByLabel('Robot artwork', { exact: true });
  const override = page.locator('#picture-override');
  const drawer = page.getByRole('button', { name: 'Mark drawer empty' });
  await expect(model).toHaveAccessibleDescription(
    /LR4 checks the drawer automatically.*no “Mark drawer empty” button/,
  );
  await expect(page.locator('#model-hint')).toBeInViewport({ ratio: 1 });
  await expect(override).toHaveText(
    'The card shows a Litter-Robot 5 with controls for a Litter-Robot 4.',
  );
  await expect(artwork).toHaveAccessibleDescription(
    /Artwork changes only the picture/,
  );
  await expect(drawer).toHaveCount(0);
  await tab(page, 'Device');
  await expect(override).toBeVisible();
  await model.selectOption('lr5');
  await expect(model).toHaveAccessibleDescription(
    /“Start cycle” and “Mark drawer empty”/,
  );
  await expect(drawer).toBeVisible();
  await expect(override).toBeHidden();
  await model.selectOption('lr3');
  await expect(drawer).toBeVisible();
  await expect(override).toContainText('controls for a Litter-Robot 3');
  await tab(page, 'Picture');
  await choose(page, 'Picture', 'None');
  await expect(override).toBeHidden();
  await expect(page.locator('#artwork-hint')).toBeHidden();
  await choose(page, 'Picture', 'Large');
  await artwork.selectOption('auto');
  await expect(override).toBeHidden();
  await expect(drawer).toBeVisible();
});

test('the model explanation distinguishes hidden buttons from actions available in the menu', async ({
  page,
}) => {
  await open(page, '#card=compact&tab=layout&model=lr4');
  const model = page.getByLabel('Preview model');
  await expect(model).toHaveAccessibleDescription(/Action buttons are hidden/);
  await page.getByLabel('Settings button').check();
  await expect(model).toHaveAccessibleDescription('Open ⋯ for “Start cycle”.');
  await model.selectOption('lr3');
  await expect(model).toHaveAccessibleDescription(
    'Open ⋯ for “Start cycle” and “Mark drawer empty”.',
  );
  await choose(page, 'Card', 'Pets');
  await expect(page.locator('#model-hint')).toBeHidden();
});

test('another robot can be chosen for the picture alone', async ({ page }) => {
  await open(page);
  const card = page.locator('litter-robot-card');
  const body = card.locator('.robot-image-stack img').first();
  await tab(page, 'Picture');
  const shown = page.getByRole('combobox', {
    name: 'Robot artwork',
    exact: true,
  });
  await shown.selectOption('lr4');
  await expect(body).toHaveAttribute('src', bundledAvif('lr4-white'));
  // the picture's own options follow the robot it shows
  const hopper = hopperArtwork(page);
  await expect(hopper).toBeVisible();
  await shown.selectOption('lr3');
  await expect(hopper).toBeHidden();
  await shown.selectOption('lre');
  await expect(hopper).toBeHidden();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('artwork: lre');
});

test('loads the correct photo for each model, finish and LitterHopper option', async ({
  page,
}) => {
  await open(page);
  await tab(page, 'Picture');
  const shown = page.getByRole('combobox', {
    name: 'Robot artwork',
    exact: true,
  });
  const body = page.locator('litter-robot-card .robot-image-stack img').first();
  const hopper = hopperArtwork(page);
  const checkPhoto = async (name: string) => {
    await expect(body).toHaveAttribute('src', bundledAvif(name));
    await body.evaluate((image: HTMLImageElement) => image.decode());
  };
  for (const model of MODEL_KEYS) {
    await shown.selectOption(model);
    const lr5 = model === 'lr5' || model === 'lr5-pro';
    const finishes =
      model === 'lr3'
        ? { white: 'Beige', black: 'Grey' }
        : { white: 'White', black: 'Black' };
    for (const color of ROBOT_COLORS) {
      await chooseRobotColor(page, finishes[color]);
      const name = `${model}-${color}`;
      await checkPhoto(lr5 ? `${name}-no-hopper` : name);
      if (model === 'lr4' || lr5) {
        await hopper.selectOption('installed');
        await checkPhoto(lr5 ? name : `${name}-with-hopper`);
        await hopper.selectOption('auto');
      }
    }
  }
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
  await choose(page, 'Picture side', 'Right');
  const [right, after] = [await photo.boundingBox(), await name.boundingBox()];
  expect(right!.x).toBeGreaterThan(after!.x + after!.width);
  await choose(page, 'Picture', 'Small');
  const small = await photo.boundingBox();
  expect(left!.width).toBeGreaterThan(small!.width * 1.5);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('picture: small');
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

test('the address keeps what was changed, named as the YAML names it', async ({
  page,
}) => {
  await open(page);
  await tab(page, 'Layout');
  await page.getByLabel('Levels as tanks').check();
  await choose(page, 'Main button', 'Filled');
  await expect(page).toHaveURL(/button_style=filled/);
  const view = new URLSearchParams(new URL(page.url()).hash.slice(1));
  expect(view.get('gauges')).toBe('tanks');
  // what was left as it was stays out
  expect(view.has('picture')).toBe(false);
  expect(view.has('color')).toBe(false);
  await page.reload();
  await expect(page.getByLabel('Levels as tanks')).toBeChecked();
  await expect
    .poll(() =>
      page
        .locator('litter-robot-card litter-robot-levels')
        .evaluate(
          (levels) => (levels as HTMLElement & { tanks: boolean }).tanks,
        ),
    )
    .toBe(true);
});

test('compact starts with tanks and remembers a choice of bars in the link and YAML', async ({
  page,
}) => {
  await open(page, '#tab=layout');
  const tanks = page.getByLabel('Levels as tanks');
  const sideBySide = page.getByLabel('Levels side by side');
  const meters = page.locator('litter-robot-card .meter.tanks');
  await expect(tanks).not.toBeChecked();
  await choose(page, 'Card', 'Compact');
  await expect(tanks).toBeChecked();
  await expect(meters).toHaveCount(2);
  await expect(sideBySide).toBeHidden();
  await tanks.uncheck();
  await sideBySide.check();
  await expect(page).toHaveURL(/gauges=bars/);
  await page.reload();
  await expect(tanks).not.toBeChecked();
  await expect(sideBySide).toBeChecked();
  await expect(meters).toHaveCount(0);
  await expect(page.locator('litter-robot-levels')).toHaveAttribute(
    'layout',
    'inline',
  );
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('gauges: bars');
  await expect(page.locator('#yaml')).toContainText('levels: side_by_side');
});

test('the compact card offers no large picture and no details', async ({
  page,
}) => {
  await open(page, '#tab=details');
  await page
    .locator('.stage-bar')
    .getByText('Compact', { exact: true })
    .click();
  // the details tab gives way to the layout tab
  await expect(
    page.locator('#tabs').getByText('Details', { exact: true }),
  ).toBeHidden();
  await expect(page.getByLabel('Levels as tanks')).toBeVisible();
  await tab(page, 'Picture');
  await expect(page.locator('input[name=picture][value=large]')).toBeDisabled();
});

test('a title names the card, quoted in the YAML where it has to be', async ({
  page,
}) => {
  await open(page);
  await tab(page, 'Layout');
  await page.getByRole('textbox', { name: 'Title' }).fill('Box: upstairs');
  await expect(page.locator('litter-robot-card .card-title')).toHaveText(
    'Box: upstairs',
  );
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('title: "Box: upstairs"');
});

test('turning off pets leaves robot activity until the last section is hidden', async ({
  page,
}) => {
  await open(page, '#details=expanded&tab=details');
  await page.getByLabel('Weight trend').uncheck();
  await page.getByLabel('Show pets').uncheck();
  await expect(page.locator('litter-robot-visit-log')).toBeVisible();
  await expect(page.locator('litter-robot-pet-states')).toHaveCount(0);
  await page.getByLabel('Show today’s activity').uncheck();
  await expect(page.locator('.details-toggle')).toHaveCount(0);
  await expect(page.getByLabel('Open details')).toBeHidden();
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText('show_activity: false');
  await expect(page.locator('#yaml')).not.toContainText('stats:');
  await expect(page.locator('#yaml')).not.toContainText('details:');
});

test('the stats at the foot of the details are the ones ticked', async ({
  page,
}) => {
  await open(page, '#details=expanded&tab=details');
  const stats = page.locator('litter-robot-card litter-robot-stat');
  await expect(stats).toHaveCount(0);
  const chip = (name: string) =>
    page.locator('#stats').getByText(name, { exact: true }).click();
  await chip('Last measured weight');
  await chip('Next filter replacement');
  await chip('Litter level');
  await expect(stats).toHaveCount(3);
  await expect(stats.last()).toContainText('72%');
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#yaml')).toContainText(
    'stats:\n  - pet_weight\n  - next_filter_replacement\n  - litter_level',
  );
});

test('an accent from the theme colours the card, and comes with its theme', async ({
  page,
}) => {
  await open(page, '#theme=light');
  const label = () =>
    page
      .getByRole('button', { name: 'Start cycle' })
      .evaluate((button) => getComputedStyle(button).color);
  const blue = await label();
  await tab(page, 'Layout');
  await page.getByTitle('Orange').click();
  await expect.poll(label).not.toBe(blue);
  expect(await label()).toBe('rgb(201, 52, 0)');
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#theme-yaml')).toBeVisible();
  await expect(page.locator('#theme-yaml')).toContainText(
    "litter-robot-accent-color: '#c93400'",
  );
  await expect(page.locator('#yaml')).not.toContainText('accent');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  // the card's own accent needs no theme
  await page.getByTitle('Default').click();
  await expect.poll(label).toBe(blue);
  await page.getByRole('button', { name: 'Get YAML' }).click();
  await expect(page.locator('#theme-yaml')).toBeHidden();
});
