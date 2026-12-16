import { vi } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * Puts the demo page in the document at a shared link, ready for
 * `demo/main` to load.
 * @param {string} hash - The link's settings, from `#` on
 * @returns {() => void} Puts the document and the address back
 */
export const openDemoPage = (hash: string): (() => void) => {
  const page = new DOMParser().parseFromString(
    readFileSync('demo/index.html', 'utf8'),
    'text/html',
  );
  document.body.replaceChildren(...page.body.children);
  // jsdom has no modal dialog. The demo fills in the YAML before opening it.
  Object.assign(document.querySelector('#yaml-dialog')!, {
    showModal: vi.fn(),
  });
  const url = location.href;
  history.replaceState(null, '', hash);
  vi.stubGlobal('loadCardHelpers', vi.fn().mockResolvedValue({}));
  vi.spyOn(console, 'info').mockImplementation(() => {});
  return () => {
    document.body.replaceChildren();
    history.replaceState(null, '', url);
    vi.unstubAllGlobals();
  };
};
