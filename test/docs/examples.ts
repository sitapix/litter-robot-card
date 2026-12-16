import { assertConfig, assertPetConfig } from '@/config/validate';
import { expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function yamlBlocks(pages: Map<string, Document>) {
  const blocks: Record<string, string> = {};
  const seen = new Map<string, string>();
  for (const [path, document] of pages) {
    let section = path;
    for (const node of document.querySelectorAll(
      'article :is(h1,h2,h3,h4,h5,h6,pre)',
    )) {
      if (node.tagName !== 'PRE') {
        section = `${path}#${node.id}`;
        continue;
      }
      const language = node.closest('.highlight')?.classList;
      if (
        language?.contains('language-sh') ||
        language?.contains('language-text')
      )
        continue;
      expect(
        language?.contains('language-yaml'),
        `${section} needs a checked language`,
      ).toBe(true);
      const text = node.textContent.trim();
      const location = `${section} (example ${seen.size + 1})`;
      const summary = node.closest('details')?.querySelector('summary code');
      if (summary)
        expect(text.split('\n'), location).toContain(summary.textContent);
      expect(
        seen.get(text),
        `${location} duplicates an example. Link to its first use.`,
      ).toBeUndefined();
      seen.set(text, location);
      blocks[location] = text;
    }
  }
  return blocks;
}

// Core catches YAML coercions. The validators check ranges. TypeScript also
// catches misspelled top-level keys that a card must allow Home Assistant to add.
export function checkExamples(pages: Map<string, Document>) {
  const blocks = yamlBlocks(pages);
  const output = execFileSync(
    'uv',
    ['run', '--no-project', 'scripts/home-assistant.py', '--check-docs'],
    {
      input: JSON.stringify(blocks),
      encoding: 'utf8',
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    },
  );
  const cards = JSON.parse(output) as Record<string, { type: string }>;
  const source = [
    "import type { Config, PetConfig, GraphSectionConfig } from '@type/config';",
    "type Signature<T> = T extends boolean ? 'Boolean' : T extends string ? 'String' : T extends number ? 'Positive number' : T extends string[] ? 'List of strings' : T extends Config['robots'] ? 'List of robots' : 'Mapping';",
  ];
  // Read the rendered signatures too. An added or removed optional property
  // must fail even when none of the examples happens to use it.
  for (const [page, type] of Object.entries({
    OPTIONS: 'Pick<Config, keyof Config>',
    'PET-CARD': 'PetConfig',
    GRAPHS: 'GraphSectionConfig',
  })) {
    const path = `/configuration/${page}/`;
    const signatures = Object.fromEntries(
      Array.from(
        pages.get(path)!.querySelectorAll('article h3 > code'),
        (code) => [
          code.textContent,
          code.parentElement!.nextElementSibling?.textContent.split(' · ')[0],
        ],
      ),
    );
    source.push(
      `(${JSON.stringify(signatures)}) satisfies { [K in keyof ${type}]-?: Signature<NonNullable<${type}[K]>> }; // ${path}`,
    );
  }
  const starts = new Set<string>();
  for (const [location, card] of Object.entries(cards)) {
    const robot = card.type === 'custom:litter-robot-card';
    if (!robot)
      expect(card.type, location).toBe('custom:litter-robot-pet-card');
    if (location.startsWith(robot ? '/#' : '/PET-QUICK-START/#'))
      starts.add(card.type);
    expect(
      () => (robot ? assertConfig(card) : assertPetConfig(card)),
      location,
    ).not.toThrow();
    source.push(
      `(${JSON.stringify(card)}) satisfies ${robot ? 'Config' : 'PetConfig'} & {type:string}; // ${location}`,
    );
  }
  expect(starts.size, 'Each quick start needs a working card').toBe(2);
  mkdirSync('.cache', { recursive: true });
  const directory = mkdtempSync('.cache/docs-');
  try {
    writeFileSync(join(directory, 'examples.ts'), source.join('\n'));
    writeFileSync(
      join(directory, 'tsconfig.json'),
      JSON.stringify({
        extends: '../../tsconfig.json',
        include: ['examples.ts', '../../src/**/*.d.ts'],
      }),
    );
    const check = spawnSync('tsc', ['-p', directory, '--pretty', 'false'], {
      encoding: 'utf8',
    });
    if (check.error) throw check.error;
    if (check.status !== 0) {
      const diagnostics = check.stdout.replace(
        /^.*?(examples\.ts\((\d+),)/gm,
        (_, match, line) =>
          `${source[Number(line) - 1]?.split('// ').at(-1)}\n${match}`,
      );
      throw new Error(
        diagnostics || check.stderr || 'TypeScript did not finish',
      );
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
