# AGENTS.md - Tests

This is a pnpm project. Use `pnpm`, never `npm` or `yarn`.

```bash
pnpm pass                           # format + typecheck + lint + test (run before shipping)
pnpm test                           # full suite
pnpm test test/path/x.spec.ts       # one file
pnpm test:coverage                  # with V8 coverage, as CI runs it
pnpm test:watch                     # watch mode
```

## How the tests run

[Vite’s config](../vite.config.mts) limits Vitest to `test/**/*.spec.ts` and collects V8 coverage for `src/**/*.ts`. Run `pnpm typecheck` to check the tests with [test/tsconfig.json](tsconfig.json). It inherits the path aliases from the root [tsconfig.json](../tsconfig.json).

Import the test functions, `expect` and `vi` from `vitest`. Use `vi.fn()` for callbacks and `vi.spyOn()` to observe existing methods. Vitest restores spies before each test. Pair `vi.useFakeTimers()` with `vi.useRealTimers()` in `afterEach` or `finally`.

Tests run in jsdom by default. [test/setup.ts](setup.ts) cleans up the fixtures created by `@open-wc/testing-helpers` after each test.

Give the card the Home Assistant data it would read. [test/helpers/registries.ts](helpers/registries.ts) registers robots and pets under entity IDs a test chooses. [demo/house.ts](../demo/house.ts) provides a whole household.

## Browser tests

`pnpm e2e` packages the card and runs `e2e/*.spec.ts` in Chromium. Install it with `pnpm exec playwright install chromium` before the first run and after Playwright updates. `e2e/card.ts` mounts the extracted ZIP on a stand-in Home Assistant using `demo/house.ts`.

Keep browser tests small. Check that the package loads, the cards fit representative columns and clicks and keyboard navigation work. Test combinations of settings and readings in Vitest. The demo's shared links and YAML are covered in `test/demo/main.spec.ts`.

`pnpm test:ha` runs `e2e/home-assistant.ts` in Chromium against a disposable Home Assistant. Install uv and build the ZIP with `pnpm package` or `pnpm e2e` first. Keep `reuseExistingServer` off so the test can only create its user on the temporary server.

`pnpm compat` builds the card and runs ES Check on every `.js` module in `dist/`. It checks JavaScript syntax and built-ins against the `browserslist` in `package.json`. Check support for new DOM APIs and CSS features separately.

## Robot pictures

[The picture tests](cards/robot/picture.spec.ts) use `@vitest-environment node` so the AVIF paths in [assets.ts](../src/cards/robot/assets.ts) resolve to local file URLs. They check the files on disk and the choices made by `robotPicture()`.

## Other Commands

- Format with `pnpm format`.
- Build with `pnpm build`.
- See the root [AGENTS.md](../AGENTS.md) for the architecture, layers and aliases.
