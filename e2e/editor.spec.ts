import { expect, type Page, test } from '@playwright/test';
import { petSensors, ROBOT, ROBOT_NAME } from '../demo/house';
import { mount } from './card';

const robot = 'litter-robot-card-editor';
const pet = 'litter-robot-pet-card-editor';

const open = async (page: Page, type = robot, config: object = {}) => {
  await mount(
    page,
    { ...(type === robot ? { device_id: ROBOT } : {}), ...config },
    { hopper: true },
    360,
    type,
  );
  // Lovelace sends a fresh config back to the editor after each change.
  await page.locator(type).evaluate((el) => {
    el.addEventListener('config-changed', (event) => {
      const { config } = (event as CustomEvent).detail;
      el.setAttribute('data-saved', JSON.stringify(config));
      (el as HTMLElement & { setConfig(data: object): void }).setConfig(
        structuredClone(config),
      );
    });
  });
};

const saved = async (page: Page, type = robot): Promise<unknown> => {
  const json = await page.locator(type).getAttribute('data-saved');
  if (json === null) throw new Error(`${type} hasn't saved a config`);
  return JSON.parse(json);
};

const section = (page: Page, name: string) =>
  page.locator(`details[data-section="${name}"]`);

test('chooses a layout with the keyboard and keeps the full card settings', async ({
  page,
}) => {
  const config = {
    weight: { presentation: 'trend' },
    grid_options: { columns: 6 },
  };
  await open(page, robot, config);
  const title = page.getByRole('textbox', { name: 'Card title' });
  await expect(title).toHaveAttribute('placeholder', ROBOT_NAME);
  await title.fill('Washroom');
  await expect(title).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Full' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Compact' })).toBeChecked();
  await expect(
    page.getByText('Switch to Full', { exact: false }),
  ).toBeVisible();
  await expect(section(page, 'weight')).toHaveCount(0);
  await expect(section(page, 'controls').locator('summary')).toContainText(
    'Off',
  );
  await expect(
    section(page, 'picture_settings').locator('summary'),
  ).toContainText('None');
  await expect(section(page, 'status').locator('summary')).toContainText(
    'globe',
  );
  await page.keyboard.press('ArrowLeft');
  await expect(section(page, 'weight').locator('summary')).toContainText(
    '7-day trend',
  );
  await title.fill('');
  expect(await saved(page)).toEqual({
    type: `custom:${robot}`,
    device_id: ROBOT,
    ...config,
  });
});

test('updates the summary and keeps focus when dependent fields change', async ({
  page,
}) => {
  await open(page);
  const controls = section(page, 'controls');
  const heading = controls.locator('summary');
  await heading.focus();
  await page.keyboard.press('Enter');
  const actions = controls.getByRole('switch', { name: 'Show action buttons' });
  await page.keyboard.press('Tab');
  await expect(actions).toBeFocused();
  await page.keyboard.press('Space');
  await expect(actions).toBeFocused();
  await expect(controls.locator('[data-field="button_style"]')).toHaveCount(0);
  await expect(heading).toContainText('Controls only');
  await controls
    .getByRole('combobox', { name: 'Open device controls' })
    .selectOption('sheet');
  const picture = section(page, 'picture_settings');
  await picture.locator('summary').click();
  const size = picture.locator('[data-field="picture"] select');
  await size.selectOption('none');
  await expect(picture.locator('[data-field="color"]')).toHaveCount(0);
  await expect(picture.locator('summary')).toContainText('None');
  expect(await saved(page)).toEqual({
    type: `custom:${robot}`,
    device_id: ROBOT,
    show_actions: false,
    controls_style: 'sheet',
    picture: 'none',
  });
});

test('edits one graph at a time, follows the selected pets and restores the list', async ({
  page,
}) => {
  await open(page, pet, { pets: [petSensors('Ada').device] });
  const graph = section(page, 'weight');
  await graph.locator('summary').click();
  const display = graph.getByRole('combobox', { name: 'Display' });
  await display.selectOption('statistics');
  await expect(graph.locator('summary')).toContainText('Statistics graph');
  await expect(graph.getByText('Leave empty to follow Ada.')).toBeVisible();
  await expect(graph.getByRole('combobox', { name: 'Group by' })).toHaveValue(
    'day',
  );
  await expect(graph.getByRole('combobox', { name: 'Chart type' })).toHaveValue(
    'line',
  );
  const list = page.getByRole('switch', { name: 'Show pets' });
  await list.click();
  expect(await saved(page, pet)).toMatchObject({ show_pets: false });
  await display.selectOption('off');
  await expect(list).toHaveCount(0);
  await expect(graph.locator('summary')).toContainText('Off');
  expect(await saved(page, pet)).toEqual({
    type: `custom:${pet}`,
    pets: [petSensors('Ada').device],
  });
});

test('fits narrow columns with larger text, dark mode and right-to-left layout', async ({
  page,
}) => {
  await mount(
    page,
    {
      device_id: ROBOT,
      weight: { presentation: 'statistics' },
      visits: { presentation: 'history' },
    },
    { language: 'de', dark: true, hopper: true },
    300,
    robot,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '20px';
  });
  await page.locator('details').evaluateAll((sections) => {
    for (const section of sections) section.setAttribute('open', '');
  });
  for (const width of [240, 320, 480]) {
    await page
      .locator('#column')
      .evaluate((column, width) => (column.style.width = `${width}px`), width);
    const problems = await page.locator('.editor[data-dark]').evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return Array.from(
        el.querySelectorAll<HTMLElement>(
          'summary, .name, .value, .caption, .setting, .segments label, p',
        ),
      ).flatMap((node) => {
        const rect = node.getBoundingClientRect();
        const target = node.matches('summary, .setting, .segments label');
        return rect.left < left - 1 ||
          rect.right > right + 1 ||
          node.scrollWidth > node.clientWidth + 1 ||
          (target && (rect.height < 44 || rect.width < 44))
          ? [node.textContent?.trim()]
          : [];
      });
    });
    expect(problems).toEqual([]);
  }
});
