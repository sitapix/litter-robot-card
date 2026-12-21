import { expect, type Locator, type Page, test } from '@playwright/test';
import { load, YAML11_SCHEMA } from 'js-yaml';
import { randomUUID } from 'node:crypto';
import {
  entityOf,
  type House,
  house,
  petSensors,
  ROBOT,
  ROBOT_NAME,
  sample,
} from '../demo/house';

// One temporary Home Assistant installation and one onboarding per run.
test.describe.configure({ mode: 'serial' });
let tokens: string;
test.beforeAll(async ({ request, baseURL }) => {
  const clientId = `${baseURL}/`;
  const user = await request.post('/api/onboarding/users', {
    data: {
      name: 'Card test',
      username: 'tester',
      password: randomUUID(),
      language: 'en',
      client_id: clientId,
    },
  });
  await expect(user).toBeOK();
  const { auth_code } = await user.json();
  const token = await request.post('/auth/token', {
    form: {
      grant_type: 'authorization_code',
      code: auth_code,
      client_id: clientId,
    },
  });
  await expect(token).toBeOK();
  const auth = await token.json();
  // The onboarding endpoint is available while Core still installs integrations.
  await expect
    .poll(
      async () => {
        const response = await request.get('/api/core/state', {
          headers: { Authorization: `Bearer ${auth.access_token}` },
        });
        return (await response.json()).state;
      },
      { timeout: 120_000 },
    )
    .toBe('RUNNING');
  // The native device picker reads live vacuum states from Home Assistant.
  const vacuum = entityOf('litter_box');
  await expect(
    await request.post(`/api/states/${vacuum}`, {
      headers: { Authorization: `Bearer ${auth.access_token}` },
      data: { state: 'docked' },
    }),
  ).toBeOK();
  tokens = JSON.stringify({
    ...auth,
    hassUrl: baseURL,
    clientId,
    expires: Date.now() + auth.expires_in * 1000,
  });
});

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(
    ({ origin, tokens }) => {
      if (location.origin === origin)
        localStorage.setItem('hassTokens', tokens);
    },
    { origin: baseURL, tokens },
  );
});

const named = (page: Page) => (name: string) =>
  page.getByRole('button', { name, exact: true });

// Home Assistant can show the options before the picker has finished opening.
const choose = async (page: Page, name: string) => {
  const search = page.getByPlaceholder('Search', { exact: true });
  await expect(search).toBeFocused();
  await search.fill(name);
  const option = page.getByRole('listbox').getByRole('option');
  await expect(option).toHaveCount(1);
  await expect(option).toHaveAccessibleName(new RegExp(name));
  await search.press('ArrowDown');
  await page.keyboard.press('Enter');
};

const addCard = async (page: Page, name: string) => {
  const button = named(page);
  await page.goto('/lovelace/0?edit=1');
  const httpSettings = page.getByRole('dialog', {
    name: 'Confirm new HTTP server configuration',
  });
  await page.addLocatorHandler(httpSettings, () => button('Confirm').click());
  await button('Add card').click();
  await button('Browse all cards').click();
  await page.getByRole('textbox').fill('Litter-Robot');
  await button(name).click();
};

const saveAndReopen = async (page: Page, tag: string) => {
  const button = named(page);
  await button('Save').click();
  await expect(page.locator(`${tag}-editor`)).toHaveCount(0);
  await button('Done').click();
  await expect(button('Done')).toHaveCount(0);
  await page.goto('/lovelace/0?edit=1');
  await page.reload();
  await page.locator(tag).last().hover();
  await button('Edit').last().click();
};

// Home Assistant replaces the editor's hass on each update. Give the app
// the sample devices so an update cannot remove them from an open picker.
const giveHousehold = (page: Page, household: House) =>
  page.locator('home-assistant').evaluate((el, data) => {
    const app = el as HTMLElement & { hass: House };
    const { hass } = app;
    for (const device of Object.values(data.devices))
      Object.assign(device, { config_entries: [] });
    app.hass = {
      ...hass,
      devices: { ...hass.devices, ...data.devices },
      entities: { ...hass.entities, ...data.entities },
      states: { ...hass.states, ...data.states },
    };
  }, household);

const openDemoCard = async (page: Page, baseURL: string, preset: string) => {
  const demo = new URL(baseURL);
  demo.port = String(Number(demo.port) + 1);
  demo.hash = preset;
  await page.goto(demo.href);
  await page.locator('#get-yaml').click();
  const yaml = await page.locator('#yaml').innerText();

  const pets = preset.startsWith('card=pets');
  const tag = pets ? 'litter-robot-pet-card' : 'litter-robot-card';
  await page.setViewportSize({ width: 1400, height: 1200 });
  await addCard(page, pets ? 'Litter-Robot Pet Card' : 'Litter-Robot Card');
  const button = named(page);
  const editor = page.locator(`${tag}-editor`);
  await button('Show code editor').click();
  const code = page.locator('[contenteditable="true"]');
  await code.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(yaml);
  // Wait for Home Assistant to parse the paste and apply it to the preview.
  await expect(page.locator(tag).last()).toHaveJSProperty(
    '_config',
    load(yaml, { schema: YAML11_SCHEMA }),
  );
  await button('Show visual editor').click();
  const checkSaved = async (expected: string) => {
    await saveAndReopen(page, tag);
    await button('Show code editor').click();
    await expect
      .poll(async () => (await code.innerText()).trim())
      .toBe(expected);
  };
  return { editor, yaml, checkSaved };
};

test('the timer lines up with the countdown and the Waiting label', async ({
  page,
}) => {
  await page.goto('/lovelace/0');
  await page.locator('home-assistant').evaluate(
    async (app, { robot, households }) => {
      await customElements.whenDefined('litter-robot-card');
      const { hass } = app as HTMLElement & { hass: House };
      for (const household of households) {
        const card = document.createElement(
          'litter-robot-card',
        ) as HTMLElement & {
          setConfig(config: object): void;
          hass: House;
        };
        card.setConfig({ type: 'custom:litter-robot-card', device_id: robot });
        card.hass = { ...hass, ...household };
        document.body.append(card);
      }
    },
    {
      robot: ROBOT,
      households: ['cst', 'ccp'].map((status_code) =>
        house({ states: { status_code } }),
      ),
    },
  );

  // The outer ha-icon can be centred while the SVG inside it sits low.
  const cards = page.locator('body > litter-robot-card');
  const waiting = cards.first();
  const cleaning = cards.last();
  const status = async (card: Locator) => {
    const icon = (await card.locator('.chip-sign svg').boundingBox())!;
    const words = (await card.locator('.chip-sign + span').boundingBox())!;
    return {
      indent: words.x - icon.x,
      centre: icon.y + icon.height / 2 - words.y,
    };
  };
  const button = waiting.getByRole('button', { name: 'Waiting' });
  await expect(button.locator('ha-icon svg')).toBeVisible();
  await expect(waiting.locator('.chip-sign ha-icon svg')).toBeVisible();
  for (const width of [420, 240]) {
    await cards.evaluateAll((items, width) => {
      for (const card of items) card.style.width = `${width}px`;
    }, width);
    // The countdown starts where Cleaning does, even when it wraps.
    expect(await status(waiting)).toEqual(await status(cleaning));
    const icon = (await button.locator('ha-icon svg').boundingBox())!;
    const label = (await button.locator('.action-label').boundingBox())!;
    expect(icon.y + icon.height / 2).toBeCloseTo(label.y + label.height / 2, 0);
  }
});

test('edit the pet demo in Home Assistant and keep the graph and list settings', async ({
  page,
  baseURL,
}) => {
  const { editor, yaml, checkSaved } = await openDemoCard(
    page,
    baseURL!,
    'card=pets&title=On&show_pets=false&weight=off&visits=off',
  );
  expect(yaml).toContain('show_pets: false');
  const title = editor.getByRole('textbox', { name: 'Card title' });
  await expect(title).toHaveValue('On');
  await giveHousehold(page, house({ count: 0 }));
  const pets = editor.locator('[data-field=pets]');
  await pets.getByRole('button', { name: 'Add' }).click();
  await choose(page, 'Ada');
  await expect(pets.getByRole('toolbar')).toContainText('Ada');
  await title.fill('Cat history');
  await checkSaved(`${yaml.replace("title: 'On'", 'title: Cat history')}
pets:
  - ${petSensors('Ada').device}`);
});

for (const [layout, options] of [
  [
    'full',
    'picture=none&artwork=lr5-pro&hopper_artwork=installed&color=black&show_actions=false&button_style=filled&show_controls=false&controls_style=sheet&stats=waste_drawer,total_cycles&details=expanded&visits=off',
  ],
  [
    'compact',
    'gauges=bars&levels=side_by_side&show_actions=true&button_style=filled&show_controls=true&controls_style=popover',
  ],
]) {
  test(`edit the ${layout} demo, add a robot, then return to one in Home Assistant`, async ({
    page,
    baseURL,
  }) => {
    const { editor, yaml, checkSaved } = await openDemoCard(
      page,
      baseURL!,
      `card=${layout}&title=Laundry&${options}`,
    );
    await expect(editor.locator('ha-device-picker')).toBeVisible();
    await giveHousehold(page, house({ diagnostics: true }));
    await editor.getByRole('button', { name: /YOUR_DEVICE_ID/ }).click();
    await choose(page, ROBOT_NAME);
    await expect(
      editor.getByRole('button', { name: new RegExp(ROBOT_NAME) }),
    ).toBeVisible();
    const title = editor.getByRole('textbox', { name: 'Card title' });
    await title.fill('Upstairs');
    await expect(title).toHaveValue('Upstairs');
    const single = yaml
      .replace('YOUR_DEVICE_ID', ROBOT)
      .replace('title: Laundry', 'title: Upstairs');
    await checkSaved(single);

    // A second robot joins the household after the single card was saved.
    await named(page)('Show visual editor').click();
    const household = house({ count: 2, diagnostics: true });
    await giveHousehold(page, household);
    const picker = editor.locator('[data-field=robots]');
    await picker.getByRole('button', { name: 'Add' }).click();
    await choose(page, sample(2).name);
    await expect(
      editor.locator('[data-section=robot_hall-device]'),
    ).toBeVisible();
    await saveAndReopen(page, 'litter-robot-card');
    await giveHousehold(page, household);
    await picker.getByRole('button', { name: /^Remove Hall Robot/ }).click();
    await expect(title).toHaveValue('Upstairs');
    await saveAndReopen(page, 'litter-robot-card');
    await expect(editor).toHaveJSProperty(
      '_config',
      load(single, { schema: YAML11_SCHEMA }),
    );
  });
}

test('assign and edit the demo robots without changing other settings', async ({
  page,
  baseURL,
}) => {
  const { editor, yaml, checkSaved } = await openDemoCard(
    page,
    baseURL!,
    'card=group&order=1,2,4,3&title=Pantry&r2.title=Door%3A%20west' +
      '&r2.artwork=lr5-pro&r2.hopper_artwork=installed&r4.title=Basement&r3.title=Desk&r3.color=black' +
      '&gauges=tanks&show_timing=false&show_actions=true&button_style=filled&controls_style=sheet' +
      '&details=expanded&show_activity=false&stats=litter_level,waste_drawer,total_cycles&weight=off&visits=off',
  );
  expect(yaml).toContain('YOUR_DEVICE_ID_4');
  await expect(editor.locator('[data-field=robots]')).toBeVisible();

  const household = house({ count: 4 });
  await giveHousehold(page, household);
  let expected = yaml;
  for (const [index, number] of [1, 2, 4, 3].entries()) {
    const id = sample(number).robot;
    const placeholder = `YOUR_DEVICE_ID_${index + 1}`;
    const row = editor.locator(`[data-section=robot_${placeholder}]`);
    await row.locator('summary').click();
    await row.locator('[data-field=device_id] select').selectOption(id);
    await expect(editor.locator(`[data-section=robot_${id}]`)).toHaveCount(1);
    expected = expected.replace(placeholder, id);
  }
  const hall = editor.locator('[data-section=robot_hall-device]');
  await hall.locator('summary').click();
  await hall.locator('input[type=text]').fill('West Hall');
  await checkSaved(expected.replace("title: 'Door: west'", 'title: West Hall'));
});
