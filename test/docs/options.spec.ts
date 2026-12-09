import {
  CONFIG_CHOICES,
  FEATURES,
  FOOTER_ITEMS,
  GRAPH_PRESENTATIONS,
  PET_DISPLAYS,
} from '@type/config';
import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The docs are written by hand, so nothing else stops a setting from shipping
 * unexplained. Every setting and every value it takes has to be named, in
 * code quotes, somewhere under docs/configuration.
 */
describe('docs/configuration', () => {
  const read = (file: string): string =>
    readFileSync(join(__dirname, '../../docs/configuration', file), 'utf8');
  const docs = ['OPTIONS.md', 'FEATURE-FLAGS.md', 'PET-CARD.md']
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

  it('names every feature, footer item, graph display and pet display', () => {
    for (const word of [
      ...FEATURES,
      ...FOOTER_ITEMS,
      ...GRAPH_PRESENTATIONS,
      ...PET_DISPLAYS,
    ]) {
      expect(named(word), word).to.be.true;
    }
  });
});
