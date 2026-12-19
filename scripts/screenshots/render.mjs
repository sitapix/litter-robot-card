import mdi from '@mdi/js';
import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'http://demo.test';
const photos = join(import.meta.dirname, 'photos');
const output = new Map();
const errors = [];

const group =
  'card=group&order=2,1,3&r2.waste=24&r2.status=ccp&r2.title=Hall&title=Laundry+room&r3.hopper=ready&r3.title=Office';

// Gallery tile, caption, shared demo preset, desktop and optional mobile widths.
const views = [
  [
    'full',
    'Full layout',
    'title=Litter-Robot+5&hopper=ready&litter=100&waste=0',
    362,
    398,
  ],
  [
    'compact',
    'Compact layout',
    'card=compact&model=lre&title=Litter-Robot+Evo&picture=small&color=black&status=ccp&litter=78&waste=24',
    304,
  ],
  ['group', 'Grouped card', group, 440],
  [
    'charts',
    'Pet charts',
    `${group}&theme=dark&details=sheet&show_activity=false`,
    440,
  ],
  [
    'single',
    'Single gauge',
    'card=compact&model=lr3&title=Litter-Robot+3&picture=small&gauges=bars&waste=75',
    290,
    310,
  ],
  [
    'tanks',
    'Tank gauges',
    'card=compact&theme=dark&title=Laundry+room&model=lr5-pro&litter=88&waste=37',
    306,
    296,
  ],
];

const capture = async (locator) => {
  await locator
    .locator('img')
    .evaluateAll((images) =>
      Promise.all(images.map((image) => image.decode())),
    );
  return locator.screenshot({ animations: 'disabled', omitBackground: true });
};

const save = (name, png) => {
  const webp = execFileSync(
    'cwebp',
    ['-quiet', '-q', '94', '-m', '6', '-sharp_yuv', '-o', '-', '--', '-'],
    { input: png },
  );
  output.set(name, webp);
};

// Each navigation needs a new document, even when only the fragment changed.
async function preview(page, view, width) {
  await page.goto(`${origin}/index.html?${view}#${view}`);
  const frame = page.locator('#frame');
  await frame.locator(':scope > *').waitFor();
  await frame.evaluate((el, width) => {
    document.body.replaceChildren(el);
    document.body.style.cssText = 'display:block;background:transparent';
    el.style.inlineSize = `${width}px`;
  }, width);
  return frame;
}

// Pass profile photos to the cards through the image entities.
async function showPets(frame, pets) {
  const target = frame.locator('litter-robot-card, litter-robot-pet-card');
  await target.evaluate((card, pets) => {
    const hass = window.demo.home.hass();
    const devices = {};
    const entities = {};
    const states = {};
    for (const [name, weight, visits] of pets) {
      const id = name.toLowerCase();
      const device = `pet-${id}`;
      const add = (entity, state, attributes, key) => {
        entities[entity] = {
          entity_id: entity,
          device_id: device,
          platform: 'litterrobot',
          translation_key: key,
        };
        states[entity] = {
          ...hass.states['sensor.ada_weight'],
          entity_id: entity,
          state: String(state),
          attributes,
        };
      };
      add(`image.${id}`, new Date().toISOString(), {
        entity_picture: `/photos/${id}.jpg`,
      });
      // Ada and Bo already have devices and readings in the demo.
      if (weight === undefined) continue;
      devices[device] = { id: device, name };
      add(`sensor.${id}_weight`, weight, {
        device_class: 'weight',
        unit_of_measurement: 'lb',
      });
      add(`sensor.${id}_visits_today`, visits, {}, 'visits_today');
    }
    if (card.localName === 'litter-robot-card') {
      card.hass = {
        ...hass,
        entities: { ...hass.entities, ...entities },
        states: { ...hass.states, ...states },
      };
      return;
    }
    // The demo's recorder uses the current weight as the centre of the week.
    Object.assign(hass.states, states);
    card.hass = { ...hass, devices, entities, states };
  }, pets);
  await expect(
    frame.locator('.pet-avatar img:visible').nth(pets.length - 1),
  ).toBeVisible();
}

async function petCharts(page, frame) {
  await frame.locator('.details-toggle').click();
  await showPets(frame, [['Ada'], ['Bo']]);
  const pet = frame.locator('.with-week').filter({ hasText: 'Ada' });
  await pet.locator('summary').first().click();
  await pet.getByRole('button', { name: '30 days', exact: true }).click();
  const charts = pet.getByRole('slider');
  await expect(charts).toHaveAttribute('aria-valuemax', '30');
  const calendar = pet.locator('input[type=date]');
  await calendar.fill('2026-12-04');
  await calendar.blur();
  await page.mouse.move(0, 0);
  await expect(
    pet.getByRole('button', { name: 'Clear date selection' }),
  ).toHaveText(/Dec 4/);
  await expect(charts.locator('.point')).toBeVisible();
  await expect(charts.locator('rect[data-selected]')).toBeVisible();
  return page.getByRole('dialog');
}

async function galleries(page, poster) {
  const tiles = { desktop: [], mobile: [] };
  for (const [key, caption, preset, width, mobileWidth] of views) {
    const frame = await preview(page, preset, width);
    if (key === 'group' || key === 'charts') {
      await expect(frame.locator('litter-robot-row')).toHaveCount(3);
    }
    const subject = key === 'charts' ? await petCharts(page, frame) : frame;
    const tile = (png) => {
      const cat =
        key === 'charts'
          ? `<img class="peek" src="${origin}/photos/peek.webp">`
          : '';
      return `<figure class="${key}"><figcaption>${caption}</figcaption>
        <div>${cat}<img src="data:image/png;base64,${png.toString('base64')}"></div></figure>`;
    };
    const png = await capture(subject);
    if (key === 'group') save('grouped-card', png);
    if (key === 'charts') save('pet-charts', png);
    const desktop = tile(png);
    tiles.desktop.push(desktop);
    if (mobileWidth) {
      await frame.evaluate((el, width) => {
        el.style.inlineSize = `${width}px`;
      }, mobileWidth);
      tiles.mobile.push(tile(await capture(subject)));
    } else {
      tiles.mobile.push(desktop);
    }
  }
  for (const [layout, cards] of Object.entries(tiles)) {
    await poster.setContent(
      `<!DOCTYPE html><main class="${layout}">${cards.join('')}</main>`,
    );
    await poster.addStyleTag({
      path: join(import.meta.dirname, 'gallery.css'),
    });
    await poster.evaluate(() => document.fonts.ready);
    save(
      layout === 'mobile' ? 'card-variations-mobile' : 'card-variations',
      await capture(poster.locator('main')),
    );
  }
}

async function petList(page) {
  const frame = await preview(page, 'card=pets', 384);
  await showPets(frame, [
    ['Miso', 11.3, 2],
    ['Olive', 13, 2],
    ['Pepper', 7.6, 1],
  ]);
  await expect(frame.locator('.plot svg')).toHaveCount(6);
  await frame.evaluate((el) => {
    el.style.cssText +=
      ';box-sizing:content-box;padding:28px;background:var(--bg);--ha-card-border-width:0px';
  });
  save('pet-card', await capture(frame));
}

async function controls(page) {
  const panels = [];
  for (const theme of ['light', 'dark']) {
    const frame = await preview(page, `theme=${theme}`, 420);
    await frame.getByRole('button', { name: /Device controls for/ }).click();
    if (theme === 'dark') {
      await frame.getByText('Night light', { exact: true }).click();
      await expect(frame.getByText('70%', { exact: true })).toBeVisible();
    }
    await page.mouse.move(850, 10);
    const png = await capture(frame);
    panels.push(
      `<section>${theme}<img width="420" src="data:image/png;base64,${png.toString('base64')}"></section>`,
    );
  }
  await page.setContent(`<!DOCTYPE html><style>
    body { display:flex; margin:0; width:max-content; font:600 16px/19px system-ui; text-transform:capitalize }
    section { background:#e5e5ea; color:#1c1c1e; padding:24px }
    section + section { background:#0b0b0d; color:white }
    img { display:block; margin-top:12px }
  </style>${panels.join('')}`);
  save('device-controls', await capture(page.locator('body')));
}

async function editor(page) {
  const frame = await preview(page, 'hopper=ready', 402);
  await frame.evaluate(async (el) => {
    const config = {
      device_id: 'robot-device',
      color: 'black',
    };
    const card = el.querySelector('litter-robot-card');
    card.setConfig(config);
    const form = await card.constructor.getConfigElement();
    form.hass = window.demo.home.hass();
    form.setConfig(config);
    document.body.prepend(form);
    await form.updateComplete;
    // Home Assistant supplies the device picker. Start at the first card field.
    form.shadowRoot.querySelector('[data-field=device_id]').style.display =
      'none';
    form.shadowRoot.querySelector('[data-section=controls]').open = true;
    document.body.style.cssText =
      'display:grid;grid-template-columns:450px 450px;width:900px;block-size:auto;background:var(--bg)';
    form.style.cssText = 'padding:8px 24px 16px 16px;background:white';
    el.style.placeSelf = 'center';
  });
  await expect(page.locator('[data-field=button_style]')).toBeVisible();
  // Supply just the editor icons that the demo leaves out of its build.
  for (const icon of await page
    .locator('litter-robot-card-editor ha-icon')
    .all()) {
    const name = await icon.getAttribute('icon');
    const key = name.replace(/[:-](\w)/g, (_, letter) => letter.toUpperCase());
    if (!mdi[key]) throw new Error(`Missing editor icon: ${name}`);
    await icon
      .locator('path')
      .evaluate((path, d) => path.setAttribute('d', d), mdi[key]);
  }
  save('editor', await capture(page.locator('body')));
}

try {
  execFileSync('cwebp', ['-version']);
} catch {
  throw new Error(
    'Install the WebP tools (brew install webp) to run pnpm screenshots.',
  );
}

const browser = await chromium.launch();
try {
  const newPage = async (scale) => {
    const page = await browser.newPage({
      viewport: { width: 1500, height: 1900 },
      deviceScaleFactor: scale,
      reducedMotion: 'reduce',
      colorScheme: 'light',
      locale: 'en-US',
      timezoneId: 'America/Chicago',
    });
    page.setDefaultTimeout(6000);
    page.on('pageerror', (error) => errors.push(error));
    await page.clock.setFixedTime(new Date('2026-12-15T15:00:00-06:00'));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const path = url.pathname.startsWith('/photos/')
        ? join(photos, url.pathname.slice('/photos/'.length))
        : join('site/demo', url.pathname);
      return route.fulfill({ path });
    });
    return page;
  };
  const page = await newPage(2);
  await petList(page);
  await controls(page);
  await editor(page);
  // The galleries enlarge some cards, so capture their tiles at a higher resolution.
  await galleries(await newPage(3), page);
  if (errors.length) throw new AggregateError(errors, 'Preview failed');
} finally {
  await browser.close();
}

// Finish every capture before replacing any guide image.
mkdirSync('docs/assets', { recursive: true });
for (const [name, webp] of output) {
  const file = `docs/assets/${name}.webp`;
  const same = existsSync(file) && readFileSync(file).equals(webp);
  if (!same) writeFileSync(file, webp);
  console.log(same ? 'Unchanged' : 'Updated', file);
}
