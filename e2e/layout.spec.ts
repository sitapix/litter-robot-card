import { expect, type Page, test } from '@playwright/test';
import { HALL, ROBOT } from '../demo/house';
import { mount } from './card';

// Sample a narrow column, a phone, both sides of the layout changes and a wide dashboard.
const checkWidths = async (page: Page, minimum: number) => {
  const column = page.locator('#column');
  const readings = column.locator(
    'ha-card, .card-title, .chip-label, .meter, .pet-name, .pet-stat, .period, summary, .reading',
  );
  await expect(column.locator('ha-card')).toBeVisible();
  for (const width of [minimum, 290, 335.5, 336, 390, 679.5, 680, 1280]) {
    await column.evaluate((el, px) => {
      el.style.width = `${px}px`;
    }, width);
    const clipped = await readings.evaluateAll((items) => {
      const text = document.createRange();
      return items
        .filter((el) => {
          if (!el.matches('.pet-stat'))
            return el.clientWidth && el.scrollWidth > el.clientWidth + 1;
          // The button's scroll width includes invisible padding for taps.
          text.selectNodeContents(el);
          return text.getBoundingClientRect().width > el.clientWidth + 1;
        })
        .map((el) => el.className || el.localName);
    });
    expect(clipped, `Column width ${width}px`).toEqual([]);
  }
};

test('the full card fits a drawer warning and expanded activity', async ({
  page,
}) => {
  await mount(
    page,
    { device_id: ROBOT, details: 'expanded' },
    {
      states: { status_code: 'dfs', waste_drawer: '100' },
    },
  );
  await expect(page.locator('.meter')).toHaveCount(2);
  await expect(page.locator('litter-robot-pet-states')).toBeVisible();
  await checkWidths(page, 200);
});

test('grouped robots fit on one card with their own gauges and optional buttons', async ({
  page,
}) => {
  await mount(
    page,
    {
      robots: [
        { device_id: ROBOT },
        { device_id: HALL, title: 'Downstairs laundry room' },
      ],
      show_actions: true,
      details: 'expanded',
      stats: ['waste_drawer'],
    },
    { count: 2, states: { status_code: 'dfs', waste_drawer: '100' } },
  );
  await expect(page.locator('litter-robot-row')).toHaveCount(2);
  await expect(page.locator('litter-robot-status-panel')).toHaveCount(2);
  await checkWidths(page, 200);
});

test('the compact card fits a thumbnail and both tanks', async ({ page }) => {
  await mount(
    page,
    { device_id: ROBOT, layout: 'compact', picture: 'small' },
    {
      states: { litter_level: '2', waste_drawer: '91' },
    },
  );
  await expect(page.locator('.meter.tanks')).toHaveCount(2);
  await expect(page.locator('img').first()).toBeVisible();
  await checkWidths(page, 200);
});

test('pet names and readings fit with larger text', async ({ page }) => {
  await mount(
    page,
    {},
    { petName: 'Clementine Rose' },
    320,
    'litter-robot-pet-card',
  );
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  await expect(page.getByText('Clementine Rose', { exact: true })).toHaveCount(
    3,
  );
  await expect(page.locator('litter-robot-pet-trend summary')).toHaveCount(4);
  await checkWidths(page, 240);
});

test('a selected date fits above stacked pet charts at large type', async ({
  page,
}) => {
  await mount(page, { device_id: ROBOT, details: 'expanded' }, {}, 240);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '150%';
  });
  const pet = page.locator('.with-week').first();
  await pet.locator('summary').first().click();
  const plot = pet.getByRole('slider');
  const line = plot.locator('.line');
  const bars = plot.locator('.bars');
  await plot.focus();
  const before = await line.boundingBox();
  expect((await bars.boundingBox())!.y).toBeGreaterThan(before!.y);
  await plot.press('End');
  const clear = pet.getByRole('button', { name: 'Clear date selection' });
  const date = await clear.boundingBox();
  const label = await plot.locator('.metric > span').first().boundingBox();
  expect(date!.y + date!.height).toBeLessThanOrEqual(label!.y);
  expect(await line.boundingBox()).toEqual(before);
  await clear.click();
  await expect(plot).toHaveAttribute('aria-valuenow', '0');
});
