import { expect, test } from '@playwright/test';
import { petSensors, ROBOT } from '../demo/house';
import { mount } from './card';
import { auditLayout } from './layout-audit';

const robot = { device_id: ROBOT };

/** Arrangements shared by bars and tanks. */
const ARRANGEMENTS: [string, object][] = [
  ['picture left', robot],
  ['picture right', { ...robot, picture_side: 'end' }],
  ['medium picture', { ...robot, picture: 'medium' }],
  ['thumbnail', { ...robot, picture: 'small' }],
  ['no picture', { ...robot, picture: 'none' }],
  ['compact', { ...robot, layout: 'compact' }],
  [
    'compact with picture and actions',
    {
      ...robot,
      layout: 'compact',
      picture: 'small',
      show_actions: true,
      show_controls: true,
    },
  ],
  ['no settings button', { ...robot, show_controls: false }],
  ['no action buttons', { ...robot, show_actions: false }],
  [
    'no action buttons beside a medium picture',
    { ...robot, picture: 'medium', show_actions: false },
  ],
  [
    'no action buttons, picture right',
    { ...robot, picture_side: 'end', show_actions: false },
  ],
  [
    'compact with the settings button',
    { ...robot, layout: 'compact', show_controls: true },
  ],
];

// The levels setting only changes the arrangement of compact bars.
const BAR_ARRANGEMENTS: typeof ARRANGEMENTS = [
  ...ARRANGEMENTS,
  [
    'compact side by side',
    { ...robot, layout: 'compact', levels: 'side_by_side' },
  ],
];

/** What the robot can be saying, from the shortest reading to the longest. */
const READINGS: [string, Record<string, string>][] = [
  ['usual', {}],
  ['full', { litter_level: '100', waste_drawer: '100', status_code: 'dfs' }],
  ['low', { litter_level: '2', waste_drawer: '82', status_code: 'ccp' }],
  ['unreported', { litter_level: 'unknown', waste_drawer: 'unknown' }],
];

// Grid columns often come out to a fraction of a pixel. Check both sides
// of the transitions as well as the phone and tablet widths between them.
const WIDTHS = [
  ...new Set([
    ...Array.from({ length: 36 }, (_, step) => 200 + step * 20),
    ...[336, 360, 640, 680].flatMap((at) => [at - 0.5, at, at + 0.5]),
    375,
    390,
    414,
    768,
    1024,
    1280,
  ]),
].sort((a, b) => a - b);

for (const gauges of ['bars', 'tanks']) {
  const arrangements = gauges === 'bars' ? BAR_ARRANGEMENTS : ARRANGEMENTS;
  for (const [arrangement, config] of arrangements) {
    for (const [reading, states] of READINGS) {
      test(`${arrangement}, ${gauges}, ${reading}: keeps the layout rules at every width`, async ({
        page,
      }) => {
        await mount(
          page,
          {
            ...config,
            title: 'Upstairs Laundry Robot',
            details: 'expanded',
            hopper_status: 'always',
            gauges,
          },
          { states, hopper: true },
        );
        const broken: Record<string, number[]> = {};
        for (const width of WIDTHS) {
          for (const fault of await auditLayout(page, width)) {
            const key = `${fault.rule}: ${fault.what}`;
            broken[key] ??= [];
            broken[key].push(width);
          }
        }
        expect(broken).toEqual({});
      });
    }
  }
}

// the rules hold when the viewer's text is set larger, since the layout
// follows what the text measures. Text a
// quarter larger needs a card a little wider than the narrowest: under 240px
// a single word can be longer than its line.
for (const [arrangement, config] of ARRANGEMENTS) {
  test(`${arrangement}: keeps the layout rules with larger text`, async ({
    page,
  }) => {
    await mount(
      page,
      { ...config, details: 'expanded', gauges: 'tanks' },
      { states: { litter_level: '100', waste_drawer: '82' } },
    );
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '125%';
    });
    const broken: Record<string, number[]> = {};
    for (const width of WIDTHS.filter((width) => width >= 240)) {
      for (const fault of await auditLayout(page, width)) {
        const key = `${fault.rule}: ${fault.what}`;
        broken[key] ??= [];
        broken[key].push(width);
      }
    }
    expect(broken).toEqual({});
  });
}

// Scan every pixel in the places that change shape as the card narrows.
// Keeping the sweep inside the page avoids a round trip per column width.
const trends = {
  weight: { presentation: 'trend' },
  visits: { presentation: 'trend' },
};
for (const [name, config, language, model] of [
  [
    'full with both trends and stats',
    {
      ...robot,
      ...trends,
      details: 'expanded',
      stats: ['pet_weight', 'next_filter_replacement', 'total_cycles'],
    },
    'en',
    'lr5',
  ],
  [
    'full tanks and a trailing picture',
    { ...robot, gauges: 'tanks', picture_side: 'end', show_actions: false },
    'fr',
    'lr5-pro',
  ],
  [
    'compact tanks with a thumbnail',
    { ...robot, layout: 'compact', picture: 'small', show_controls: true },
    'es',
    'lr4',
  ],
  [
    'compact stacked bars',
    { ...robot, layout: 'compact', gauges: 'bars', show_actions: true },
    'de',
    'lre',
  ],
  [
    'compact with one sensor',
    { ...robot, layout: 'compact', show_controls: true },
    'nl',
    'lr3',
  ],
  ['pets with two trends', trends, 'en', 'lr5'],
  ['pets with a list only', { show_pets: true }, 'de', 'lr4'],
  ['trends without a list', { ...trends, show_pets: false }, 'fr', 'lr5'],
] as const) {
  test(`${name} fits every width from 200 to 1280px`, async ({ page }) => {
    await mount(
      page,
      config,
      {
        language,
        model,
        diagnostics: true,
        dark: language !== 'en',
        petName: 'Clementine Rose',
        states: { litter_level: '2', waste_drawer: '91', status_code: 'cst' },
      },
      320,
      'device_id' in config ? 'litter-robot-card' : 'litter-robot-pet-card',
    );
    if ('weight' in config) {
      await expect(page.locator('litter-robot-pet-trend summary')).toHaveCount(
        4,
      );
      await page.locator('litter-robot-pet-trend summary').first().click();
    }
    const faults = await page.evaluate(() => {
      const column = document.querySelector<HTMLElement>('#column')!;
      const items: HTMLElement[] = [];
      const collect = (root: ParentNode) => {
        items.push(
          ...root.querySelectorAll<HTMLElement>(
            'ha-card, .meter, .pet-name, .name > span:last-child, .stat-label, .stat-value, .visit-entry, .panel-heading',
          ),
        );
        for (const el of root.querySelectorAll('*')) {
          if (el.shadowRoot) collect(el.shadowRoot);
        }
      };
      collect(column);
      const errors = new Map<string, number>();
      for (let width = 200; width <= 1280; width++) {
        column.style.width = `${width}px`;
        for (const item of items) {
          if (!item.clientWidth || item.scrollWidth <= item.clientWidth + 1)
            continue;
          const key = item.className || item.localName;
          if (!errors.has(key)) errors.set(key, width);
        }
      }
      return Object.fromEntries(errors);
    });
    expect(faults).toEqual({});
  });
}

test('wrapped pet readings stay together and have separate tap targets', async ({
  page,
}) => {
  const ada = petSensors('Ada');
  const states = { [ada.visits]: 'unknown', [ada.weight]: 'unavailable' };
  await mount(page, {}, { states }, 280, 'litter-robot-pet-card');
  const row = page.locator('.pet').filter({ hasText: 'Ada' });
  await expect(row.locator('[data-missing]')).toHaveCount(2);
  const { gap, hits } = await row.evaluate((pet) => {
    const root = pet.getRootNode() as ShadowRoot;
    const visits = pet.querySelector('.pet-visits')!;
    const weight = pet.querySelector('.pet-weight')!;
    // Measure the actual lettering, including space inside the buttons.
    const text = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const boundary = visits.getBoundingClientRect().bottom;
    const x = text(visits).left + 12;
    const hit = (y: number) => root.elementFromPoint(x, y)?.closest('button');
    return {
      gap: text(weight).top - text(visits).bottom,
      hits: [1, 22, 43].every(
        (dy) => hit(boundary - dy) === visits && hit(boundary + dy) === weight,
      ),
    };
  });
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(8);
  expect(hits).toBe(true);
  for (const width of [200, 280, 400, 600]) {
    expect(await auditLayout(page, width), String(width)).toEqual([]);
  }
});

for (const textSize of [100, 125]) {
  test(`the pet list keeps names and weights readable at ${textSize}%`, async ({
    page,
  }) => {
    await mount(
      page,
      { title: 'Our cats' },
      { petName: 'Clementine Rose' },
      320,
      'litter-robot-pet-card',
    );
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = `${size}%`;
    }, textSize);
    await expect(
      page.getByText('Clementine Rose', { exact: true }),
    ).toBeVisible();
    for (const width of WIDTHS.filter(
      (w) => w >= (textSize === 100 ? 200 : 240),
    )) {
      expect(await auditLayout(page, width), String(width)).toEqual([]);
    }
  });
}
