// Fails when the file HACS installs outgrows its budget. Every dashboard
// with the card downloads and parses all of it, so growth should be a
// decision: raise the number here when it is one.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const FILE = 'dist/litter-robot-card.js';
// about 13 kB of the raw size is each translation (src/translations)
const BUDGET_KB = { raw: 295, gzip: 88 };

const source = readFileSync(FILE);
const sizes = { raw: source.length, gzip: gzipSync(source).length };

let over = false;
for (const [kind, bytes] of Object.entries(sizes)) {
  const kb = bytes / 1000;
  const budget = BUDGET_KB[kind];
  console.log(`${FILE} ${kind}: ${kb.toFixed(1)} kB of ${budget} kB`);
  if (kb > budget) over = true;
}
if (over) {
  console.error(`${FILE} is over its budget (scripts/check-bundle-size.mjs).`);
  process.exit(1);
}
