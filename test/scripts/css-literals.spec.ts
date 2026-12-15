// biome-ignore-all lint/suspicious/noTemplateCurlyInString: The fixtures contain literal CSS template source.
import { describe, expect, it } from 'vitest';
import { cssEdits } from '../../scripts/css-literals.mts';

function compactModules(sources: Record<string, string>) {
  const output = { ...sources };
  for (const [name, edits] of cssEdits(new Map(Object.entries(sources)))) {
    let text = sources[name]!;
    for (const [start, end, replacement] of edits.reverse())
      text = text.slice(0, start) + replacement + text.slice(end);
    output[name] = text;
  }
  return output;
}

const tidyCssLiterals = (code: string) =>
  compactModules({ 'card.ts': code })['card.ts']!;

describe('css-literals.mts', () => {
  it('drops indentation, comments and optional line breaks', () => {
    const code = [
      'const styles = css`',
      '  /* the card',
      '     surface */',
      '  .card {',
      '    color: red; /* why */',
      '  }',
      '`;',
    ].join('\n');
    expect(tidyCssLiterals(code)).to.equal(
      'const styles = css`.card{color:red}`;',
    );
  });

  it('keeps descendant selectors, values and media queries separated', () => {
    const input =
      'css`@media screen and\n (width < 40em) { .card\n .row { margin: 0\n 2px; } }`';
    expect(tidyCssLiterals(input)).to.equal(
      'css`@media screen and (width < 40em){.card .row{margin:0 2px}}`',
    );
  });

  it('keeps tokens a comment sat between apart', () => {
    expect(tidyCssLiterals('css`margin: 0/* top */4px;`')).to.equal(
      'css`margin:0 4px;`',
    );
  });

  it('preserves interpolation boundaries', () => {
    const code =
      'css`\n  margin: ${a} ${b};\n  ${ring(16, 0.8)}\n  border: 0 /* x */;\n`';
    expect(tidyCssLiterals(code)).to.equal(
      'css`margin: ${a} ${b};${ring(16, 0.8)} border:0;`',
    );
  });

  it('tidies a css template nested in another', () => {
    const code =
      'css`\n  a {\n    ${on ? css`\n      b: c;\n    ` : nothing}\n  }\n`';
    expect(tidyCssLiterals(code)).to.equal(
      'css`a{${on ? css`b:c;` : nothing}}`',
    );
  });

  it('keeps typed code, Unicode, custom properties and quoted text intact', () => {
    const prefix = 'const icon: string = "🐈"; const style = css`';
    const body =
      '\n  :host {\n    --gap: 2px;\n    content: "a: b";\n    margin: ${gap};\n  }\n`;';
    const expected = ':host{--gap: 2px;content:"a: b";margin: ${gap}}`;';
    expect(tidyCssLiterals(prefix + body)).to.equal(prefix + expected);
  });

  it('treats quoted text and URL contents as data, even when they look like comments', () => {
    const input =
      'css`a {\n  content: "/* keep, this */"; /* drop */\n  background: url(https://example.org/a/*icon*/);\n}`';
    expect(tidyCssLiterals(input)).to.equal(
      'css`a{content:"/* keep, this */";background:url(https://example.org/a/*icon*/)}`',
    );
  });

  it('leaves a template intact when an expression splits a CSS token', () => {
    for (const input of [
      'css`a { content: "before ${word} /* part of the string */"; }`',
      'css`a { background: url(path/${file}); }`',
      'css`a { /* why ${note} */ color: blue; }`',
    ])
      expect(tidyCssLiterals(input)).to.equal(input);
  });

  it('preserves CSS escapes, arithmetic and whitespace between expressions', () => {
    const input =
      'css`a, b {\n  content: "\\\\200b";\n  margin: ${x} ${y};\n  inline-size: calc(100% - 2px);\n}`';
    const compact = tidyCssLiterals(input);
    expect(compact).to.equal(
      'css`a,b{content:"\\\\200b";margin: ${x} ${y};inline-size:calc(100% - 2px)}`',
    );
    expect(tidyCssLiterals(compact)).to.equal(compact);
  });

  it('leaves html templates and other code alone', () => {
    const code =
      'const t = html`\n  <p>two  words</p>\n`; // css`x`\nconst s = `  /* not css */  `;';
    expect(tidyCssLiterals(code)).to.equal(code);
  });
  it('uses the same private names in the card and editor regardless of file order', () => {
    const sources = {
      'tokens.ts':
        'css`:host { --_lr-ink: var(--litter-robot-accent-color); --_lr-edge: 1px; }`',
      'editor.ts':
        'css`.editor { color: var(--_lr-ink); margin: var(--_lr-edge); }`',
      'card.ts':
        'css`.card { color: var(--_lr-ink, var(--primary-text-color)); }`',
    };
    const expected = {
      'tokens.ts':
        'css`:host{--_lr-0: var(--litter-robot-accent-color);--_lr-1: 1px}`',
      'editor.ts': 'css`.editor{color:var(--_lr-0);margin:var(--_lr-1)}`',
      'card.ts': 'css`.card{color:var(--_lr-0,var(--primary-text-color))}`',
    };
    expect(compactModules(sources)).toEqual(expected);
    expect(
      compactModules(Object.fromEntries(Object.entries(sources).reverse())),
    ).toEqual(expected);
  });

  it('reserves existing short names and skips any variable with an uneditable use', () => {
    const sources = {
      'tokens.ts': 'css`--_lr-ink: blue; --_lr-space: 2px; --_lr-gap: 1px;`',
      'card.ts':
        'style.getPropertyValue("--_lr-ink"); css`color:var(--_lr-0);`',
      'sheet.ts':
        'css`a { background: url(path/${file}); margin: var(--_lr-space); }`',
    };
    expect(compactModules(sources)).toEqual({
      ...sources,
      'tokens.ts': 'css`--_lr-ink: blue;--_lr-space: 2px;--_lr-1: 1px;`',
    });
  });

  it('leaves variable-like data in strings, URLs and selectors intact', () => {
    const code =
      'css`.--_lr-example{content:"--_lr-words";background:url(/--_lr-image)}`';
    expect(tidyCssLiterals(code)).to.equal(code);
  });
});
