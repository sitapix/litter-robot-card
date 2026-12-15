// Count the entry and everything it imports at startup. The browser downloads
// and decompresses each file separately, even when two modules share it.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import manifest from '../dist/.vite/manifest.json' with { type: 'json' };

const BUDGET_KB = { raw: 265, gzip: 79 };
const startup = new Set(['src/index.ts']);
const sizes = { raw: 0, gzip: 0 };

for (const id of startup) {
  const chunk = manifest[id];
  for (const dependency of chunk.imports ?? []) startup.add(dependency);
  const source = readFileSync(`dist/${chunk.file}`);
  sizes.raw += source.length;
  sizes.gzip += gzipSync(source).length;
}

for (const [kind, bytes] of Object.entries(sizes)) {
  const kb = bytes / 1000;
  const budget = BUDGET_KB[kind];
  console.log(`Startup JS ${kind}: ${kb.toFixed(1)} kB of ${budget} kB`);
  if (kb > budget) {
    console.error(
      `Startup JS exceeds the ${kind} budget (scripts/check-bundle-size.mjs).`,
    );
    process.exitCode = 1;
  }
}
