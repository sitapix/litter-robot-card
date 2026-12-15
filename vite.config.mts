import { defineConfig } from 'vitest/config';
import { litCss } from './scripts/css-literals.mts';

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  const watch = mode === 'development';

  return {
    root: demo ? 'demo' : '.',
    base: './',
    resolve: { tsconfigPaths: true },
    test: {
      include:
        mode === 'docs'
          ? ['test/docs/options.spec.ts', 'test/docs/site.check.ts']
          : ['test/**/*.spec.ts'],
      environment: 'jsdom',
      pool: 'vmThreads',
      setupFiles: ['test/setup.ts'],
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.ts'],
        reporter: ['lcov', 'text', 'text-summary'],
      },
    },
    plugins: [!watch && litCss(import.meta.dirname)],
    build: {
      outDir: demo ? '../site/demo' : 'dist',
      emptyOutDir: true,
      // Keep maps for local debugging and tests. Releases omit the maps.
      sourcemap: demo ? false : watch ? true : 'hidden',
      minify: !watch,
      manifest: !demo && !watch,
      // Lovelace loads the module directly. The editor's shared imports
      // are already on the page by the time it opens.
      modulePreload: demo,
      // Home Assistant loads the pictures beside the module. Library mode
      // would embed all of them in the JavaScript.
      assetsInlineLimit: 0,
      rolldownOptions: {
        ...(!demo && {
          input: 'src/index.ts',
          // Marketplace adds ?v and HACS adds ?hacstag to the entry URL. Importing it again without
          // that query would register the cards twice. Keep shared code in
          // its own module so the editor never imports the entry.
          preserveEntrySignatures: 'strict' as const,
        }),
        output: {
          entryFileNames: demo ? '[name].[hash].js' : 'litter-robot-card.js',
          // GitHub release attachments all land in the same directory.
          chunkFileNames: '[name].[hash].js',
          assetFileNames: '[name].[hash][extname]',
        },
      },
    },
  };
});
