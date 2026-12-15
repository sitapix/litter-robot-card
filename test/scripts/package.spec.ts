// @vitest-environment node
import { unzipSync } from 'fflate';
import type { Manifest } from 'vite';
import { expect, it } from 'vitest';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packageCard, releaseFiles } from '../../scripts/package.mts';

const manifest: Manifest = {
  'src/index.ts': {
    file: 'litter-robot-card.js',
    imports: ['shared'],
    dynamicImports: ['editor'],
  },
  shared: {
    file: 'shared.js',
    assets: ['robot.avif'],
    dynamicImports: ['de'],
  },
  editor: { file: 'editor.js', imports: ['shared'], css: ['editor.css'] },
  de: { file: 'de.js' },
};

it('ships the same files inside the ZIP and beside it, without local build files', ({
  onTestFinished,
}) => {
  const dist = mkdtempSync(join(tmpdir(), 'card-'));
  onTestFinished(() => rmSync(dist, { recursive: true, force: true }));
  mkdirSync(join(dist, '.vite'));
  writeFileSync(join(dist, '.vite/manifest.json'), JSON.stringify(manifest));
  const expected = [
    'de.js',
    'editor.css',
    'editor.js',
    'litter-robot-card.js',
    'robot.avif',
    'shared.js',
  ];
  for (const file of [...expected, 'editor.js.map', 'obsolete.js']) {
    writeFileSync(join(dist, file), file);
  }

  const output = packageCard(dist);
  const release = join(dist, 'release');
  expect(output).toBe(join(release, 'litter-robot-card.zip'));
  const zip = readFileSync(output);
  const files = unzipSync(zip);
  expect(Object.keys(files).sort()).toEqual(expected);
  for (const file of expected) {
    expect(Buffer.from(files[file]!).toString()).toBe(file);
    expect(readFileSync(join(release, file), 'utf8')).toBe(file);
  }
  writeFileSync(join(release, 'stale.js'), '');
  expect(readFileSync(packageCard(dist))).toEqual(zip);
  expect(readdirSync(release).sort()).toEqual(
    [...expected, 'litter-robot-card.zip'].sort(),
  );
  writeFileSync(join(dist, 'editor.js'), '//# sourceMappingURL=editor.js.map');
  expect(() => packageCard(dist)).toThrow(/Source map reference.*editor.js/);
  writeFileSync(join(dist, 'editor.js'), 'editor.js');
  rmSync(join(dist, 'robot.avif'));
  expect(() => packageCard(dist)).toThrow(/robot\.avif/);
});

it('rejects a wrong resource, a missing import or a file HACS cannot install', () => {
  expect(() => releaseFiles({})).toThrow(/hacs.json/);
  expect(() =>
    releaseFiles({
      ...manifest,
      shared: { file: 'shared.js', imports: ['missing'] },
    }),
  ).toThrow(/missing/);
  for (const file of ['nested/de.js', '../secret.js', 'de.js.map']) {
    expect(() => releaseFiles({ ...manifest, de: { file } })).toThrow(
      /Unexpected release file/,
    );
  }
});
