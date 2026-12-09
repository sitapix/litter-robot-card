import { expect, test } from '@playwright/test';
import { ROBOT } from '../demo/house';
import { mount } from './card';
import { auditLayout } from './layout-audit';

const robot = { device_id: ROBOT };

/** Every arrangement the card can be asked for. */
const ARRANGEMENTS: [string, object][] = [
  ['picture left', robot],
  ['picture right', { ...robot, picture_side: 'right' }],
  ['thumbnail', { ...robot, picture_size: 'small' }],
  ['no picture', { ...robot, features: ['hide_image'] }],
  ['mini', { ...robot, mini: true }],
  ['short mini', { ...robot, mini: true, mini_levels: 'side_by_side' }],
  [
    'mini with picture and actions',
    { ...robot, mini: true, features: ['mini_image', 'mini_actions'] },
  ],
];

/** What the robot can be saying, from the shortest reading to the longest. */
const READINGS: [string, Record<string, string>][] = [
  ['usual', {}],
  ['full', { litter_level: '100', waste_drawer: '100', status_code: 'dfs' }],
  ['low', { litter_level: '2', waste_drawer: '82', status_code: 'ccp' }],
  ['unreported', { litter_level: 'unknown', waste_drawer: 'unknown' }],
];

// from the narrowest column a dashboard gives a card to a full-width panel,
// in steps small enough to land between every breakpoint
const WIDTHS = Array.from({ length: 36 }, (_, step) => 200 + step * 20);

for (const [arrangement, config] of ARRANGEMENTS) {
  for (const gauges of ['bars', 'tanks']) {
    for (const [reading, states] of READINGS) {
      test(`${arrangement}, ${gauges}, ${reading}: keeps the layout rules at every width`, async ({
        page,
      }) => {
        const features = [
          ...((config as { features?: string[] }).features ?? []),
          'expand_details',
          'hopper_status',
          ...(gauges === 'tanks' ? ['tank_gauges'] : []),
        ];
        await mount(
          page,
          { ...config, title: 'Upstairs Laundry Robot', features },
          { states, hopper: true },
        );
        const broken: Record<string, number[]> = {};
        for (const width of WIDTHS) {
          for (const fault of await auditLayout(page, width)) {
            (broken[`${fault.rule}: ${fault.what}`] ??= []).push(width);
          }
        }
        expect(broken).toEqual({});
      });
    }
  }
}

// the rules hold when the viewer's text is set larger, since the layout
// follows what the text measures and not a width it was once seen at. Text a
// quarter larger needs a card a little wider than the narrowest: under 240px
// a single word can be longer than its line.
for (const [arrangement, config] of ARRANGEMENTS) {
  test(`${arrangement}: keeps the layout rules with larger text`, async ({
    page,
  }) => {
    const features = [
      ...((config as { features?: string[] }).features ?? []),
      'expand_details',
      'tank_gauges',
    ];
    await mount(
      page,
      { ...config, features },
      { states: { litter_level: '100', waste_drawer: '82' } },
    );
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '125%';
    });
    const broken: Record<string, number[]> = {};
    for (const width of WIDTHS.filter((width) => width >= 240)) {
      for (const fault of await auditLayout(page, width)) {
        (broken[`${fault.rule}: ${fault.what}`] ??= []).push(width);
      }
    }
    expect(broken).toEqual({});
  });
}
