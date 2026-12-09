import {
  localize,
  localizeIn,
  setLanguage,
  TRANSLATED_LANGUAGES,
} from '@common/localize';
import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (language: string): Record<string, string> =>
  JSON.parse(
    readFileSync(
      join(__dirname, `../../src/translations/${language}.json`),
      'utf8',
    ),
  ) as Record<string, string>;

const holes = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();

describe('localize.ts', () => {
  afterEach(() => {
    setLanguage('en');
  });

  it('speaks English until told otherwise', () => {
    expect(localize('card.sleeping')).to.equal('Sleeping');
  });

  it('speaks the viewer’s language once set', () => {
    expect(setLanguage('de')).to.be.true;
    expect(setLanguage('de')).to.be.false;
    expect(localize('card.sleeping')).to.equal('Schlafmodus');
  });

  it('reads a regional tag as its language', () => {
    setLanguage('fr-CA');
    expect(localize('card.today')).to.equal('Aujourd’hui');
    expect(localizeIn('en_US', 'card.today')).to.equal('Today');
  });

  it('falls back to English in a language it has no words in', () => {
    setLanguage('ja');
    expect(localize('card.sleeping')).to.equal('Sleeping');
    setLanguage(undefined);
    expect(localize('card.sleeping')).to.equal('Sleeping');
  });

  it('answers nothing, not English, when asked for one language only', () => {
    expect(localizeIn('ja', 'card.sleeping')).to.be.undefined;
    expect(localizeIn(undefined, 'card.sleeping')).to.be.undefined;
    expect(localizeIn('nl', 'card.sleeping')).to.equal('Slaapstand');
  });

  it('fills the holes in a sentence', () => {
    expect(localize('log.all_visits', { count: 12 })).to.equal(
      'Show all 12 visits',
    );
    expect(localize('controls.heading_for', { name: 'Robo' })).to.equal(
      'Device controls for Robo',
    );
  });

  // a translation is a file someone outside the code edits: what it may hold
  // is checked here, since nothing else would catch a slip
  describe('translations', () => {
    const english = read('en');
    for (const language of TRANSLATED_LANGUAGES.filter((l) => l !== 'en')) {
      describe(language, () => {
        const words = read(language);

        it('holds only keys English has', () => {
          const unknown = Object.keys(words).filter((key) => !(key in english));
          expect(unknown).to.deep.equal([]);
        });

        it('keeps every sentence’s holes', () => {
          const broken = Object.entries(words)
            .filter(([key, text]) => {
              const source = english[key];
              return (
                source !== undefined &&
                holes(text).join() !== holes(source).join()
              );
            })
            .map(([key]) => key);
          expect(broken).to.deep.equal([]);
        });

        it('leaves nothing blank', () => {
          const blank = Object.entries(words)
            .filter(([, text]) => !text.trim())
            .map(([key]) => key);
          expect(blank).to.deep.equal([]);
        });
      });
    }
  });
});
