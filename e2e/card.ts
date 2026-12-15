import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { entityOf, type HouseOptions, house, petSensors } from '../demo/house';

const RELEASE = join(process.cwd(), 'dist/release');
const ORIGIN = 'http://card.test';
const RESOURCES = {
  marketplace:
    '/local/community/litter-robot-card/litter-robot-card.js?v=123-1.0.0',
  hacs: '/hacsfiles/litter-robot-card/litter-robot-card.js?hacstag=123456',
};
const TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

/** What the page records of the card's calls to Home Assistant. */
export interface Calls {
  services: [string, string, object][];
}

export type CardClass = CustomElementConstructor & {
  getConfigElement(): Promise<HTMLElement | undefined>;
};

/**
 * Opens a page holding the card extracted from the release ZIP on a stand-in
 * Home Assistant. `ha-card` and `state-display` are Home Assistant's, so the
 * page supplies plain ones.
 * @param {Page} page - The browser page
 * @param {object} config - The card's configuration, without its type
 * @param {HouseOptions} [options] - What differs from the usual house
 * @param {number} [width] - The card's column width, in px
 */
export const mount = async (
  page: Page,
  config: object,
  options: HouseOptions & {
    installation?: keyof typeof RESOURCES;
    language?: string;
    petName?: string;
    missingStates?: string[];
  } = {},
  width = 480,
  type = 'litter-robot-card',
): Promise<void> => {
  const resource = RESOURCES[options.installation ?? 'marketplace'];
  const folder = resource.slice(0, resource.lastIndexOf('/') + 1);
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') {
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><body style="margin:16px"><div id="column"></div></body>',
      });
    }
    if (!path.startsWith(folder)) return route.fulfill({ status: 404 });
    try {
      return await route.fulfill({
        contentType: TYPES[extname(path)] ?? 'application/octet-stream',
        body: await readFile(join(RELEASE, path.slice(folder.length))),
      });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  await page.goto(ORIGIN);
  await page.evaluate(() => {
    const empty = () => document.createElement('div');
    Object.assign(window, {
      loadCardHelpers: () =>
        Promise.resolve({ createCardElement: empty, createRowElement: empty }),
    });
  });
  await page.addStyleTag({
    content: `
      :root { --primary-text-color: #1c1c1e; --secondary-text-color: #6e6e73;
        --primary-color: #007aff; --card-background-color: #fff; --divider-color: #d1d1d6; }
      :root[data-dark] { --primary-text-color: #fff; --secondary-text-color: #98989f;
        --card-background-color: #1c1c1e; --divider-color: #38383a; background: #000; }`,
  });
  // Only the entry URL carries the version. The other modules load without that query.
  await page.addScriptTag({
    url: `${ORIGIN}${resource}`,
    type: 'module',
  });
  const built = house(options);
  if (options.petName) {
    const pet = petSensors('Ada');
    Object.assign(built.devices[pet.device]!, { name: options.petName });
    built.states[pet.weight]!.state = '11.32';
  }
  // Pet sensors have entity IDs rather than the robot's short keys.
  for (const [id, value] of Object.entries(options.states ?? {})) {
    if (built.states[id]) built.states[id].state = value;
  }
  // Registered sensors can still be waiting for their first state.
  for (const key of options.missingStates ?? []) {
    delete built.states[entityOf(key)];
  }
  await page.evaluate(
    async ({ built, config, width, type, language }) => {
      // what Home Assistant's translations call the states the tests use
      const WORDS: Record<string, string> = {
        rdy: 'Ready',
        df1: 'Drawer almost full - 2 cycles left',
        df2: 'Drawer almost full - 1 cycle left',
        dfs: 'Drawer full',
        ccp: 'Clean cycle in progress',
      };
      const cardType = type.replace(/-editor$/, '');
      const Card = await customElements.whenDefined(cardType);
      document.documentElement.toggleAttribute('data-dark', built.dark);
      // Home Assistant's card surface: the card's own styles reach it, the
      // page's do not, so it carries its look as the real one does
      if (!customElements.get('ha-card')) {
        customElements.define(
          'ha-card',
          class extends HTMLElement {
            constructor() {
              super();
              this.attachShadow({
                mode: 'open',
              }).innerHTML = `<style>:host { display: block; position: relative; box-sizing: border-box;
                  border-radius: var(--ha-card-border-radius, 12px);
                  border: var(--ha-card-border-width, 1px) solid
                    var(--ha-card-border-color, var(--divider-color));
                  background: var(--card-background-color);
                  color: var(--primary-text-color); }</style><slot></slot>`;
            }
          },
        );
      }
      if (!customElements.get('hui-timestamp-display')) {
        customElements.define(
          'hui-timestamp-display',
          class extends HTMLElement {
            set ts(time: Date) {
              this.textContent = Number.isNaN(time.getTime())
                ? ''
                : '5 minutes ago';
            }
          },
        );
      }
      // Home Assistant's own element for an entity's state, as plain text
      if (!customElements.get('state-display')) {
        customElements.define(
          'state-display',
          class extends HTMLElement {
            private entity?: {
              state: string;
              attributes: { unit_of_measurement?: string };
            };
            private shown: string | string[] | undefined;
            set stateObj(entity: NonNullable<typeof this.entity>) {
              this.entity = entity;
              this.draw();
            }
            /** What of the entity to show: its state, or when it changed. */
            set content(content: string | string[] | undefined) {
              this.shown = content;
              this.draw();
            }
            private draw(): void {
              if (!this.entity) return;
              const { state, attributes } = this.entity;
              const unit = attributes.unit_of_measurement;
              // as Home Assistant words them: a time as how long ago, a
              // missing reading as a word without its unit
              const said =
                [this.shown ?? 'state'].flat()[0] !== 'state' ||
                /^\d{4}-\d\d-\d\dT/.test(state)
                  ? '5 minutes ago'
                  : state === 'unknown' || state === 'unavailable'
                    ? state[0]!.toUpperCase() + state.slice(1)
                    : unit
                      ? `${state}${unit === '%' ? '' : ' '}${unit}`
                      : (WORDS[state] ?? state);
              this.textContent = said;
            }
          },
        );
      }
      const calls = { services: [] as unknown[] };
      Object.assign(window, { calls });
      const hass = {
        ...built,
        language,
        locale: { language, time_format: '12' },
        config: { time_zone: 'UTC' },
        themes: { darkMode: built.dark },
        connection: {},
        localize: () => '',
        formatEntityState: (entity: { state: string }, value = entity.state) =>
          value,
        callService: (...call: unknown[]) => {
          calls.services.push(call);
          return Promise.resolve();
        },
        // Two real readings keep the trend, its caption and the gaps
        // between days in the layout. The activity log starts empty.
        callWS: async ({ statistic_ids = [] }: { statistic_ids?: string[] }) =>
          Object.fromEntries(
            statistic_ids.map((id) => [
              id,
              [6, 2].map((days) => ({
                start: Date.now() - days * 86_400_000,
                mean: 11.32,
                change: 3,
              })),
            ]),
          ),
      };
      const element =
        type === cardType
          ? document.createElement(type)
          : await (Card as CardClass).getConfigElement();
      if (!element) throw new Error(`Could not load ${type}`);
      const card = element as HTMLElement & {
        setConfig(config: object): void;
        hass: object;
        updateComplete: Promise<unknown>;
      };
      card.setConfig({ type: `custom:${type}`, ...config });
      card.hass = hass;
      Object.assign(window, {
        changeLanguage(next: string) {
          card.hass = {
            ...hass,
            language: next,
            locale: { ...hass.locale, language: next },
          };
        },
      });
      const column = document.querySelector<HTMLElement>('#column')!;
      column.style.width = `${width}px`;
      column.append(card);
      await card.updateComplete;
    },
    { built, config, width, type, language: options.language ?? 'en' },
  );
  // Measure layouts only after the language module has updated the view.
  if (options.language && options.language !== 'en') {
    const words: Record<string, string> = JSON.parse(
      await readFile(
        join(process.cwd(), 'src/translations', `${options.language}.json`),
        'utf8',
      ),
    );
    const key = type.endsWith('-editor')
      ? 'editor.title'
      : type === 'litter-robot-pet-card'
        ? 'card.pets'
        : 'level.waste';
    await page.getByText(words[key]!, { exact: true }).first().waitFor();
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};

/** The service calls the card has made, in order. */
export const calls = (page: Page): Promise<Calls> =>
  page.evaluate(() => (window as unknown as { calls: Calls }).calls);
