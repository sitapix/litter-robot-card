# AGENTS.md - Tests

This is a Yarn project. Use `yarn`, not `npm`.

```bash
yarn pass           # format + typecheck + lint + test (run before shipping)
yarn test           # full suite
yarn test:coverage  # with NYC coverage
yarn test:watch     # watch mode
```

## Browser tests

`yarn e2e` builds the card and runs `e2e/*.spec.ts` in Chromium and WebKit through Playwright (`npx playwright install chromium webkit` once). They load `dist/litter-robot-card.js`, the file HACS installs, on a stand-in Home Assistant: `e2e/house.ts` is the robot and pets as data, and `e2e/card.ts` mounts the card and supplies plain `ha-card` and `state-display` elements. Use them for what the unit tests' simulated DOM cannot see: layout at each column width, container queries, dark theme, real clicks.

`e2e/demo.spec.ts` tests the demo page as `yarn demo` builds it into `site/demo/` (see below).

`yarn compat` builds and lints that file against the `browserslist` in `package.json`. It reads scripts only, and knows only some APIs, so a new CSS feature still needs checking by hand.

## Single Test Execution

To run a specific test file, prefer the repo's Mocha setup and test TypeScript config:

```bash
TS_NODE_PROJECT='./tsconfig.test.json' npx mocha test/path/to/specific.spec.ts
```

## Asset module stub

`.mocharc.json` requires `test/helpers/card-assets-stub.cjs` before ts-node. It swaps `src/cards/robot/assets.ts` for stand-in tables so `import.meta.url` never runs under the CommonJS test tsconfig. Only the URLs are stood in for (`img:lr5|black`, `ramp:lr4|white`, …); the code that picks one (`src/cards/robot/artwork.ts`) runs for real.

When adding a model, a color or a table to `assets.ts`, give the stub the same keys, and cover the choice in `test/cards/robot/artwork.spec.ts`.

## `yarn test` failing with `ERR_MODULE_NOT_FOUND`

If `yarn test` fails with an error like:

```text
Error: Cannot find package '@cards/...' imported from test/.../foo.spec.ts
code: 'ERR_MODULE_NOT_FOUND'
```

It is usually not a module-resolution problem. The path aliases (`@cards/*`, `@hass/*`, `@delegates/*`, and similar aliases) are configured in `tsconfig.json` and registered at runtime by the test setup.

The common cause is a TypeScript compilation error somewhere in the imported file or its transitive imports. `ts-node` can surface those as a misleading module-resolution error.

To diagnose, run:

```bash
npx tsc -p tsconfig.test.json --noEmit
```

Fix the type errors it reports, then rerun `yarn test`. Do not investigate path aliases, test config, or stash changes to compare against `main` until the typecheck is clean.

## Other Commands

- Format with `yarn format`.
- Build with `yarn build`.
- Check `CLAUDE.md` for repo-specific architecture, directory layout, and aliases.
