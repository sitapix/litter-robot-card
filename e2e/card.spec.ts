import { expect, test } from '@playwright/test';
import { entityOf, ROBOT, ROBOT_NAME } from '../demo/house';
import { calls, mount } from './card';

const robot = { device_id: ROBOT };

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
  expect(await card.boundingBox()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});
