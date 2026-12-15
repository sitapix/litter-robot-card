import { unzipSync, zipSync } from 'fflate';
import type { Manifest } from 'vite';
import { deepStrictEqual } from 'node:assert';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import hacs from '../hacs.json' with { type: 'json' };

const { filename } = hacs;

// Follow both the initial imports and the files a viewer requests later.
export function releaseFiles(manifest: Manifest): string[] {
  if (
    !filename.endsWith('.js') ||
    manifest['src/index.ts']?.file !== filename
  ) {
    throw new Error(`The entry must match hacs.json (${filename}).`);
  }
  const pending = new Set(['src/index.ts']);
  const files = new Set<string>();
  for (const id of pending) {
    const chunk = manifest[id];
    if (!chunk) throw new Error(`Missing module in Vite manifest: ${id}`);
    files.add(chunk.file);
    for (const key of chunk.imports ?? []) pending.add(key);
    for (const key of chunk.dynamicImports ?? []) pending.add(key);
    for (const asset of chunk.assets ?? []) files.add(asset);
    for (const sheet of chunk.css ?? []) files.add(sheet);
  }
  for (const file of files) {
    // Older installers save every release attachment in the same folder.
    if (!/^[\w-][\w.-]*\.(js|css|avif)$/.test(file)) {
      throw new Error(`Unexpected release file: ${file}`);
    }
  }
  return [...files].sort();
}

/** Make the ZIP, then extract the very files the browser tests and HACS use. */
export function packageCard(dist: string) {
  const release = join(dist, 'release');
  const manifest: Manifest = JSON.parse(
    readFileSync(join(dist, '.vite/manifest.json'), 'utf8'),
  );
  const files = releaseFiles(manifest);
  const contents: Record<string, Buffer> = {};
  for (const file of files) {
    const bytes = readFileSync(join(dist, file));
    if (!file.endsWith('.avif') && bytes.includes('sourceMappingURL=')) {
      throw new Error(`Source map reference in release file: ${file}`);
    }
    contents[file] = bytes;
  }
  // Identical builds should produce identical archives.
  const archive = zipSync(contents, { mtime: new Date(2000, 0, 1) });
  rmSync(release, { recursive: true, force: true });
  mkdirSync(release);
  const output = join(release, filename.replace(/\.js$/, '.zip'));
  writeFileSync(output, archive);
  const extracted = unzipSync(readFileSync(output));
  deepStrictEqual(Object.keys(extracted).sort(), files);
  for (const file of files) {
    const bytes = Buffer.from(extracted[file]!);
    deepStrictEqual(bytes, contents[file], `ZIP content mismatch: ${file}`);
    writeFileSync(join(release, file), bytes);
  }
  return output;
}

if (import.meta.main) console.log(packageCard('dist'));
