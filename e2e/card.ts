import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { house, type HouseOptions } from '../demo/house';

const DIST = join(process.cwd(), 'dist');
const ORIGIN = 'http://card.test';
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

/**
 * Opens a page holding the built card, the file HACS installs, on a stand-in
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
  options: HouseOptions = {},
  width = 480,
  type = 'litter-robot-card',
): Promise<void> => {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') {
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><body style="margin:16px"><div id="column"></div></body>',
      });
    }
    try {
      return await route.fulfill({
        contentType: TYPES[extname(path)] ?? 'application/octet-stream',
        body: await readFile(join(DIST, path)),
      });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  await page.goto(ORIGIN);
  await page.addStyleTag({
    content: `
      :root { --primary-text-color: #1c1c1e; --secondary-text-color: #6e6e73;
        --primary-color: #007aff; --card-background-color: #fff; --divider-color: #d1d1d6; }
      :root[data-dark] { --primary-text-color: #fff; --secondary-text-color: #98989f;
        --card-background-color: #1c1c1e; --divider-color: #38383a; background: #000; }`,
  });
  await page.addScriptTag({
    url: `${ORIGIN}/litter-robot-card.js`,
    type: 'module',
  });
  await page.evaluate(
    async ({ built, config, width, type }) => {
      // what Home Assistant's translations call the states the tests use
      const WORDS: Record<string, string> = {
        rdy: 'Ready',
        dfs: 'Drawer full',
        ccp: 'Clean cycle in progress',
      };
      await customElements.whenDefined(type);
      document.documentElement.toggleAttribute('data-dark', built.dark);
      // Home Assistant's card surface: the card's own styles reach it, the
      // page's do not, so it carries its look as the real one does
      if (!customElements.get('ha-card')) {
        customElements.define(
          'ha-card',
          class extends HTMLElement {
            constructor() {
              super();
              this.attachShadow({ mode: 'open' }).innerHTML =
                `<style>:host { display: block; position: relative; box-sizing: border-box;
                  border-radius: 12px; border: 1px solid var(--divider-color);
                  background: var(--card-background-color);
                  color: var(--primary-text-color); }</style><slot></slot>`;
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
            private shown?: string | string[];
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
        language: 'en',
        locale: { language: 'en', time_format: '12' },
        config: { time_zone: 'UTC', unit_system: {} },
        themes: { darkMode: built.dark },
        connection: { subscribeMessage: () => Promise.resolve(() => {}) },
        localize: () => '',
        formatEntityState: (entity: { state: string }) => entity.state,
        callService: (...call: unknown[]) => {
          calls.services.push(call);
          return Promise.resolve();
        },
        callWS: () => Promise.resolve({}),
      };
      const card = document.createElement(type) as HTMLElement & {
        setConfig(config: object): void;
        hass: object;
        updateComplete: Promise<unknown>;
      };
      card.setConfig({ type: `custom:${type}`, ...config });
      card.hass = hass;
      const column = document.querySelector<HTMLElement>('#column')!;
      column.style.width = `${width}px`;
      column.append(card);
      await card.updateComplete;
    },
    { built: house(options), config, width, type },
  );
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};

/** The service calls the card has made, in order. */
export const calls = (page: Page): Promise<Calls> =>
  page.evaluate(() => (window as unknown as { calls: Calls }).calls);
