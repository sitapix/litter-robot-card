import { expect, test } from '@playwright/test';
import { ROBOT } from '../demo/house';
import { mount } from './card';

test('the editor keeps keyboard focus as Home Assistant applies changes', async ({
  page,
}) => {
  const editor = 'litter-robot-card-editor';
  await mount(page, { device_id: ROBOT }, {}, 360, editor);
  // Lovelace sends a fresh config back to the editor after each change.
  await page.locator(editor).evaluate((el) => {
    el.addEventListener('config-changed', (event) => {
      const { config } = (event as CustomEvent).detail;
      el.setAttribute('data-layout', config.layout ?? 'full');
      (el as HTMLElement & { setConfig(data: object): void }).setConfig(
        structuredClone(config),
      );
    });
  });
  const title = page.getByRole('textbox', { name: 'Card title' });
  await title.fill('Washroom');
  await expect(title).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Full' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Compact' })).toBeChecked();
  await expect(page.locator(editor)).toHaveAttribute('data-layout', 'compact');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator(editor)).toHaveAttribute('data-layout', 'full');
  await expect(title).toHaveValue('Washroom');
});
