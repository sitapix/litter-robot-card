import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SourceMap, type SourceMapPayload } from 'node:module';
import { join } from 'node:path';

const position = (code: string, token: string) => {
  const offset = code.indexOf(token);
  expect(offset).toBeGreaterThanOrEqual(0);
  const lines = code.slice(0, offset).split('\n');
  return [lines.length - 1, lines.at(-1)!.length] as const;
};

test('maps an expression in compact CSS and the code after it to the original TypeScript', () => {
  const bundle = join(process.cwd(), 'dist/litter-robot-card.js');
  const js = readFileSync(bundle, 'utf8');
  expect(js).not.toContain('sourceMappingURL=');
  const payload = JSON.parse(
    readFileSync(`${bundle}.map`, 'utf8'),
  ) as SourceMapPayload;
  const map = new SourceMap(payload);
  const file = 'src/cards/components/controls/controls-sheet.ts';
  const source = readFileSync(file, 'utf8');
  const originalSource = `../${file}`;
  expect(
    payload.sourcesContent[payload.sources.indexOf(originalSource)],
  ).toEqual(source);

  // Locate the expression by its surrounding CSS because the minifier renames the constant.
  const prefix = 'inline-size:min(${';
  const [line, column] = position(js, prefix);
  const [widthLine, widthColumn] = position(source, 'POPOVER_WIDTH}px');
  expect(map.findEntry(line, column + prefix.length)).toMatchObject({
    originalSource,
    originalLine: widthLine,
    originalColumn: widthColumn,
  });

  const method = 'this._pull.move';
  const [originalLine, originalColumn] = position(source, method);
  expect(map.findEntry(...position(js, method))).toMatchObject({
    originalSource,
    originalLine,
    originalColumn,
  });
});
