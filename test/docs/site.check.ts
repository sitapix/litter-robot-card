import { ROBOT_IMAGES } from '@cards/robot/assets';
import { customCards } from '@hass/data/lovelace_custom_cards';
import { DETAILS, MODEL_KEYS, STAT_ITEMS } from '@type/config';
import { expect, it, vi } from 'vitest';
import { globSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fromLink, linkOf } from '../../demo/draft';
import { MAX_PRESET_COUNT } from '../../demo/house';
import { checkExamples } from './examples';

const root = 'https://sitapix.github.io/litter-robot-card/';
const base = new URL(root);
const headings = 'h1,h2,h3,h4,h5,h6';
const pages = new Map<string, Document>();
const redirects = new Map<string, string>();
const pathOf = (url: URL) =>
  decodeURIComponent(url.pathname.slice(base.pathname.length - 1)).replace(
    /\/index\.html$/,
    '/',
  );
const target = (path: string, link: string) =>
  new URL(link, root + path.slice(1));

for (const file of globSync('**/*.html', { cwd: 'site' })) {
  const doc = new DOMParser().parseFromString(
    readFileSync(`site/${file}`, 'utf8'),
    'text/html',
  );
  const url = new URL(file, root);
  const canonical = doc
    .querySelector('link[rel=canonical]')
    ?.getAttribute('href');
  const refresh = doc
    .querySelector('meta[http-equiv="refresh" i]')
    ?.getAttribute('content');
  if (refresh) {
    expect(refresh, file).toMatch(/^0;\s*url=/i);
    const href = refresh.replace(/^0;\s*url=/i, '');
    const destination = new URL(href, url);
    // A meta refresh alone drops the fragment in Chromium and WebKit.
    expect(doc.querySelector('script')?.textContent.trim(), file).toBe(
      `location.replace(${JSON.stringify(href)} + location.search + location.hash);`,
    );
    expect(destination.href.startsWith(root) && !destination.hash, file).toBe(
      true,
    );
    redirects.set(pathOf(url), pathOf(destination));
    continue;
  }
  // macOS can store CONFIGURATION/ and configuration/ under one spelling.
  const page = canonical ? new URL(canonical) : url;
  expect(page.href.startsWith(root), file).toBe(true);
  const path = pathOf(page);
  expect(path.toLowerCase(), file).toBe(pathOf(url).toLowerCase());
  expect(pages.has(path), path).toBe(false);
  pages.set(path, doc);
}

function resolvePage(path: string) {
  return pages.get(redirects.get(path) ?? path);
}

it('keeps every published page, heading and alias reachable', () => {
  const urls = new Set<string>();
  for (const path of [...pages.keys(), ...redirects.keys()]) {
    const doc = resolvePage(path);
    expect(doc, `Missing destination for ${path}`).toBeDefined();
    if (path === '/404.html') continue;
    urls.add(path);
    const article = doc!.querySelector('article') ?? doc!;
    for (const node of article.querySelectorAll(
      `${headings},article span[id]`,
    )) {
      if (!node.id && path === '/demo/') continue;
      expect(node.id, path).not.toBe('');
      const url = `${path}#${node.id}`;
      expect(urls.has(url), `Duplicate heading or alias ${url}`).toBe(false);
      urls.add(url);
    }
  }
  const inventory = 'test/docs/urls.txt';
  const previous = readFileSync(inventory, 'utf8').trim().split('\n');
  expect(
    previous.filter((url) => !urls.has(url)),
    'Restore these pages, redirects or heading IDs',
  ).toEqual([]);
  const current = [...urls].sort();
  if (process.env['DOCS_UPDATE_URLS'])
    writeFileSync(inventory, `${current.join('\n')}\n`);
  else
    expect(current, 'Run pnpm docs:urls to record new URLs').toEqual(previous);
});

function checkPreset(doc: Document, hash: string) {
  const preset = new URLSearchParams(hash);
  // Each robot uses the same controls. Check that the demo keeps the row
  // order and individual choices when it writes the link back.
  const group =
    preset.get('card') === 'group'
      ? new URLSearchParams(
          linkOf(fromLink(hash), { offered: new Set(), absent: new Set() }),
        )
      : undefined;
  for (const [name, value] of preset) {
    if (group && (name === 'order' || /^r\d+\./.test(name))) {
      expect(doc.getElementById('robot-list'), hash).not.toBeNull();
      expect(group.get(name), hash).toBe(value);
      continue;
    }
    // The Multiple preview creates its rows from the preset on load.
    if (name === 'count') {
      expect(doc.getElementById('robot-list'), hash).not.toBeNull();
      expect(preset.get('card'), hash).toBe('group');
      expect(value, hash).toMatch(/^[1-9][0-9]*$/);
      expect(Number(value), hash).toBeLessThanOrEqual(MAX_PRESET_COUNT);
      continue;
    }
    // The demo builds the checkboxes inside #stats when it loads.
    if (name === 'stats') {
      expect(doc.getElementById('stats'), hash).not.toBeNull();
      for (const stat of value.split(','))
        expect(STAT_ITEMS, hash).toContain(stat);
      continue;
    }
    const controls = Array.from(doc.getElementsByName(name));
    expect(controls.length, hash).toBeGreaterThan(0);
    if (name === 'model') expect(MODEL_KEYS).toContain(value);
    else if (name === 'details') expect(DETAILS, hash).toContain(value);
    else if (controls.some((input) => input.matches('[type=radio]')))
      expect(
        controls.map((input) => input.getAttribute('value')),
        hash,
      ).toContain(value);
  }
}

function* pageLinks(doc: Document) {
  for (const node of doc.querySelectorAll('a[href],link[href],[src]'))
    yield node.getAttribute('href') ?? node.getAttribute('src')!;
  for (const node of doc.querySelectorAll('[srcset]')) {
    for (const candidate of node.getAttribute('srcset')!.split(','))
      yield candidate.trim().split(/\s+/)[0]!;
  }
}

it('resolves internal links, assets, fragments and demo presets', () => {
  const readme = readFileSync('README.md', 'utf8');
  const images = new Set(readme.match(/docs\/assets\/[\w./-]+\.webp/g));
  for (const [path, doc] of pages) {
    for (const link of pageLinks(doc)) {
      const url = target(path, link);
      if (url.origin !== base.origin) continue;
      const label = `${path} → ${link}`;
      expect(url.href.startsWith(root), label).toBe(true);
      const destination = pathOf(url);
      const page = resolvePage(destination);
      if (!page) {
        if (destination.startsWith('/assets/') && destination.endsWith('.webp'))
          images.add(`docs${destination}`);
        expect(
          statSync(`site${destination}`, { throwIfNoEntry: false })?.isFile(),
          label,
        ).toBe(true);
        continue;
      }
      const id = decodeURIComponent(url.hash.slice(1));
      if (!id) continue;
      if (destination === '/demo/' && id.includes('=')) checkPreset(page, id);
      else expect(page.getElementById(id), label).not.toBeNull();
    }
  }
  expect(
    globSync('docs/assets/**/*.webp').sort(),
    'Missing or unused images',
  ).toEqual([...images].sort());
});

it('shows the card’s own pictures for every model and finish', () => {
  const path = '/configuration/EXAMPLES/';
  const guide = pages.get(path)!;
  const pictures = (selector: string) =>
    Array.from(guide.querySelectorAll(selector), (image) =>
      pathOf(target(path, image.getAttribute('src')!)),
    );
  const comparison = pictures('.robot-finishes img');
  for (const [key, url] of Object.entries(ROBOT_IMAGES)) {
    const file = `/robots/${key}.avif`;
    expect(comparison).toContain(file);
    const artwork = readFileSync(`src/assets/${basename(url)}`);
    expect(readFileSync(`site${file}`).equals(artwork), key).toBe(true);
  }
  for (const file of pictures('.robot-closeups img')) {
    expect(comparison).toContain(file);
  }
});

const reference = ['OPTIONS', 'PET-CARD', 'GRAPHS', 'STATS', 'THEME'].map(
  (name) => `/configuration/${name}/`,
);
const entries = reference.flatMap((path) => {
  const doc = pages.get(path)!;
  return Array.from(
    doc.querySelectorAll(`article :is(${headings}) > code`),
    (code) => ({
      path,
      name: code.textContent,
      heading: code.parentElement!,
    }),
  );
});

it('lists every guide and reference page once in the Markdown index', () => {
  const index = readFileSync('site/llms.txt', 'utf8');
  const listed = Array.from(
    index.matchAll(/<([^>]+\/index\.md)>/g),
    ([, link]) => link!,
  ).sort();
  const expected = Array.from(pages.keys())
    .filter((path) => path !== '/demo/' && path !== '/404.html')
    .map((path) => target(path, 'index.md').href)
    .sort();
  expect(listed).toEqual(expected);
});

it('covers both card registrations and their picker links', async () => {
  vi.stubGlobal('loadCardHelpers', vi.fn().mockResolvedValue({}));
  try {
    await import('@/index');
  } finally {
    vi.unstubAllGlobals();
  }
  const cards = entries.filter((entry) => entry.heading.tagName === 'H2');
  expect(cards.map((entry) => entry.name).sort()).toEqual(
    customCards!.map((card) => card.type).sort(),
  );
  for (const { name, heading } of cards) {
    expect(heading.nextElementSibling?.querySelector('code')?.textContent).toBe(
      `type: custom:${name}`,
    );
  }
  for (const { type, documentationURL } of customCards!) {
    expect(customElements.get(type), type).toBeDefined();
    expect(documentationURL).toBeDefined();
    const url = new URL(documentationURL!);
    expect(url.href.startsWith(root)).toBe(true);
    const doc = resolvePage(pathOf(url));
    expect(doc, documentationURL).toBeDefined();
    if (url.hash) expect(doc!.getElementById(url.hash.slice(1))).not.toBeNull();
  }
});

it('links every Reference entry to a heading in Learn', () => {
  for (const { path, name, heading } of entries) {
    expect(['H2', 'H3'], name).toContain(heading.tagName);
    expect(heading.id, path).toBe(name);
    let found = false;
    for (
      let node = heading.nextElementSibling;
      node && !node.matches(headings);
      node = node.nextElementSibling
    ) {
      for (const anchor of node.querySelectorAll('a[href]')) {
        const url = target(path, anchor.getAttribute('href')!);
        if (
          url.href.startsWith(`${root}FEATURES/#`) &&
          pages
            .get('/FEATURES/')!
            .getElementById(url.hash.slice(1))
            ?.matches(headings)
        )
          found = true;
      }
    }
    expect(found, `${path}#${name} needs a Learn link`).toBe(true);
  }
});

it('links inline settings and card names to their entries', () => {
  for (const [path, doc] of pages) {
    if (reference.includes(path)) continue;
    for (const code of doc.querySelectorAll('article code')) {
      if (code.closest('pre')) continue;
      const key = code.textContent
        .replace(/^(?:type:\s*)?custom:/, '')
        .split(':')[0]!
        .trim()
        .replace(/^(weight|visits)\./, '');
      const matches = entries.filter((entry) => entry.name === key);
      // Top-level assignments describe the card, even if a stat shares the name.
      const assignment = code.textContent.includes(':');
      const candidates = assignment
        ? matches.filter((entry) => entry.path !== '/configuration/STATS/')
        : matches;
      if (!matches.length) continue;
      const href = code.closest('a')?.getAttribute('href');
      const url = target(path, href ?? '');
      const expected = candidates.map(
        (entry) => target(entry.path, `#${key}`).href,
      );
      expect(
        expected,
        `${path} must link ${code.textContent} to Reference`,
      ).toContain(url.href);
    }
  }
});

it('checks rendered YAML with Home Assistant, the card validators and TypeScript', () => {
  checkExamples(pages);
}, 120_000);
