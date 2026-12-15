// Only Lit's css templates are build inputs. Spaces in html can be visible.
import { type CSSToken, TokenType, tokenize } from '@csstools/css-tokenizer';
import { normalizePath, type Plugin, parseSync, Visitor } from 'vite';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Edit = [start: number, end: number, replacement: string];
type Property = [start: number, name: string];

interface Plan {
  edits: Edit[];
  properties: Property[];
}

/** Keep a separator for selectors, arithmetic, custom values and expressions. */
function gap(tokens: CSSToken[], index: number, atEdge: boolean): string {
  const before = tokens[index - 1];
  const after = tokens[index];
  if (
    atEdge ||
    before?.[0] === TokenType.Comma ||
    before?.[0] === TokenType.OpenCurly ||
    before?.[0] === TokenType.CloseCurly ||
    before?.[0] === TokenType.Semicolon ||
    after?.[0] === TokenType.CloseCurly ||
    after?.[0] === TokenType.Semicolon
  )
    return '';

  // Never join a dollar sign to a brace inside a TypeScript template.
  if (after?.[0] === TokenType.OpenCurly && before?.[1] !== '$') return '';
  const key = tokens[index - 2];
  if (
    after &&
    before?.[0] === TokenType.Colon &&
    key?.[0] === TokenType.Ident &&
    !key[1].startsWith('--')
  )
    return '';
  return ' ';
}

/** Token offsets are inclusive. Record only changed spans so Vite can map the rest. */
function planPart(
  text: string,
  offset: number,
  first: boolean,
  last: boolean,
  { edits, properties }: Plan,
): boolean {
  let invalid = false;
  const tokens = tokenize(
    { css: text },
    {
      onParseError: () => {
        invalid = true;
      },
    },
  ).filter(
    ([type]) =>
      type !== TokenType.Whitespace &&
      type !== TokenType.Comment &&
      type !== TokenType.EOF,
  );
  if (invalid) return false;

  let cursor = 0;
  for (let i = 0; i <= tokens.length; i++) {
    const token = tokens[i];
    const start = token?.[2] ?? text.length;
    if (start > cursor) {
      const space = gap(tokens, i, (first && !i) || (last && !token));
      if (text.slice(cursor, start) !== space)
        edits.push([offset + cursor, offset + start, space]);
    }
    if (!token) break;
    const [type, value, , end] = token;
    cursor = end + 1;
    if (
      type === TokenType.Semicolon &&
      tokens[i + 1]?.[0] === TokenType.CloseCurly
    )
      edits.push([offset + start, offset + cursor, '']);
    if (
      type === TokenType.Ident &&
      value.startsWith('--_lr-') &&
      (tokens[i + 1]?.[0] === TokenType.Colon || tokens[i - 1]?.[1] === 'var(')
    )
      properties.push([offset + start, value]);
  }
  return true;
}

/** A split string, comment or URL makes the entire template unsafe to edit. */
function planModule(code: string, fileName: string): Plan {
  const edits: Edit[] = [];
  const properties: Property[] = [];
  if (!code.includes('css`')) return { edits, properties };
  const { program } = parseSync(fileName, code, { lang: 'ts' });
  new Visitor({
    TaggedTemplateExpression({ tag, quasi }) {
      if (tag.type !== 'Identifier' || tag.name !== 'css') return;
      const plan: Plan = { edits: [], properties: [] };
      for (const part of quasi.quasis) {
        // Doubled backslashes before CSS hex escapes are safe. Other JS
        // escapes could change the boundaries of a string or comment.
        if (
          part.value.raw.replace(/\\\\(?=[\da-f])/gi, '\\') !==
          part.value.cooked
        )
          return;
        // The TS parser includes the backticks and interpolation delimiters.
        const start = part.start + 1;
        const text = code.slice(start, part.end - (part.tail ? 1 : 2));
        if (!planPart(text, start, part === quasi.quasis[0], part.tail, plan))
          return;
      }
      edits.push(...plan.edits);
      properties.push(...plan.properties);
    },
  }).visit(program);
  return { edits, properties };
}

/**
 * Plan the card and its lazy editor together. Only rename a property when
 * every mention is a declaration or var() reference we can rewrite safely.
 */
export function cssEdits(
  sources: ReadonlyMap<string, string>,
): Map<string, Edit[]> {
  const modules = new Map<string, Edit[]>();
  const counts = new Map<string, number>();
  const uses = new Map<string, { start: number; edits: Edit[] }[]>();
  for (const [file, code] of sources) {
    for (const name of code.match(/--_lr-[\w-]+/g) ?? [])
      counts.set(name, (counts.get(name) ?? 0) + 1);
    const { edits, properties } = planModule(code, file);
    modules.set(file, edits);
    for (const [start, name] of properties) {
      const refs = uses.get(name) ?? [];
      refs.push({ start, edits });
      uses.set(name, refs);
    }
  }

  // Give the shortest names to the most frequent properties. Break ties by
  // name so module traversal order cannot affect the build.
  let next = 0;
  const ordered = [...uses].sort(
    ([a, x], [b, y]) => y.length - x.length || (a < b ? -1 : a > b ? 1 : 0),
  );
  for (const [name, refs] of ordered) {
    if (name.length <= '--_lr-0'.length || counts.get(name) !== refs.length)
      continue;
    let alias: string;
    do {
      alias = `--_lr-${(next++).toString(36)}`;
    } while (counts.has(alias));
    if (alias.length >= name.length) continue;
    for (const { start, edits } of refs)
      edits.push([start, start + name.length, alias]);
  }
  for (const edits of modules.values()) edits.sort(([a], [b]) => a - b);
  return modules;
}

/** Vite composes the original offsets of these edits with its TypeScript and minifier maps. */
export function litCss(cwd: string): Plugin {
  const sources = new Map<string, string>();
  let edits: Map<string, Edit[]>;
  return {
    name: 'tidy-lit-css',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      sources.clear();
      for (const file of globSync(['src/**/*.ts', 'demo/**/*.ts'], {
        cwd,
      })) {
        const id = normalizePath(resolve(cwd, file));
        const source = readFileSync(id, 'utf8');
        if (source.includes('css`') || source.includes('--_lr-'))
          sources.set(id, source);
      }
      edits = cssEdits(sources);
    },
    transform(code, id, options) {
      const changes = edits.get(id);
      if (!changes?.length) return;
      const { magicString } = options;
      if (!magicString || code !== sources.get(id))
        this.error('CSS edits require the original TypeScript source');
      for (const [start, end, text] of changes)
        magicString.overwrite(start, end, text);
      return { code: magicString };
    },
  };
}
