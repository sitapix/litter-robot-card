import { expect, type Page, test } from '@playwright/test';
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
  await expect(card.locator('[data-chip=status]')).toContainText('Ready');
  await expect(card.locator('litter-robot-gauge')).toHaveCount(2);
  await expect(card.locator('img')).toBeVisible();
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 560);
});

test('a full drawer keeps its fill when the status takes over the warning', async ({
  page,
}) => {
  const readDrawer = async (status: string) => {
    await mount(
      page,
      { ...robot, gauges: 'bars' },
      {
        states: { status_code: status, waste_drawer: '95' },
      },
    );
    const drawer = page.locator('litter-robot-gauge[kind="waste"]');
    await expect(drawer.locator('.cue')).toHaveCount(status === 'dfs' ? 0 : 1);
    return drawer.locator('.meter').evaluate((meter) => ({
      fill: getComputedStyle(meter.querySelector('.bar')!, '::after')
        .backgroundColor,
      number: getComputedStyle(meter.querySelector('.pct')!).color,
      text: getComputedStyle(meter).color,
    }));
  };
  const warned = await readDrawer('rdy');
  const announced = await readDrawer('dfs');
  expect(warned.number).toBe(warned.fill);
  expect(announced.fill).toBe(warned.fill);
  expect(announced.number).toBe(announced.text);
  expect(announced.number).not.toBe(warned.number);
});

test('compact reserves no row or column for gauges that have yet to report', async ({
  page,
}) => {
  for (const picture of ['none', 'small']) {
    await mount(
      page,
      {
        ...robot,
        layout: 'compact',
        picture,
        show_controls: false,
        show_actions: false,
      },
      { missingStates: ['litter_level', 'waste_drawer'] },
    );
    await expect(page.locator('litter-robot-levels')).toHaveCount(0);
    for (const width of [280, 720]) {
      await page.locator('#column').evaluate((el, w) => {
        el.style.width = `${w}px`;
      }, width);
      const freeSpace = await page.locator('.card-face').evaluate((face) => {
        const rect = face.getBoundingClientRect();
        const style = getComputedStyle(face);
        const heading = face.querySelector('.heading')!.getBoundingClientRect();
        const contentBottom = Math.max(
          ...Array.from(
            face.children,
            (el) => el.getBoundingClientRect().bottom,
          ),
        );
        return [
          rect.right - heading.right - parseFloat(style.paddingInlineEnd),
          rect.bottom - contentBottom - parseFloat(style.paddingBlockEnd),
        ];
      });
      for (const gap of freeSpace) expect(gap).toBeCloseTo(0, 0);
    }
  }
});

test('the default photo leaves room for the name and readings on a phone', async ({
  page,
}) => {
  await mount(page, robot);
  const title = page.getByRole('heading', { name: 'Laundry Robot' });
  const meters = page.locator('litter-robot-gauge .meter');
  await expect(meters).toHaveCount(2);
  for (const width of [336, 352, 370, 390]) {
    await page.locator('#column').evaluate((column, width) => {
      column.style.width = `${width}px`;
    }, width);
    const lines = await title.evaluate(
      (el) =>
        el.getBoundingClientRect().height /
        parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(Math.round(lines), `${width}px`).toBe(1);
    for (const meter of await meters.all()) {
      const label = (await meter.locator('.label').boundingBox())!;
      const reading = (await meter.locator('.figure').boundingBox())!;
      expect(reading.y, `${width}px`).toBeLessThan(label.y + label.height);
    }
  }
});

test('Compact fits the drawer warning above its countdown at 290px', async ({
  page,
}) => {
  await mount(
    page,
    { ...robot, layout: 'compact', picture: 'small', gauges: 'bars' },
    { model: 'lr3', states: { status_code: 'df1', waste_drawer: '85' } },
    290,
  );
  const chip = page.locator('[data-chip=status]');
  await expect(chip).toHaveAccessibleName('Drawer almost full 2 cycles left');
  const label = (await chip.locator('.chip-label').boundingBox())!;
  const count = (await chip.locator('.chip-detail').boundingBox())!;
  const line = await chip.evaluate((el) =>
    parseFloat(getComputedStyle(el).lineHeight),
  );
  expect(count.y - label.y).toBeCloseTo(line + 2, 0);
  expect(await overflows(page)).toBe(false);
});

test('large text keeps both warnings and readings within their bars at 200px', async ({
  page,
}) => {
  await mount(
    page,
    { ...robot, layout: 'compact', picture: 'small', gauges: 'bars' },
    { states: { litter_level: '0', waste_drawer: '100' } },
    200,
  );
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  const meters = page.locator('.meter');
  await expect(meters).toHaveCount(2);
  for (const meter of await meters.all()) {
    const rail = (await meter.locator('.bar').boundingBox())!;
    const reading = (await meter.locator('.pct').boundingBox())!;
    expect(reading.x + reading.width).toBeLessThanOrEqual(
      rail.x + rail.width + 1,
    );
  }
});

test('LR3 shows one gauge, the drawer countdown and its own controls', async ({
  page,
}) => {
  await mount(page, robot, { model: 'lr3', states: { status_code: 'df2' } });
  await expect(page.locator('litter-robot-gauge')).toHaveCount(1);
  await expect(page.locator('[data-chip=status]')).toHaveAccessibleName(
    'Drawer almost full 1 cycle left',
  );
  await page.getByRole('button', { name: 'Mark drawer empty' }).click();
  await page.locator('.controls-menu-trigger').click();
  await expect(page.getByRole('button', { name: 'Reset robot' })).toHaveCount(
    0,
  );
  await expect(page.locator('select option')).toHaveText([
    '3 min',
    '7 min',
    '15 min',
  ]);
  await page.getByRole('switch', { name: 'Night light' }).click();
  const start = page.getByLabel('Sleep starts at');
  await expect(start).toHaveValue('22:00');
  await start.fill('21:30');
  await start.blur();
  await expect
    .poll(async () => (await calls(page)).services)
    .toEqual([
      ['button', 'press', { entity_id: 'button.laundry_reset_waste_drawer' }],
      ['switch', 'turn_off', { entity_id: 'switch.laundry_night_light_mode' }],
      [
        'time',
        'set_value',
        { entity_id: 'time.laundry_sleep_mode_start_time', time: '21:30:00' },
      ],
    ]);
});

test('LR4 uses the hopper status alone and has preset lights and a robot reset', async ({
  page,
}) => {
  await mount(page, robot, {
    model: 'lr4',
    hopper: true,
    states: { hopper_status: 'empty', status_code: 'dfs' },
  });
  await expect(page.locator('[data-chip=hopper]')).toContainText(
    'Refill LitterHopper',
  );
  await expect(page.locator('img')).toHaveAttribute(
    'src',
    /lr4-white-with-hopper/,
  );
  await expect(page.locator('litter-robot-gauge')).toHaveCount(2);
  await expect(
    page.getByRole('button', { name: 'Start cycle' }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Mark drawer empty' }),
  ).toHaveCount(0);
  await page.locator('.controls-menu-trigger').click();
  await expect(
    page.locator('input[type=time], litter-robot-night-light'),
  ).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Cycle delay' }).selectOption('30');
  await page.getByRole('combobox', { name: 'Globe light' }).selectOption('on');
  await page
    .getByRole('combobox', { name: 'Globe brightness' })
    .selectOption('high');
  await page
    .getByRole('combobox', { name: 'Panel brightness' })
    .selectOption('low');
  await page.getByRole('button', { name: 'Reset robot' }).click();
  expect((await calls(page)).services).toEqual([
    [
      'select',
      'select_option',
      { entity_id: 'select.laundry_cycle_delay', option: '30' },
    ],
    [
      'select',
      'select_option',
      { entity_id: 'select.laundry_globe_light', option: 'on' },
    ],
    [
      'select',
      'select_option',
      { entity_id: 'select.laundry_globe_brightness', option: 'high' },
    ],
    [
      'select',
      'select_option',
      { entity_id: 'select.laundry_brightness_level', option: 'low' },
    ],
    ['button', 'press', { entity_id: 'button.laundry_reset' }],
  ]);
});

// every width a sections dashboard can give the card, from half a section on
// a phone to a full one on a wide screen
for (const width of [240, 320, 480, 720]) {
  test(`fits a ${width}px column without spilling`, async ({ page }) => {
    await mount(page, { ...robot, details: 'expanded' }, {}, width);
    expect(await overflows(page)).toBe(false);
    await mount(page, { ...robot, layout: 'compact' }, {}, width);
    expect(await overflows(page)).toBe(false);
  });
}

test('the compact layout is shorter than the full card', async ({ page }) => {
  await mount(page, robot);
  const full = (await page.locator('litter-robot-card').boundingBox())!.height;
  await mount(page, { ...robot, layout: 'compact' });
  const compact = (await page.locator('litter-robot-card').boundingBox())!
    .height;
  await expect(page.locator('.meter.tanks')).toHaveCount(2);
  expect(compact).toBeLessThan((full * 2) / 3);
  await mount(page, {
    ...robot,
    layout: 'compact',
    gauges: 'bars',
    levels: 'side_by_side',
  });
  const short = (await page.locator('litter-robot-card').boundingBox())!.height;
  expect(short).toBeLessThan(full / 2);
});

test('compact fits the tanks beside the name when there is room for all of them', async ({
  page,
}) => {
  for (const [model, width, beside] of [
    ['lr3', 350, true],
    ['lr4', 350, false],
    ['lr5', 480, true],
  ] as const) {
    await mount(page, { ...robot, layout: 'compact' }, { model }, width);
    const header = (await page.locator('.heading').boundingBox())!;
    const levels = (await page.locator('litter-robot-levels').boundingBox())!;
    expect(levels.x >= header.x + header.width, model).toBe(beside);
  }
});

test('Compact keeps the photo and gauges in place for single-line statuses', async ({
  page,
}) => {
  const positions = new Set<string>();
  const readings: Record<string, string>[] = [
    { status_code: 'rdy' },
    { status_code: 'p' },
    { status_code: 'pd' },
    { sleeping: 'on' },
    { online: 'off', last_seen: 'unavailable' },
  ];
  for (const states of readings) {
    await mount(
      page,
      {
        ...robot,
        layout: 'compact',
        picture: 'small',
        hopper_status: 'always',
      },
      { hopper: true, states },
    );
    const card = page.locator('litter-robot-card');
    await expect(card.locator('.status-advice')).toHaveCount(0);
    const geometry = await card.evaluate((el) => {
      const column = document.querySelector<HTMLElement>('#column')!;
      const root = el.shadowRoot!;
      return [200, 300, 420, 679, 680, 720].map((width) => {
        column.style.width = `${width}px`;
        const rect = el.getBoundingClientRect();
        const photo = root.querySelector('img')!.getBoundingClientRect();
        const gauges = root
          .querySelector('litter-robot-levels')!
          .getBoundingClientRect();
        const heading = root.querySelector('.heading')!.getBoundingClientRect();
        return {
          height: Math.round(rect.height),
          photo: Math.round(photo.top - rect.top),
          gauges: Math.round(gauges.top - rect.top),
          beside: gauges.left >= heading.right,
        };
      });
    });
    expect(geometry.map((g) => g.beside)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
    positions.add(JSON.stringify(geometry));
  }
  expect(positions.size).toBe(1);
});

test('Compact makes room for Last seen only when it is visible', async ({
  page,
}) => {
  const config = { ...robot, layout: 'compact', picture: 'small' };
  const measure = async (online: string) => {
    await mount(page, config, {
      hopper: true,
      states: { online, hopper_status: 'litter_low' },
    });
    const hopper = await page.locator('[data-chip=hopper]').boundingBox();
    const levels = await page.locator('litter-robot-levels').boundingBox();
    return { hopper: hopper!.y, levels: levels!.y };
  };
  const ready = await measure('on');
  const offline = await measure('off');
  const caption = page.locator('[data-chip=offline] .chip-detail');
  await expect(caption).toContainText('Last seen');
  const seen = await caption.boundingBox();
  expect(offline.hopper - (seen!.y + seen!.height)).toBeCloseTo(2);
  expect(offline.hopper - ready.hopper).toBeGreaterThanOrEqual(seen!.height);
  expect(offline.levels - ready.levels).toBeCloseTo(
    offline.hopper - ready.hopper,
  );
});

test('compact keeps both gauges together at 300px with the same bottom inset for tanks and bars', async ({
  page,
}) => {
  const insets = [];
  for (const gauges of ['tanks', 'bars']) {
    await mount(
      page,
      { ...robot, layout: 'compact', gauges, levels: 'side_by_side' },
      {},
      300,
    );
    const rails = page.locator('litter-robot-gauge .bar');
    await expect(rails).toHaveCount(2);
    const [first, second] = await rails.evaluateAll((bars) =>
      bars.map((bar) => {
        const rect = bar.getBoundingClientRect();
        return {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
        };
      }),
    );
    expect(first!.right).toBeLessThan(second!.left);
    expect(Math.abs(first!.top - second!.top)).toBeLessThanOrEqual(2);
    const bottom = await page
      .locator('ha-card')
      .evaluate((el) => el.getBoundingClientRect().bottom);
    insets.push(bottom - first!.bottom);
  }
  expect(Math.abs(insets[0]! - insets[1]!)).toBeLessThanOrEqual(1);
});

test('compact keeps stacked bars one above the other even on a wide card', async ({
  page,
}) => {
  await mount(page, { ...robot, layout: 'compact', gauges: 'bars' }, {}, 720);
  const bars = page.locator('litter-robot-gauge .bar');
  await expect(bars).toHaveCount(2);
  const first = (await bars.first().boundingBox())!;
  const second = (await bars.last().boundingBox())!;
  expect(second.y).toBeGreaterThan(first.y + first.height);
});

for (const layout of ['compact', 'full']) {
  test(`opening and scrolling the ${layout} card’s controls keeps the next card in place`, async ({
    page,
  }) => {
    await mount(page, {
      ...robot,
      layout,
      picture: 'none',
      show_actions: false,
      show_controls: true,
      controls_style: 'card',
    });
    await page.locator('#column').evaluate((column) => {
      column.appendChild(document.createElement('div')).id = 'next-card';
    });
    const position = () =>
      page
        .locator('#next-card')
        .evaluate((el) => el.getBoundingClientRect().top);
    const before = await position();
    await page.locator('.controls-menu-trigger').click();
    const rows = page.locator('.controls-rows');
    await expect(rows).toBeVisible();
    expect(await position()).toBe(before);
    const scrolled = await rows.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    expect(scrolled).toBeGreaterThan(0);
    expect(await position()).toBe(before);
    await page.locator('.panel-close').click();
    await expect(rows).toHaveCount(0);
    expect(await position()).toBe(before);
  });
}

test('starts a cycle from the card', async ({ page }) => {
  await mount(page, robot);
  await page
    .getByRole('button', { name: /cycle|clean/i })
    .first()
    .click();
  expect((await calls(page)).services).toHaveLength(1);
});

test('starts a cycle from the device controls when the card hides its buttons', async ({
  page,
}) => {
  await mount(page, { ...robot, show_actions: false });
  const start = page.getByRole('button', { name: /cycle|clean/i });
  await expect(start).toHaveCount(0);
  await page.getByRole('button', { name: /controls/i }).click();
  await start.first().click();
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

for (const [name, config] of [
  ['large picture', robot],
  [
    'large picture on the right',
    { ...robot, picture_side: 'end', gauges: 'tanks' },
  ],
  ['medium picture', { ...robot, picture: 'medium' }],
  ['thumbnail', { ...robot, picture: 'small' }],
  ['no picture', { ...robot, picture: 'none' }],
  ['compact', { ...robot, layout: 'compact' }],
  [
    'compact with picture',
    { ...robot, layout: 'compact', picture: 'small', show_controls: true },
  ],
] as const) {
  test(`${name} keeps Last seen under Offline as the time changes`, async ({
    page,
  }) => {
    await mount(page, config, { states: { online: 'off' } });
    const chip = page.locator('[data-chip=offline]');
    await expect(chip).toHaveAccessibleName('Offline Last seen 5 minutes ago');
    const faults = await chip.evaluate((button) => {
      const column = document.querySelector<HTMLElement>('#column')!;
      const label = button.querySelector('.chip-label')!;
      const detail = button.querySelector('.chip-detail')!;
      const stamp = detail.querySelector('hui-timestamp-display')!;
      const faults: string[] = [];
      for (const width of [200, 240, 300, 335, 336, 420, 679, 680, 900]) {
        column.style.width = `${width}px`;
        const height = button.getBoundingClientRect().height;
        for (const time of [
          'now',
          '59 seconds ago',
          '1 minute ago',
          '59 minutes ago',
          '1 hour ago',
          '22 hours ago',
          'yesterday',
          'last week',
          '11 months ago',
          '2 years ago',
        ]) {
          stamp.textContent = time;
          const status = label.getBoundingClientRect();
          const seen = detail.getBoundingClientRect();
          if (
            seen.top < status.bottom ||
            seen.left !== status.left ||
            button.getBoundingClientRect().height !== height ||
            stamp.scrollWidth > stamp.clientWidth + 1
          ) {
            faults.push(`${width}px ${time}`);
          }
        }
      }
      return faults;
    });
    expect(faults).toEqual([]);
  });
}

for (const width of [320, 900]) {
  test(`activity leaves a ${width}px card in place and returns focus`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: width + 32, height: 680 });
    await mount(
      page,
      { ...robot, stats: ['pet_weight', 'next_filter_replacement'] },
      { dark: width === 320 },
      width,
    );
    const card = page.locator('ha-card');
    const before = await card.boundingBox();
    const open = page.locator('.details-toggle');
    await expect(open).toHaveAttribute('aria-haspopup', 'dialog');
    await open.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const panel = page.locator('litter-robot-activity-panel');
    await expect(panel).toBeVisible();
    expect(await panel.evaluate((el) => el.clientWidth)).toBe(
      await dialog.evaluate((el) => el.clientWidth),
    );
    await expect(panel.locator('.panel-close')).toBeInViewport();
    await expect(page.locator('litter-robot-visit-log')).toContainText(
      'Nothing yet today.',
    );
    await expect(page.locator('litter-robot-pet-states')).toContainText('Ada');
    await expect(page.locator('litter-robot-stat')).toHaveCount(2);
    expect((await card.boundingBox())?.height).toBe(before?.height);
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
    expect((await card.boundingBox())?.height).toBe(before?.height);
  });
}

test('opens the details in place when configured', async ({ page }) => {
  await mount(page, { ...robot, details: 'collapsed' });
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

// Every word the card draws is set in a style of the type scale. A component
// that sets no size inherits the browser's 16px, which no test of the styles
// as written can see.
test('sets every word of the open card in a step of the type scale', async ({
  page,
}) => {
  await mount(page, {
    ...robot,
    details: 'expanded',
    stats: ['pet_weight', 'next_filter_replacement', 'status_changed'],
  });
  await expect(page.locator('litter-robot-stats')).toBeVisible();
  const strays = await page.evaluate(() => {
    const STEPS = [12, 13, 15, 16, 17, 20, 22];
    const strays: string[] = [];
    const read = (root: ParentNode) => {
      for (const part of root.querySelectorAll<HTMLElement>('*')) {
        if (part.shadowRoot) read(part.shadowRoot);
        const words = [...part.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent!.trim())
          .join(' ')
          .trim();
        if (!words || !part.getClientRects().length) continue;
        const size = parseFloat(getComputedStyle(part).fontSize);
        if (!STEPS.some((step) => Math.abs(step - size) < 0.01)) {
          strays.push(`${size}px "${words.slice(0, 24)}"`);
        }
      }
    };
    read(document.querySelector('#column > *')!.shadowRoot!);
    return strays;
  });
  expect(strays).toEqual([]);
});

for (const picture of ['medium', 'large']) {
  test(`the ${picture} photo centres on the heading and bars with LitterHopper shown`, async ({
    page,
  }) => {
    await mount(
      page,
      { ...robot, picture, hopper_status: 'always', button_style: 'filled' },
      {
        hopper: true,
        states: { status_code: 'p', litter_level: '100', waste_drawer: '19' },
      },
      420,
    );
    await expect(page.locator('[data-chip=hopper]')).toBeVisible();
    const offset = await page.locator('img').evaluate((image) => {
      const root = image.getRootNode() as ShadowRoot;
      const top = root.querySelector('.heading')!.getBoundingClientRect().top;
      const bottom = root
        .querySelector('litter-robot-levels')!
        .getBoundingClientRect().bottom;
      const photo = image.getBoundingClientRect();
      return Math.abs(photo.top + photo.bottom - top - bottom) / 2;
    });
    expect(offset).toBeLessThan(5);
  });

  test(`the ${picture} photo stays centred when the tanks wrap`, async ({
    page,
  }) => {
    await mount(page, {
      ...robot,
      title: 'Milo',
      picture,
      gauges: 'tanks',
      show_actions: false,
    });
    const offsets = await page.locator('img').evaluate((image) => {
      const column = document.querySelector<HTMLElement>('#column')!;
      const root = image.getRootNode() as ShadowRoot;
      const heading = root.querySelector('.heading')!;
      const levels = root.querySelector('litter-robot-levels')!;
      return [340, 420, 720].map((width) => {
        column.style.width = `${width}px`;
        const photo = image.getBoundingClientRect();
        const above = photo.top - heading.getBoundingClientRect().top;
        const below = levels.getBoundingClientRect().bottom - photo.bottom;
        return Math.abs(above - below) / 2;
      });
    });
    expect(Math.max(...offsets)).toBeLessThan(8);
  });
}

test('offline advice keeps the menu in the corner clear of the trailing photo', async ({
  page,
}) => {
  await mount(
    page,
    { ...robot, picture_side: 'end', gauges: 'tanks' },
    { states: { online: 'off' } },
  );
  const faults = await page.locator('img').evaluate((image) => {
    const column = document.querySelector<HTMLElement>('#column')!;
    const root = image.getRootNode() as ShadowRoot;
    const hero = root.querySelector('.hero')!;
    const menu = root
      .querySelector('litter-robot-controls-entity')!
      .shadowRoot!.querySelector('button')!;
    return [340, 420, 679, 680, 720].filter((width) => {
      column.style.width = `${width}px`;
      const button = menu.getBoundingClientRect();
      const card = hero.getBoundingClientRect();
      const photo = image.getBoundingClientRect();
      return (
        button.top - card.top > 8 ||
        card.right - button.right > 8 ||
        (button.bottom > photo.top && button.left < photo.right)
      );
    });
  });
  expect(faults).toEqual([]);
});

// A status with advice under it makes the text beside the picture taller. The
// picture stays where it was: the robot does not slide down the card whenever
// it has something to say.
for (const [name, config] of [
  ['large', robot],
  ['large, right', { ...robot, picture_side: 'end' }],
  ['large beside tanks', { ...robot, gauges: 'tanks' }],
  [
    'large, right, beside tanks',
    { ...robot, gauges: 'tanks', picture_side: 'end' },
  ],
  ['medium', { ...robot, picture: 'medium' }],
  ['small', { ...robot, picture: 'small' }],
] as const) {
  for (const width of [300, 420, 720]) {
    test(`the ${name} picture stands still at ${width}px whatever the status`, async ({
      page,
    }) => {
      const places = new Set<string>();
      const readings: Record<string, string>[] = [
        { status_code: 'rdy' },
        { status_code: 'cst' },
        { online: 'off' },
        { status_code: 'pd' },
      ];
      for (const states of readings) {
        await mount(page, config, { states }, width);
        places.add(
          await page.evaluate(() => {
            const card = document.querySelector('#column > *')!;
            const photo = card
              .shadowRoot!.querySelector('img')!
              .getBoundingClientRect();
            const edge = card.getBoundingClientRect();
            return JSON.stringify(
              [
                photo.left - edge.left,
                photo.top - edge.top,
                photo.width,
                photo.height,
              ].map(Math.round),
            );
          }),
        );
      }
      expect([...places]).toHaveLength(1);
      // and with advice on show, the text beside a large or medium picture is
      // no taller than the picture's place: no hole is left under the picture
      const hole = await page.evaluate(() => {
        const root = document.querySelector('#column > *')!.shadowRoot!;
        const hero = root.querySelector('.hero')!;
        // a card this narrow keeps a thumbnail, with the levels under it
        if (!hero.matches('.side') || hero.clientWidth < 336) return 0;
        const bottom = (part: string) =>
          root.querySelector(part)!.getBoundingClientRect().bottom;
        return bottom('litter-robot-levels') - bottom('img');
      });
      expect(hole).toBeLessThanOrEqual(40);
    });
  }
}

for (const layout of ['full', 'compact']) {
  test(`${layout} keeps each percentage next to its tank as warnings change`, async ({
    page,
  }) => {
    const positions = new Set<string>();
    const readings: Record<string, string>[] = [
      {},
      { litter_level: '20' },
      { waste_drawer: '82' },
      { litter_level: '10', waste_drawer: '100' },
      { litter_level: 'unknown', waste_drawer: 'unknown' },
    ];
    for (const states of readings) {
      await mount(page, { ...robot, layout, gauges: 'tanks' }, { states });
      const tanks = page.locator('.meter.tanks');
      await expect(tanks).toHaveCount(2);
      const rows = await tanks.evaluateAll((meters) => {
        const column = document.querySelector<HTMLElement>('#column')!;
        const buttons = column.firstElementChild!.shadowRoot!.querySelector(
          'litter-robot-status-panel',
        );
        // Include widths where the tanks just fit together or beside the name.
        return [270, 350, 375, 405, 438].map((width) => {
          column.style.width = `${width}px`;
          const pair = meters.map((meter) => {
            const tank = meter.querySelector('.bar')!.getBoundingClientRect();
            const value = meter
              .querySelector('.figure')!
              .getBoundingClientRect();
            return {
              left: tank.left,
              center: tank.top + tank.height / 2,
              gap: value.left - tank.right,
              offset: (value.top + value.bottom - tank.top - tank.bottom) / 2,
            };
          });
          const gapBelow = buttons
            ? buttons.getBoundingClientRect().top -
              meters.at(-1)!.getBoundingClientRect().bottom
            : null;
          return { width, pair, gapBelow };
        });
      });
      for (const { width, pair, gapBelow } of rows) {
        // The tank's tap target includes the space for its warning.
        if (layout === 'full') expect(gapBelow).toBeCloseTo(8);
        for (const tank of pair) {
          expect(tank.gap).toBeCloseTo(8);
          expect(Math.abs(tank.offset)).toBeLessThan(1);
        }
        if (width >= 375) expect(pair[0]!.center).toBeCloseTo(pair[1]!.center);
      }
      positions.add(JSON.stringify(rows));
    }
    expect(positions.size).toBe(1);
  });
}

// A warning sign, a longer word or a missing reading changes what a gauge
// says, never where its label, number and rail sit or how tall the card is.
for (const [name, config] of [
  ['bars', robot],
  ['tanks', { ...robot, gauges: 'tanks' }],
  ['compact tanks', { ...robot, layout: 'compact' }],
  ['compact bars', { ...robot, layout: 'compact', gauges: 'bars' }],
  [
    'short compact',
    { ...robot, layout: 'compact', gauges: 'bars', levels: 'side_by_side' },
  ],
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
      ] as const) {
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
              'litter-robot-levels',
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
  ['full', { ...robot, hopper_status: 'always' }],
  ['compact', { ...robot, layout: 'compact', hopper_status: 'always' }],
] as const) {
  test(`Refill LitterHopper appears below Ready on the ${name} card`, async ({
    page,
  }) => {
    await mount(
      page,
      { ...robot, layout: name, picture: 'small' },
      { model: 'lr5', hopper: true, states: { hopper_status: 'litter_low' } },
      420,
    );
    const status = page.locator('[data-chip=status]');
    const hopper = page.locator('[data-chip=hopper]');
    await expect(status).toContainText('Ready');
    await expect(hopper).toContainText('Refill LitterHopper');
    const ready = await status.boundingBox();
    const refill = await hopper.boundingBox();
    expect(refill!.y - (ready!.y + ready!.height)).toBeCloseTo(2);
    // Neither button's extra tap area should cover the other label.
    await status.click({ trial: true });
    await hopper.click({ trial: true });
  });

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
      const status = await card.locator('[data-chip=status]').boundingBox();
      const hopper = await card.locator('[data-chip=hopper]').boundingBox();
      expect(hopper!.y - (status!.y + status!.height)).toBeCloseTo(2);
    });
  }
}
