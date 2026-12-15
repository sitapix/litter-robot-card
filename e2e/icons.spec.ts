import { expect, test } from '@playwright/test';
import { ROBOT } from '../demo/house';
import { mount } from './card';
import { checkIcons } from './icon-alignment';

const robot = { device_id: ROBOT };

test('the drawer and play symbols leave the same visible gap before their labels', async ({
  page,
}) => {
  await mount(page, robot, { model: 'lr5' });
  for (const width of [390, 480]) {
    await page.locator('#column').evaluate((column, width) => {
      column.style.width = `${width}px`;
    }, width);
    const gap = (symbol: string) =>
      page
        .locator(`.action [data-symbol="${symbol}"] path`)
        .evaluate((path) => {
          const label = path
            .closest('.action-content')!
            .querySelector('.action-label')!;
          return (
            label.getBoundingClientRect().left -
            path.getBoundingClientRect().right
          );
        });
    expect(Math.abs((await gap('drawer')) - (await gap('play')))).toBeLessThan(
      1,
    );
  }
});

for (const layout of ['full', 'compact']) {
  for (const gauges of ['tanks', 'bars']) {
    test(`${layout} card centres status and ${gauges} signs on their text`, async ({
      page,
    }) => {
      const offline = gauges === 'bars';
      await mount(
        page,
        {
          ...robot,
          layout,
          gauges,
          show_actions: true,
          picture: layout === 'compact' ? 'small' : 'large',
        },
        {
          model: 'lr5',
          hopper: true,
          states: {
            online: offline ? 'off' : 'on',
            status_code: offline ? 'rdy' : 'ccp',
            hopper_status: 'litter_low',
            litter_level: '2',
            waste_drawer: '82',
          },
        },
      );
      await expect(
        page.locator(
          offline
            ? '[data-chip=offline] [data-symbol=offline]'
            : '[data-chip=status] [data-symbol=cycle]',
        ),
      ).toBeVisible();
      await expect(page.locator('[data-chip=hopper] .chip-sign')).toBeVisible();
      await expect(page.locator('.meter .cue')).toHaveCount(2);
      for (const width of [200, 390, 720]) {
        await page.locator('#column').evaluate((column, width) => {
          column.style.width = `${width}px`;
          document.documentElement.style.fontSize = width === 390 ? '125%' : '';
        }, width);
        await checkIcons(page);
      }
    });
  }
}

test('controls and pet history centre symbols on their rows when text wraps', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(
    page,
    { ...robot, details: 'expanded', visits: { presentation: 'trend' } },
    { language: 'de', dark: true, states: { status_code: 'dfs' } },
    280,
  );
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
  });
  await page.locator('.pet summary').first().waitFor();
  await checkIcons(page);
  await page.locator('.controls-menu-trigger').click();
  await page.locator('.controls-rows').waitFor();
  await page.locator('.controls-rows details').evaluateAll((items) => {
    for (const item of items) item.setAttribute('open', '');
  });
  await checkIcons(page);
});

for (const type of [
  'litter-robot-card-editor',
  'litter-robot-pet-card-editor',
]) {
  test(`${type} centres section icons and pickers`, async ({ page }) => {
    await mount(
      page,
      type === 'litter-robot-card-editor' ? robot : {},
      { language: 'de' },
      260,
      type,
    );
    await page.locator('details').evaluateAll((items) => {
      for (const item of items) item.setAttribute('open', '');
    });
    await checkIcons(page);
  });
}
