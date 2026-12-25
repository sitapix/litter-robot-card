import { expect, test } from '@playwright/test';
import { entityOf, HALL, OFFICE, ROBOT, ROBOT_NAME } from '../demo/house';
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
  await expect(
    page.getByRole('button', { name: 'Mark drawer empty' }),
  ).toHaveCount(0);
  await start.click();
  expect((await calls(page)).services).toEqual([
    ['vacuum', 'start', { entity_id: entityOf('litter_box') }],
  ]);
});

test('an LR3 can mark a full drawer empty', async ({ page }) => {
  await mount(
    page,
    { ...robot, artwork: 'lr5' },
    {
      model: 'lr3',
      states: { status_code: 'dfs', waste_drawer: '100' },
    },
  );
  await page.getByRole('button', { name: 'Mark drawer empty' }).click();
  expect((await calls(page)).services).toEqual([
    ['button', 'press', { entity_id: entityOf('reset_waste_drawer') }],
  ]);
});

test('two robots share one inline activity panel and have separate controls', async ({
  page,
}) => {
  await mount(
    page,
    { robots: [robot, { device_id: HALL, color: 'black' }] },
    { count: 2 },
    320,
  );
  await expect(page.getByRole('heading', { name: ROBOT_NAME })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hall Robot' })).toBeVisible();
  await expect(page.locator('.details-toggle')).toHaveCount(1);
  await page.locator('.details-toggle').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('litter-robot-pet-states')).toHaveCount(1);
  await page.locator('.details-toggle').click();
  await expect(page.locator('litter-robot-pet-states')).toHaveCount(0);
  const hall = page.getByRole('button', {
    name: 'Device controls for Hall Robot',
  });
  await hall.click();
  await expect(
    page.getByRole('heading', { name: 'Device controls for Hall Robot' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start cycle' }).click();
  await page.keyboard.press('Escape');
  await hall.click();
  const requested = page.getByRole('button', { name: 'Requested' });
  await expect(requested).toBeDisabled();
  await requested.press('Enter');
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: `Device controls for ${ROBOT_NAME}` })
    .click();
  await expect(page.getByRole('button', { name: 'Start cycle' })).toBeEnabled();
  expect((await calls(page)).services).toEqual([
    ['vacuum', 'start', { entity_id: entityOf('litter_box', HALL) }],
  ]);
});

test('an LR4, LR5 and LR5 Pro use their own pictures, actions and cycle targets', async ({
  page,
}) => {
  const devices = [HALL, ROBOT, OFFICE];
  await mount(
    page,
    {
      robots: devices.map((device_id) => ({ device_id })),
      show_actions: true,
      details: 'expanded',
    },
    { count: 3 },
    360,
  );
  const rows = page.locator('litter-robot-row');
  await expect(rows).toHaveCount(3);
  await expect(page.locator('litter-robot-pet-states')).toHaveCount(1);
  await expect(page.locator('litter-robot-visit-log')).toHaveCount(1);
  for (const [index, model] of [
    'lr4-white',
    'lr5-white-no-hopper',
    'lr5-pro-white-no-hopper',
  ].entries()) {
    const row = rows.nth(index);
    await expect(row.locator('img')).toHaveAttribute(
      'src',
      new RegExp(`/${model}[.]`),
    );
    await expect(
      row.getByRole('button', { name: 'Mark drawer empty' }),
    ).toHaveCount(0);
    await row.getByRole('button', { name: 'Start cycle' }).click();
  }
  expect((await calls(page)).services).toEqual(
    devices.map((id) => [
      'vacuum',
      'start',
      { entity_id: entityOf('litter_box', id) },
    ]),
  );
});

test('activity expands the card in a narrow desktop column and follows the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await mount(page, robot, {}, 320);
  const toggle = page.locator('.details-toggle');
  const dialog = page.getByRole('dialog');
  const card = page.locator('ha-card');
  const before = await card.boundingBox();
  await expect(toggle).not.toHaveAttribute('aria-haspopup');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(dialog).toHaveCount(0);
  const pet = page.locator('#activity-details .with-week').first();
  await expect(pet).toBeVisible();
  await expect(pet.locator('.pet-weight')).toHaveText('9.4 lb');
  expect((await card.boundingBox())!.height).toBeGreaterThan(before!.height);
  await toggle.press('Space');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await card.boundingBox()).toEqual(before);

  await page.setViewportSize({ width: 540, height: 440 });
  await toggle.click();
  await pet.locator('summary').first().focus();
  await page.setViewportSize({ width: 539, height: 440 });
  await expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(toggle).toBeFocused();
  await expect(dialog).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await toggle.click();
  await expect(dialog).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Close Activity & details' }),
  ).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(dialog).toHaveCount(0);
  await expect(toggle).not.toHaveAttribute('aria-haspopup');
  await expect(toggle).toBeFocused();
});

test('an explicit sheet still opens over the dashboard on desktop', async ({
  page,
}) => {
  await mount(page, { ...robot, details: 'sheet' });
  const toggle = page.locator('.details-toggle');
  await toggle.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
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
  await pet.getByRole('button', { name: 'Clear date selection' }).click();
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(chart).toBeFocused();
  expect(await card.boundingBox()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('both rows scrub the same rolling 30 days and keep the calendar apart', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mount(page, robot, { dark: true }, 358);
  await page.locator('.details-toggle').click();
  const pet = page.locator('.with-week').first();
  await pet.locator('summary').first().click();
  const thirty = pet.getByRole('button', { name: '30 days', exact: true });
  await thirty.click();
  const rangePosition = await thirty.boundingBox();
  const chart = pet.getByRole('slider');
  await expect(chart).toHaveAttribute('aria-valuemax', '30');
  const line = await pet.locator('.line').boundingBox();
  const bars = await pet.locator('.bars').boundingBox();
  expect(line!.y + line!.height).toBeLessThanOrEqual(bars!.y);
  expect(line!.x).toBe(bars!.x);
  expect(line!.width).toBe(bars!.width);
  expect(line!.width).toBeGreaterThan(300);
  const next = await pet.locator('.next').boundingBox();
  const calendar = await pet.locator('.calendar').boundingBox();
  expect(calendar!.x - next!.x - next!.width).toBeGreaterThan(80);
  const start = line!.x + 2;
  const end = line!.x + line!.width - 2;
  const y = line!.y + 30;
  await page.mouse.move(start, y);
  await expect(chart).toHaveAttribute('aria-valuenow', '1');
  await expect(pet.locator('.date-info.preview')).toBeVisible();
  await expect(pet.locator('.clear')).toHaveCount(0);
  expect(await thirty.boundingBox()).toEqual(rangePosition);
  // A drag that drifts down the chart scrubs it and leaves the sheet in place.
  const dialog = page.getByRole('dialog');
  const top = (await dialog.boundingBox())!.y;
  await page.mouse.down();
  await page.mouse.move(start + 4, y + 40, { steps: 4 });
  expect((await dialog.boundingBox())!.y).toBe(top);
  await page.mouse.move(end, y, { steps: 6 });
  await page.mouse.up();
  await page.mouse.move(1, 1);
  await expect(chart).toHaveAttribute('aria-valuenow', '30');
  await expect(chart.locator('.point')).toBeVisible();
  await expect(chart.locator('rect[data-selected]')).toHaveCount(1);
  await expect(chart.locator('.marker')).toHaveCount(2);
  const clear = pet.getByRole('button', { name: 'Clear date selection' });
  await expect(clear).toBeVisible();
  const weightMarker = await chart.locator('.line .marker').boundingBox();
  const visitMarker = await chart.locator('.bars .marker').boundingBox();
  expect(weightMarker!.x).toBeCloseTo(visitMarker!.x, 1);
  expect(await pet.locator('.line').boundingBox()).toEqual(line);
  expect((await clear.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await thirty.boundingBox()).toEqual(rangePosition);
  await page.mouse.click(bars!.x + bars!.width - 2, bars!.y + 30);
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await chart.press('End');
  await chart.press('Escape');
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('dialog')).toBeVisible();
  const date = await pet.locator('input[type=date]').getAttribute('max');
  await pet.locator('input[type=date]').fill(date!);
  await expect(chart).toHaveAttribute('aria-valuenow', '30');
  await pet.getByRole('button', { name: '7 days', exact: true }).click();
  await expect(chart).toHaveAttribute('aria-valuenow', '7');
  await expect(pet.locator('input[type=date]')).toHaveValue(date!);
  await thirty.click();
  await expect(chart).toHaveAttribute('aria-valuenow', '30');
  await page.locator('.with-week').nth(1).locator('summary').first().click();
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(chart).not.toBeFocused();
  await chart.press('End');
  await pet.locator('.previous').click();
  await expect(pet.getByText('No readings')).toBeVisible();
  await pet.locator('.next').click();
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(pet.locator('.next')).toBeDisabled();
});

test.describe('touch interaction in the activity sheet', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 620 } });

  test('shows keyboard focus on the activity button even on a touch screen', async ({
    page,
  }) => {
    await mount(page, robot, {}, 320);
    await page.keyboard.press('Shift+Tab');
    const activity = page.locator('.details-toggle:focus-visible');
    await expect(activity).toBeFocused();
    await expect(activity).toHaveCSS('outline-style', 'solid');
    await expect(activity).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  });

  test('a diagonal scrub shows the day above both rows without moving the sheet', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mount(page, robot, { dark: true }, 358);
    await page.locator('.details-toggle').tap();
    const pet = page.locator('.with-week').first();
    await pet.locator('summary').first().tap();
    const chart = pet.getByRole('slider');
    const table = pet.getByText('Daily breakdown');
    await table.tap();
    const rows = page.locator('litter-robot-activity-panel .controls-rows');
    const dialog = page.getByRole('dialog');
    const touch = await page.context().newCDPSession(page);
    const swipe = async (
      start: { x: number; y: number },
      dy: number,
      dx: number,
    ) => {
      const { x, y } = start;
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
      });
      // Drift vertically first, then move across and outside the drawing.
      for (const [across, down] of [
        [2, dy / 2],
        [dx / 2, dy],
        [dx, dy],
      ] as const) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + across, y: y + down }],
        });
      }
      if (dx) {
        // Check the readout with the finger still down.
        await expect(chart).toHaveAttribute('aria-valuenow', '7');
        const preview = pet.locator('.date-info.preview');
        const date = await preview.boundingBox();
        const line = await chart.locator('.line').boundingBox();
        expect(date!.y + date!.height).toBeLessThan(line!.y);
        await expect(preview.locator('.weekday')).not.toBeEmpty();
        await expect(preview.locator('bdi')).toHaveText(
          (await pet.locator('tbody th').last().textContent()) ?? '',
        );
      }
      const offset = (await dialog.boundingBox())?.y;
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
      return offset;
    };

    for (const [plot, dy] of [
      ['.line', 72],
      ['.bars', -72],
    ] as const) {
      await rows.evaluate((el) => {
        el.scrollTop = 0;
      });
      const box = (await chart.locator(plot).boundingBox())!;
      const top = (await dialog.boundingBox())!.y;
      const offset = await swipe(
        { x: box.x + 5, y: box.y + 30 },
        dy,
        box.width - 10,
      );
      expect(offset).toBe(top);
      expect(await rows.evaluate((el) => el.scrollTop)).toBe(0);
      await expect(chart).toHaveAttribute('aria-valuenow', '7');
      await pet.locator('.clear').tap();
    }
    const summary = (await table.boundingBox())!;
    await swipe({ x: summary.x + 20, y: summary.y + 20 }, -72, 0);
    await expect
      .poll(() => rows.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
  });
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
