# AGENTS.md

Instructions for coding agents (Claude Code, Cursor, Codex and others) working in this repository.

## The project

Litter-Robot Card is a Home Assistant Lovelace card for one Litter-Robot (3, 4, 5, 5 Pro or Evo), plus a standalone pet card. It reads the entities of Home Assistant's official `litterrobot` (Whisker) integration. Given a `device_id`, it finds the robot's entities, its model artwork, the household's pets and any LitterHopper. Marketplace, HACS and manual installs put all the JavaScript modules and robot pictures in one directory. Register only `litter-robot-card.js` as a dashboard resource. The owner develops against a Litter-Robot 5.

Read these before you write code:

- [GLOSSARY.md](.github/GLOSSARY.md): the words for the domain and the main modules (duty report, card snapshot, status line, pending setting, …). Use them in code, comments, tests and docs. When a new module names a concept the glossary lacks, add it.
- The nearest scoped `AGENTS.md` (see [the table at the end](#scoped-guidance)) before you edit files in its folder. When a change spans layers (config type, editor, card), read each folder's file.

## Commands

Use `pnpm`, never `npm` or `yarn`. CI reads the Node.js version range and pinned pnpm version from `package.json`.

| Command                                  | What it does                                                                                   |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm pass`                              | Format, typecheck, lint and unit tests. Run it before you call work done.                      |
| `pnpm test`                              | All Vitest unit tests (`test/**/*.spec.ts`)                                                    |
| `pnpm test test/x.spec.ts`               | One test file                                                                                  |
| `pnpm test:watch` / `pnpm test:coverage` | Watch mode / V8 coverage (CI runs coverage)                                                    |
| `pnpm typecheck`                         | `tsc` over `src`, `test`, `e2e` and `demo`, one tsconfig each                                  |
| `pnpm format` / `pnpm format:check`      | Biome formats files and organises imports. The check leaves files untouched.                   |
| `pnpm lint` / `pnpm lint:fix`            | Run Biome's linter or apply its safe fixes                                                     |
| `pnpm build` / `pnpm watch`              | Vite build of `dist/litter-robot-card.js`                                                      |
| `pnpm package`                           | Checks compatibility and size, then builds and verifies `dist/release/litter-robot-card.zip`   |
| `pnpm e2e`                               | Packages the card and runs a short set of Chromium checks                                      |
| `pnpm test:ha`                           | Tests that ZIP in a temporary Home Assistant using uv after `pnpm package` or `pnpm e2e`       |
| `pnpm compat`                            | Build and check JavaScript features against `browserslist` in `package.json` with ES Check     |
| `pnpm size`                              | Checks the built bundle against its budget in `scripts/check-bundle-size.mjs` (build it first) |
| `pnpm docs:build`                        | Builds the docs and demo, then checks examples, entries, links and published URLs              |
| `pnpm screenshots`                       | Rebuilds the demo and refreshes the five shared WebP previews in `docs/assets/`                |
| `pnpm demo:dev`                          | Serves the demo page with live reload                                                          |
| `pnpm deps:update`                       | Updates dependencies to their latest releases                                                  |

Use Vitest for card behaviour, configuration and demo settings. Run `pnpm e2e` after layout or CSS changes because jsdom cannot measure layout. Install Chromium with `pnpm exec playwright install chromium` before the first browser run and after Playwright updates.

CI (`.github/workflows/ci.yaml`) runs `pnpm exec biome ci .` for formatting, import order and lint rules, followed by `typecheck` and `test:coverage`. A separate job runs `pnpm package`. Releases and manual CI runs with browser tests enabled use `pnpm e2e` (including `pnpm package`) followed by `pnpm test:ha`. The [Documentation workflow](.github/workflows/docs.yaml) builds and checks the site when its inputs change and publishes it from `main`.

Vitest runs TypeScript without checking types. `pnpm typecheck` checks them. See [test/AGENTS.md](./test/AGENTS.md) for the test setup.

Declare packages in `package.json` before importing them. Review any new dependency that requests permission to run install scripts.

## How the card works

`src/index.ts` registers `litter-robot-card` and `litter-robot-pet-card` and adds both to `window.customCards`. Each card’s `getConfigElement()` loads `src/cards/editors/editors.ts` on demand, which registers both editors. All four use `customElements.define`.

### Reading Home Assistant

Home Assistant hands a card a new `hass` object whenever anything in the house changes, and a new config whenever its YAML does. Each card passes both straight to its `CardReader` (`src/cards/components/card-reader.ts`) and draws from `reader.snapshot`. The reader:

1. Sets the language from the viewer's (`setLanguage()`).
2. Works out the card snapshot again when the config changed, or when `makeupChanged()` says the registries did: `robotSnapshot()` / `petSnapshot()` in `src/delegates/utils/card-snapshot.ts`. A robot card's snapshot holds a robot reading for each of its robots (the duty report from `scoopDroppings()`, the robot's name, settings and stats), the pets (`herdKitties()`), each graph's plotted sensors, and `watched`, every entity any part of the card reads. A card of one robot has one reading. Each part that did not change keeps its identity, so nothing redraws for it.
3. Asks the card to redraw only for news: a new snapshot, a new language, or a change to one of the `watched` entities (`entitiesChanged()`).

Handing a card the same `hass` object again does not rebuild anything. A test that swaps a stub must hand the card a `hass` whose registries changed, as Home Assistant does.

Sub-components extend `HassElement` (`src/cards/components/hass-element.ts`). Each names its own entities in `watched` and skips updates that touch none of them. A draw that a controller asks for with a bare `requestUpdate()` is never skipped. A part receives a new `hass` only when its card redraws, so any entity a part reads must also be in the snapshot's `watched`. Leave one out and the part goes stale.

The duty report holds entity ids, never states. Parts read live states from `hass`.

### Deciding and drawing

Decisions are pure functions. Components draw what those functions return and decide nothing themselves. To make the card say or do something new, change the function, not the component:

| Question                                                                | Decided in                                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------- |
| What each `status_code` means: severity, wording, advice, can it cycle  | `src/common/litterrobot-status.ts`, one row per code             |
| Which chips sit under the title (alerts, status, hopper, reminder)      | `statusLine()` in `src/common/status-line.ts`                    |
| What an action button says, whether a tap runs, which button leads      | `actionReading()` in `src/common/action-reading.ts`              |
| What a level gauge shows                                                | `levelReading()` in `src/common/level-reading.ts`                |
| Which settings the ⋯ controls panel lists                               | `deviceControls()` in `src/common/device-controls.ts`            |
| Which model a device is                                                 | `src/common/robot-model.ts`                                      |
| Whether a LitterHopper is fitted, through a reading that drops out      | `hopperFitted()` in `src/common/hopper-status.ts`                |
| Which photo a robot gets                                                | `robotPicture()` in `src/cards/robot/picture.ts`                 |
| What a config comes to for its layout; which settings the editor offers | `viewOf()` / `offeredSettings()` in `src/config/view.ts`         |
| Which settings each robot of a grouped card is offered                  | `offeredRobotSettings()` in `src/config/view.ts`                 |
| What the activity panel holds, its heading and how it opens             | `activityReading()` in `src/delegates/utils/activity-reading.ts` |

Components never compare status codes or pick colours on their own.

### Talking to the robot

Controls go through reactive controllers in `src/cards/components/`:

- `PendingSetting` for a setting: it shows the new value at once, sends it once it has rested, and keeps it on show until the robot reports it. `SettingLine` makes settings for one device wait their turn.
- `SentRequest` for an action button (start a cycle, reset the drawer).
- `RecorderRead` for recorder history (today's visits, a pet's week), with its views in `src/delegates/utils/recorder-views.ts`.

Do not hand-roll timers, optimistic values or shared request keys in an element.

### Config

`src/types/config.ts` is a set of tables: one-of-a-list settings (`CONFIG_CHOICES`, `CONFIG_DEFAULTS`), on/off settings (`CONFIG_SWITCHES`), stats, and the `weight` / `visits` graph sections. The cards read a setting with `choiceOf()` or `switchOf()` from `src/config/choice.ts` and never restate its default. `setConfig` calls `assertConfig()` (`src/config/validate.ts`) first, and both editors and the demo use `dropDefaults()` in `src/config/normalize.ts` to remove defaults from settings and graph sections on save.

To add a setting or a robot model, follow the recipe in [src/types/AGENTS.md](./src/types/AGENTS.md). Most steps fail the build or a test until they are done.

### Words

Every string the viewer reads is a key in `src/translations/en.json`, read with `localize()` when it is drawn. Never call it at module load: the language arrives later, with `hass`. English ships with the cards. `de`, `es`, `fr` and `nl` load on demand and may hold any subset of the keys. `LocalizedElement` redraws each view when its translation arrives. Product names (Litter-Robot, LitterHopper, Whisker) are not translated. Config errors and the card picker's descriptions stay in English, since neither has a `hass` to read a language from. [CONTRIBUTING.md](.github/CONTRIBUTING.md#translations) covers adding a language.

## Layers and aliases

| Folder           | Alias          | Holds                                                                              | Must not import                      |
| ---------------- | -------------- | ---------------------------------------------------------------------------------- | ------------------------------------ |
| `src/cards/`     | `@cards/*`     | Lit cards, editors and components                                                  |                                      |
| `src/delegates/` | `@delegates/*` | Reading the registries: duty report, pets, snapshots, graph config, recorder views | `@cards/*` (Biome)                   |
| `src/common/`    | `@common/*`    | Pure decisions and shared utilities                                                | `@cards/*` (Biome)                   |
| `src/config/`    | `@/config/*`   | `choiceOf`, validation, `viewOf`, `dropDefaults`                                   |                                      |
| `src/types/`     | `@type/*`      | Config and report contracts, no runtime side effects                               |                                      |
| `src/hass/`      | `@hass/*`      | Vendored Home Assistant frontend types and helpers                                 | Anything outside `src/hass/` (Biome) |

- The alias is `@type/*`, not `@types/*`.
- Before writing a Home Assistant type, look in `src/hass/`. If it is missing, copy the smallest upstream piece there.

## Tests

- Unit tests use Vitest and mirror `src/` under `test/`. Component tests use `@open-wc/testing-helpers` with jsdom.
- The picture tests load the real AVIF URLs from `src/cards/robot/assets.ts` and check that every model, colour and supported hopper combination has a distinct file.
- `demo/house.ts` is the robots and pets as data. The snapshot tests, the browser tests and the demo all build from `house()`. Use it before you write a new fixture: `house({ count: 2 })` for the sample robots, or `house({ robots: [{}, { states: { status_code: 'ccp' } }] })` to set one robot's states by translation key.
- `test/docs/options.spec.ts` checks the Reference headings, choices and defaults for both cards, graphs, stats and themes. `pnpm docs:build` also checks the rendered pages. Use `pnpm docs:urls` to record new URLs and keep old heading IDs as aliases. `test/common/localize.spec.ts` checks every translation file for unknown keys, lost `{holes}` and blank strings.
- Browser tests in `e2e/` load the modules extracted into `dist/release/` on a stand-in Home Assistant (`e2e/card.ts`). Keep them focused on loading the package, clicks, keyboard focus and representative widths for the full, compact and pet cards. See the [layout rules](./src/cards/AGENTS.md#layout-rules-at-every-width).

## Demo page

`demo/` is the live demo, published with the docs at `/demo/`. It runs the card from `src/` against a Home Assistant that exists only in the page:

- `house.ts` is the household as data: `housePets()`, one `houseRobot()` per robot, and `house()`, which puts them together. Its `robots` option lists the robots, each with its own number, model, hopper and states.
- `home.ts` makes that household live. `Home` owns the pets, the recorder answers and the one `hass` that holds every robot’s devices, entities and states. Each robot has a `RobotSimulator` for its cycle steps, timers and services such as starting a cycle. No robot is special: `home.device(id)` finds any of them.
- `elements.ts` stands in for `ha-card`, `ha-icon` and `state-display`.
- `draft.ts` is the demo draft: one plain value holding the card shown, what every preview shares, each card's own settings and each preview robot's values. Its pure functions apply an edit (`edit()`), add, move, remove or select a robot row, settle the draft (`settle()`), describe the household (`houseOptions()`) and turn the draft into a shared link and back (`linkOf()`, `fromLink()`). `FIELDS` lists every field of the form with its choices and starting value. Nothing in it touches the page, so test it without mounting one.
- `main.ts` connects page events to the draft and the preview. `form.ts` builds the controls, shows the current draft in them (`show()`) and reports each edit to it (`report()`). `fields.ts` updates the controls' choices, visibility and hints.
- `settings.ts` works out a draft's demo settings and config once per edit. `preview.ts` applies them to the simulated household and the card.
- `links.ts` puts the draft's shared link in the address and restores the draft from it. `robot-list.ts` draws the grouped card's robot rows. `yaml.ts` exports the preview config and `theme.ts` supplies the accent colors.

Read a value with `held(draft, name)` and never from an input. It gives the selected robot row's value on a grouped card, the shown card's own value for a setting and the shared value otherwise.

An option appears in the demo once `demo/index.html` has a control named after its key, valued as the YAML has it, and `FIELDS` in `demo/draft.ts` lists it (with `SETTINGS` for a card setting). `test/demo/form.spec.ts` fails until the two agree. `offeredSettings()` decides when the demo shows it. `pnpm demo:dev` serves the page, and `pnpm demo` builds it into `site/demo/`, which the docs workflow publishes alongside the guides. `pnpm docs:build` uses `uvx` to run [Zensical](zensical.toml) on `docs/` before building the demo. The [contributor guide](.github/CONTRIBUTING.md#documentation) covers setup.

## Rules that are easy to miss

- **Keep personal tools local.** Use `.git/info/exclude` for local caches, assistant settings and generated artwork drafts. Keep shared build, test and preview outputs in `.gitignore`. Check `git status` after adding files.
- **Reuse previews.** Explain simple states in words and link to demo presets for settings. Share existing images between the README and the guides. Run `pnpm screenshots` when a preview would mislead readers. See the [contributor guide](.github/CONTRIBUTING.md#documentation).
- **Docs images are WebP.** Images under `assets/` and `docs/assets/` must be `.webp` (animated WebP for former GIFs). Convert with `./scripts/convert-docs-images.sh`, which needs `brew install webp`. Card artwork under `src/assets/` is exempt.
- **Asset URLs must be literals.** In `src/cards/robot/assets.ts`, use a literal path in each `new URL('…', import.meta.url)` so Vite can hash the picture and resolve it relative to the module. Keep each AVIF beside `dist/litter-robot-card.js` for HACS.
- **The bundle has a size budget.** If the bundle is meant to grow, raise the budget in `scripts/check-bundle-size.mjs` in the same change.
- **Only the version ships from `package.json`.** Keep the named `version` import in `src/index.ts` so Vite can drop the rest of the manifest.
- **A production build tidies the styles.** Before TypeScript compilation, `scripts/css-literals.mts` removes comments and optional whitespace from Lit `css` templates and shortens private `--_lr-*` properties consistently across the cards and editors. Vite tracks each edit in the card's source maps. Public theme names and `html` templates stay intact. `pnpm watch` and `pnpm demo:dev` skip this step.
- **Keep the cards consistent.** Use the same type, spacing and press feedback across both cards and their editors. Design tokens live in `src/cards/components/design-tokens.ts`, and press feedback and focus rings in `button-styles.ts`. Tap targets are 44px, and logical properties keep rows correct in right-to-left languages.
- **Hue alone never tells two states apart.** Pair colour with lightness, an icon or text. Per-pet colours come from the Okabe–Ito palette, by the pet's place in the list.
- **Naming.** "Whisker" means the company, its app or the Home Assistant integration. The card, its elements, theme variables and files are `litter-robot-*`.
- **No compatibility layers.** The redesigned card has not been released, so no dashboard depends on its options yet. Rename or remove options on their merits. Do not add aliases, migrations or shims for older Home Assistant versions.
- **Plain prose.** Comments, docs and UI text are plain and concrete, in the glossary's words.

## Commits and releases

- Commit subjects start with a type and say the change in plain words, for example `feat: translate the card into German, French, Dutch and Spanish`, `refactor: …` or `chore: …`.
- Pull requests merge by fast-forward only, so keep a branch rebased on `main`.
- Release notes are grouped by pull request label (`.github/release.yml`): `breaking`, `enhancement` / `feature`, `bug` / `fix`, `documentation`, `dependencies`.
- A release starts from a tag that matches `version` in `package.json`. The steps are in [CONTRIBUTING.md](.github/CONTRIBUTING.md#releasing).

## Scoped guidance

| File                                                 | Covers                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [src/cards/AGENTS.md](./src/cards/AGENTS.md)         | Visual design, layout rules at every width, components, controllers and robot artwork |
| [src/common/AGENTS.md](./src/common/AGENTS.md)       | Localisation, and what each shared utility decides                                    |
| [src/delegates/AGENTS.md](./src/delegates/AGENTS.md) | Duty report, pets, card snapshot, recorder views, graph config                        |
| [src/types/AGENTS.md](./src/types/AGENTS.md)         | Config contracts; recipes for adding a setting and a robot model                      |
| [src/hass/AGENTS.md](./src/hass/AGENTS.md)           | Where the vendored Home Assistant code comes from and how to extend it                |
| [test/AGENTS.md](./test/AGENTS.md)                   | Vitest setup, browser tests and robot pictures                                        |
