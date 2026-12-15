import { expect, type Page } from '@playwright/test';

// Inline signs follow the capitals of the first line, even when the text
// wraps. A button or disclosure centres its symbol on the whole control.
export const checkIcons = async (page: Page) => {
  const offsets = await page
    .locator(
      'svg.control-symbol, ha-icon, .spinner, .spin, .github svg, .dismiss svg',
    )
    .evaluateAll((icons) => {
      const centre = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.top + box.height / 2;
      };
      return icons.flatMap((icon) => {
        if (
          !icon.getClientRects().length ||
          getComputedStyle(icon).visibility === 'hidden'
        )
          return [];
        const holder = icon.parentElement!;
        const name =
          icon.getAttribute('data-symbol') ??
          icon.getAttribute('icon') ??
          holder.className;
        if (!holder.matches('.chip-sign, .cue')) {
          const control =
            holder.closest('.action, .controls-button, .picker-row') ?? holder;
          return [{ name, offset: centre(icon) - centre(control) }];
        }

        const row = holder.parentElement!;
        const label = row.querySelector('.chip-sign + span, p, state-display');
        // A tank label or caption is a bare text node in a flex row.
        // Give it a temporary span so the probe shares its first baseline.
        const word = label ?? document.createElement('span');
        if (!label) {
          const text = [...row.childNodes].find(
            (node) =>
              node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
          )!;
          text.replaceWith(word);
          word.append(text);
        }
        const cap = document.createElement('span');
        cap.style.cssText = 'display:inline-block;width:0;height:1cap';
        word.prepend(cap);
        const offset = centre(icon) - centre(cap);
        cap.remove();
        if (!label) word.replaceWith(word.firstChild!);
        return [{ name: `${name} ${row.textContent?.trim()}`, offset }];
      });
    });
  expect(offsets.length).toBeGreaterThan(0);
  expect(offsets.filter(({ offset }) => Math.abs(offset) >= 1)).toEqual([]);
};
