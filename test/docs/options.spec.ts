import {
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  GRAPH_PRESENTATIONS,
  PET_METRICS,
  STAT_ITEMS,
} from '@type/config';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The docs are written by hand, so nothing else stops a setting from shipping
 * unexplained. Every setting and every value it takes has to be named, in
 * code quotes, somewhere under docs/configuration.
 */
describe('docs/configuration', () => {
  const read = (file: string): string =>
    readFileSync(
      join(import.meta.dirname, '../../docs/configuration', file),
      'utf8',
    );
  const docs = ['OPTIONS.md', 'LAYOUT.md', 'STATS.md', 'PET-CARD.md']
    .map(read)
    .join('\n');
  const named = (word: string): boolean => docs.includes(`\`${word}\``);

  it('names every choice setting and each of its choices', () => {
    for (const [key, choices] of Object.entries(CONFIG_CHOICES)) {
      expect(named(key), key).to.be.true;
      for (const choice of choices) {
        expect(named(choice), `${key}: ${choice}`).to.be.true;
      }
    }
  });

  it('names every on/off setting', () => {
    for (const key of Object.keys(CONFIG_SWITCHES)) {
      expect(named(key), key).to.be.true;
    }
  });

  it('names every stat, graph section and graph presentation', () => {
    for (const word of [
      ...STAT_ITEMS,
      ...PET_METRICS,
      ...GRAPH_PRESENTATIONS,
    ]) {
      expect(named(word), word).to.be.true;
    }
  });
});
