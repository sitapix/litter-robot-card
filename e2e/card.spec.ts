import { expect, test } from '@playwright/test';
import { entityOf, ROBOT, ROBOT_NAME } from '../demo/house';
import { calls, mount } from './card';

const robot = { device_id: ROBOT };

test('the robot picture ignores presses and dragging in both layouts', async ({
  page,
}) => {
  for (const config of [{}, { layout: 'compact', picture: 'small' }]) {
    await mount(page, { ...robot, ...config }, {}, 360);
    const picture = page.locator('.robot-photo img, .compact-image img');
    await expect(picture).toBeVisible();
    await expect(picture).toHaveCSS('pointer-events', 'none');
    await expect(picture).toHaveJSProperty('draggable', false);
  }
});

test('shows the robot and starts a cycle from its face', async ({ page }) => {
  await mount(page, robot);
  await expect(page.getByRole('heading', { name: ROBOT_NAME })).toBeVisible();
  await expect(page.locator('[data-chip=status]')).toContainText('Ready');
  await page.getByRole('button', { name: 'Start cycle' }).click();
  expect((await calls(page)).services).toEqual([
    ['vacuum', 'start', { entity_id: entityOf('litter_box') }],
  ]);
});

test('device controls can start a cycle when the face hides the buttons', async ({
  page,
}) => {
  await mount(page, { ...robot, show_actions: false });
  const start = page.getByRole('button', { name: 'Start cycle' });
  await expect(start).toHaveCount(0);
  await page.getByRole('button', { name: /controls/i }).click();
  await start.click();
  expect((await calls(page)).services).toEqual([
    ['vacuum', 'start', { entity_id: entityOf('litter_box') }],
  ]);
});

test('the activity sheet leaves the card in place and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 352, height: 680 });
  await mount(page, robot, { dark: true }, 320);
  const card = page.locator('ha-card');
  const before = await card.boundingBox();
  const open = page.locator('.details-toggle');
  await open.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const panel = page.locator('litter-robot-activity-panel');
  await expect(panel.locator('.panel-close')).toBeInViewport();
  await expect(panel.locator('litter-robot-pet-states')).toContainText('Ada');
  await expect(panel.locator('litter-robot-pet-trend')).toHaveCount(0);
  const pet = panel.locator('.with-week').first();
  await pet.locator('summary').first().click();
  const chart = pet.getByRole('slider');
  await expect(chart).toBeVisible();
  await chart.press('End');
  await expect(chart).toHaveAttribute('aria-valuenow', '7');
  await pet.getByText('Daily breakdown').click();
  await expect(pet.locator('tbody tr')).toHaveCount(7);
  await pet.getByText('Full week').click();
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(chart).toBeFocused();
  expect(await card.boundingBox()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('phone sheets fill the screen and keep Close in the same place', async ({
  page,
}) => {
  const portrait = { width: 390, height: 844 };
  const landscape = { width: 844, height: 390 };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize(portrait);
  await mount(page, { ...robot, controls_style: 'popup' }, {}, 358);
  const dialog = page.getByRole('dialog');
  const close = page.locator('.panel-close');
  const controls = page.locator('.controls-menu-trigger');
  await controls.click();
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport();
  expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...portrait });
  const position = await close.boundingBox();
  await close.click();
  await expect(controls).toBeFocused();

  await page.locator('.details-toggle').click();
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport();
  expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...portrait });
  expect(await close.boundingBox()).toEqual(position);
  await page.setViewportSize(landscape);
  await expect(close).toBeInViewport();
  expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...landscape });
  const rotated = await close.boundingBox();
  await page.locator('.with-week > details > summary').first().click();
  await page.getByText('Daily breakdown').first().click();
  const scrolled = await page.locator('.controls-rows').evaluate((rows) => {
    rows.scrollTop = rows.scrollHeight;
    return rows.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  expect(await close.boundingBox()).toEqual(rotated);
  await close.click();
  await expect(dialog).toHaveCount(0);
  expect((await calls(page)).services).toEqual([]);
});

test('graph headings respond to clicks and keyboard focus without a filled background', async ({
  page,
}) => {
  await mount(
    page,
    {
      ...robot,
      details: 'expanded',
      show_pets: false,
      weight: { presentation: 'statistics' },
    },
    { dark: true },
  );
  const weight = page.getByRole('button', { name: 'Pet weight', exact: true });
  const visits = page.getByRole('button', {
    name: 'Visit history',
    exact: true,
  });
  await weight.click();
  await expect(weight).toHaveAttribute('aria-expanded', 'false');
  await expect(weight).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.press('Tab');
  await expect(visits).toBeFocused();
  await expect(visits).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(visits).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(visits).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page.locator('litter-robot-pet-trend summary').first(),
  ).toBeVisible();
});
