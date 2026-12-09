import { expect, test, type Page } from '@playwright/test';
import { ROBOT } from '../demo/house';
import { calls, mount } from './card';

const robot = { device_id: ROBOT };

/** Whether anything inside the card is wider than the card. */
const overflows = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const card = document.querySelector('#column > *')!;
    const host = card.shadowRoot!.querySelector('ha-card')!;
    return host.scrollWidth > host.clientWidth + 1;
  });

test('draws the robot, its status and both levels', async ({ page }) => {
  await mount(page, robot);
  const card = page.locator('litter-robot-card');
  await expect(
    card.getByRole('heading', { name: 'Laundry Robot' }),
  ).toBeVisible();
  await expect(card.locator('litter-robot-litter-status')).toContainText(
    'Ready',
  );
  await expect(card.locator('litter-robot-gauge')).toHaveCount(2);
  await expect(card.locator('img')).toBeVisible();
});

// every width a sections dashboard can give the card, from half a section on
// a phone to a full one on a wide screen
for (const width of [240, 320, 480, 720]) {
  test(`fits a ${width}px column without spilling`, async ({ page }) => {
    await mount(page, { ...robot, features: ['expand_details'] }, {}, width);
    expect(await overflows(page)).toBe(false);
    await mount(page, { ...robot, mini: true }, {}, width);
    expect(await overflows(page)).toBe(false);
  });
}

test('the mini layout is shorter than the full card', async ({ page }) => {
  await mount(page, robot);
  const full = (await page.locator('litter-robot-card').boundingBox())!.height;
  await mount(page, { ...robot, mini: true });
  const mini = (await page.locator('litter-robot-card').boundingBox())!.height;
  // its two levels sit one above the other, so it is not quite half the height
  expect(mini).toBeLessThan((full * 2) / 3);
  await mount(page, { ...robot, mini: true, mini_levels: 'side_by_side' });
  const short = (await page.locator('litter-robot-card').boundingBox())!.height;
  expect(short).toBeLessThan(full / 2);
});

test('starts a cycle from the card', async ({ page }) => {
  await mount(page, robot);
  await page
    .getByRole('button', { name: /cycle|clean/i })
    .first()
    .click();
  expect((await calls(page)).services).toHaveLength(1);
});

test('an offline robot says so and takes no commands', async ({ page }) => {
  await mount(page, robot, { states: { online: 'off' } });
  const card = page.locator('litter-robot-card');
  await expect(card).toContainText('Offline');
  await expect(
    page.getByRole('button', { name: /cycle|clean/i }).first(),
  ).toBeDisabled();
});

test('opens the details in place', async ({ page }) => {
  await mount(page, robot);
  const toggle = page.getByRole('button', { name: /details/i });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('litter-robot-pet-states')).toContainText('Ada');
});

test('draws in a dark theme', async ({ page }) => {
  await mount(page, robot, { dark: true });
  await expect(page.locator('litter-robot-card')).toHaveAttribute(
    'data-dark',
    '',
  );
  expect(await overflows(page)).toBe(false);
});

test('the pet card lists the household', async ({ page }) => {
  await mount(page, {}, {}, 480, 'litter-robot-pet-card');
  const card = page.locator('litter-robot-pet-card');
  await expect(card).toContainText('Ada');
  await expect(card).toContainText('Bo');
});

// A warning sign, a longer word or a missing reading changes what a gauge
// says, never where its label, number and rail sit or how tall the card is.
for (const [name, config] of [
  ['bars', robot],
  ['tanks', { ...robot, features: ['tank_gauges'] }],
  ['mini', { ...robot, mini: true }],
  ['short mini', { ...robot, mini: true, mini_levels: 'side_by_side' }],
] as const) {
  for (const width of [240, 320, 720]) {
    test(`the ${name} gauges stand still at ${width}px whatever they read`, async ({
      page,
    }) => {
      const places = new Set<string>();
      for (const [litter, waste] of [
        ['72', '38'],
        ['28', '62'],
        ['2', '100'],
        ['unknown', 'unknown'],
      ]) {
        await mount(
          page,
          config,
          { states: { litter_level: litter, waste_drawer: waste } },
          width,
        );
        await expect(page.locator('litter-robot-gauge')).toHaveCount(2);
        places.add(
          await page.evaluate(() => {
            const card = document.querySelector('#column > *')!;
            const levels = card.shadowRoot!.querySelector(
              'litter-robot-robot-levels',
            )!;
            const top = levels.getBoundingClientRect().top;
            const gauges = [
              ...levels.shadowRoot!.querySelectorAll('litter-robot-gauge'),
            ].map((gauge) =>
              ['.label', '.bar'].map((part) =>
                Math.round(
                  gauge.shadowRoot!.querySelector(part)!.getBoundingClientRect()
                    .top - top,
                ),
              ),
            );
            return JSON.stringify([
              gauges,
              Math.round(card.getBoundingClientRect().height),
            ]);
          }),
        );
      }
      expect([...places]).toHaveLength(1);
    });
  }
}

for (const [name, config] of [
  ['full', { ...robot, features: ['hopper_status'] }],
  ['mini', { ...robot, mini: true, features: ['hopper_status'] }],
] as const) {
  for (const width of [240, 420, 720]) {
    test(`the hopper has its own line on the ${name} card at ${width}px`, async ({
      page,
    }) => {
      await mount(
        page,
        config,
        { hopper: true, states: { status_code: 'ccp' } },
        width,
      );
      const card = page.locator('litter-robot-card');
      const status = await card
        .locator('litter-robot-litter-status')
        .boundingBox();
      const hopper = await card.locator('litter-robot-hopper').boundingBox();
      expect(hopper!.y).toBeGreaterThanOrEqual(status!.y + status!.height);
    });
  }
}
