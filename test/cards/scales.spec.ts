import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every gap and every size of text in the cards has a reason. Each is a step
 * of a scale in `design-tokens.ts`, named for what it stands between or what is
 * set in it, or it is a control's own measure and the line above it says
 * which, in a comment that starts `metric:`.
 */
describe('the cards’ scales', () => {
  const CARDS = join(import.meta.dirname, '../../src/cards');
  const sources = (readdirSync(CARDS, { recursive: true }) as string[])
    .filter((file) => file.endsWith('.ts'))
    .map((file) => ({ file, source: readFileSync(join(CARDS, file), 'utf8') }));

  /**
   * The declarations of some properties that write a value out and do not
   * say what it measures.
   * @param {string} properties - The properties, as the inside of a pattern
   * @param {RegExp} literal - What counts as a value written out
   * @param {string} [defines] - The prefix of the scale's own steps, which do write one out
   * @returns {string[]} Each as `file:line declaration`
   */
  const unexplained = (
    properties: string,
    literal: RegExp,
    defines?: string,
  ): string[] => {
    const declared = new RegExp(
      `(?<![\\w-])(${properties})\\s*:\\s*([^;{}]+);`,
      'g',
    );
    return sources.flatMap(({ file, source }) =>
      [...source.matchAll(declared)].flatMap((found) => {
        if (defines && found[1]!.startsWith(defines)) return [];
        if (!literal.test(found[2]!)) return [];
        const before = source.slice(0, found.index).trimEnd();
        if (/\/\*\s*metric:[^*]*\*\/$/.test(before)) return [];
        return [`${file}:${before.split('\n').length + 1} ${found[0]}`];
      }),
    );
  };

  /**
   * The steps of a scale that a file uses and `design-tokens.ts` does not set.
   * @param {string} prefix - The scale's prefix, as `--_lr-space-`
   * @returns {string[]} Each as `file: step`
   */
  const unnamed = (prefix: string): string[] => {
    const tokens = sources.find(({ file }) =>
      file.endsWith('design-tokens.ts'),
    )!;
    const set = (step: string) => tokens.source.includes(`${step}:`);
    return sources.flatMap(({ file, source }) =>
      [...source.matchAll(new RegExp(`var\\((${prefix}[a-z]+)`, 'g'))]
        .filter((used) => !set(used[1]!))
        .map((used) => `${file}: ${used[1]}`),
    );
  };

  it('takes every gap from the spacing scale, or says what it measures', () => {
    expect(
      unexplained(
        '(?:row-|column-)?gap|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|--_lr-(?:inset|column-gap|heading-inset|side-inset|levels-padding)|--action-gap',
        // a length written out: 6px, but not 0px or a hairline's 0.5px
        /(?<![\w.])-?(?!0(?:\.5)?px)\d*\.?\d+px\b/,
      ),
    ).to.deep.equal([]);
    expect(unnamed('--_lr-space-')).to.deep.equal([]);
  });

  it('sets all text in a style of the type scale, or says what it measures', () => {
    expect(
      unexplained(
        'font-size|--_lr-[a-z-]*size',
        /(?<![\w.-])\d*\.?\d+(?:rem|px|em|pt)\b/,
        '--_lr-type-',
      ),
    ).to.deep.equal([]);
    expect(unnamed('--_lr-type-')).to.deep.equal([]);
  });

  it('takes every weight from the scale, or says what it measures', () => {
    expect(
      unexplained(
        'font-weight|--_lr-[a-z-]*weight',
        /(?<![\w.-])(?:\d{3}|bold|bolder|lighter)(?![\w.])/,
        '--_lr-weight-',
      ),
    ).to.deep.equal([]);
    expect(unnamed('--_lr-weight-')).to.deep.equal([]);
  });

  it('takes every leading from the scale, or says what it measures', () => {
    expect(
      unexplained('line-height', /(?<![\w.-])\d*\.?\d+(?![\w.])/, undefined),
    ).to.deep.equal([]);
    expect(unnamed('--_lr-leading-')).to.deep.equal([]);
  });

  it('colours text from the labels, never from the theme’s secondary colour', () => {
    const themed = sources
      .filter(({ source }) => source.includes('--secondary-text-color'))
      .map(({ file }) => file);
    expect(themed).to.deep.equal([]);
  });
});
