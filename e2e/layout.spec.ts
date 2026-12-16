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
  await checkWidths(page, 156);
});

test('half-width rows keep each word of a robot name together at larger text sizes', async ({
  page,
}) => {
  const robots = [{ device_id: ROBOT }, { device_id: HALL }];
  for (const [size, options] of [
    ['100%', {}],
    ['125%', {}],
    ['150%', {}],
    ['150%', { picture: 'none' }],
    ['150%', { show_controls: false }],
  ] as const) {
    await mount(page, { robots, ...options }, { count: 2 }, 156);
    const names = page.locator('litter-robot-row .card-title');
    await expect(names).toHaveCount(2);
    await page.evaluate((value) => {
      document.documentElement.style.fontSize = value;
    }, size);
    const split = await names.evaluateAll((items) =>
      items.flatMap((item) => {
        const text = document
          .createTreeWalker(item, NodeFilter.SHOW_TEXT)
          .nextNode()!;
        const range = document.createRange();
        return [...text.textContent!.matchAll(/\S+/g)].flatMap(
          ({ 0: word, index }) => {
            range.setStart(text, index);
            range.setEnd(text, index + word.length);
            return range.getClientRects().length > 1 ? [word] : [];
          },
        );
      }),
    );
    expect(split, size).toEqual([]);
    const overflow = await page
      .locator('.levels')
      .evaluateAll((rows) =>
        rows.some((row) => row.scrollWidth > row.clientWidth + 1),
      );
    expect(overflow, size).toBe(false);
  }
});

test('quiet status text stays legible on both card surfaces', async ({
  page,
}) => {
  for (const dark of [false, true]) {
    await mount(page, { device_id: ROBOT }, { dark });
    const surface = await page
      .locator('ha-card')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const contrast = await page
      .locator('.chip.quiet')
      .first()
      .evaluate((chip, background) => {
        // Composite the translucent text on the card before comparing luminance.
        const ctx = document.createElement('canvas').getContext('2d')!;
        const luminance = (color: string) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const linear = (byte: number) => {
            const c = byte / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          };
          const rgb = ctx.getImageData(0, 0, 1, 1).data;
          return (
            0.2126 * linear(rgb[0]!) +
            0.7152 * linear(rgb[1]!) +
            0.0722 * linear(rgb[2]!)
          );
        };
        const base = luminance(background);
        const ink = luminance(getComputedStyle(chip).color);
        return (Math.max(base, ink) + 0.05) / (Math.min(base, ink) + 0.05);
      }, surface);
    expect(contrast, dark ? 'dark' : 'light').toBeGreaterThanOrEqual(4.5);
  }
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
