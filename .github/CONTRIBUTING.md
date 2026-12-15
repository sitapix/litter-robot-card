# Contributing to Litter-Robot Card

For a bug, [check existing issues](https://github.com/sitapix/litter-robot-card/issues) and include your robot model, Home Assistant and card versions, browser or Companion app, and the smallest YAML that reproduces the problem. Describe what you expected and what happened. Remove private names, device IDs, tokens and hostnames from examples and screenshots.

For a larger change, open an issue first so we can agree on the behaviour. Follow the [code of conduct](CODE_OF_CONDUCT.md) and [report vulnerabilities privately](SECURITY.md).

## Run the demo

Use the Node.js range and pnpm version in [`package.json`](../package.json). From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm demo:dev
```

Open the URL Vite prints. The demo simulates Home Assistant, a robot and pets. Try a model, change a reading or run a cycle, then use **Get YAML** to see the resulting card configuration. You can work without a robot or Home Assistant server.

To test in your own Home Assistant, run `pnpm package` and follow the [manual installation guide](../docs/INSTALLATION.md#manual-installation) with `dist/release/litter-robot-card.zip`. Use `pnpm watch` for individual files as you work.

## Where to make a change

| If you’re changing                  | Start here                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| What the card says or does          | [Decisions and shared utilities](../src/common/)                                                                             |
| Which entities the card reads       | [Registry and recorder helpers](../src/delegates/)                                                                           |
| A setting or default                | [Config tables](../src/types/config.ts), [validation](../src/config/validate.ts) and [layout choices](../src/config/view.ts) |
| The robot card, pet card or editors | [Lit components](../src/cards/) and [layout rules](../src/cards/AGENTS.md#layout-rules-at-every-width)                       |
| A simulated model or reading        | [The demo household](../demo/house.ts)                                                                                       |
| A regression                        | [Unit tests](../test/) or [browser tests](../e2e/)                                                                           |

The [card design guide](../src/cards/AGENTS.md#look) covers appearance and accessibility. [GLOSSARY.md](GLOSSARY.md) explains the terms the code uses. Keep warnings readable without colour and test both light and dark themes.

### Styling a feature

Keep a component's CSS beside its Lit element. Each element has its own shadow root. Use inherited custom properties to share a value across that boundary.

| What changes                                             | Where it belongs                                                                                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Colours, text sizes, spacing, dividers and tap targets   | [Design tokens](../src/cards/components/design-tokens.ts)                                                                                     |
| Focus rings, press feedback and hit areas                | [Button styles](../src/cards/components/button-styles.ts)                                                                                     |
| Robot heading, photo and controls shared by both layouts | [Robot styles](../src/cards/robot/styles.ts)                                                                                                  |
| Arrangement of the face or expanded sections             | [Full](../src/cards/robot/full-styles.ts), [compact](../src/cards/robot/compact-styles.ts) or [details](../src/cards/robot/details-styles.ts) |
| Warning text and icons                                   | [Status chips](../src/cards/components/chip-styles.ts) and [inline symbols](../src/cards/components/control-symbol.ts)                        |
| Gauge wrapping and readings                              | [Level rows](../src/cards/components/toilet-levels/levels.ts) and [gauges](../src/cards/components/toilet-levels/styles.ts)                   |
| Demo controls and page layout                            | [Demo stylesheet imports](../demo/demo.css)                                                                                                   |

Let text wrap and size the layout from the card's column. When the arrangement needs to change, use a container query and the [shared widths](../src/cards/components/breakpoints.ts). Try the longest translated label, several warnings together and 125% text before adding a breakpoint.

Keep each layout decision in one place. Both faces render the same heading. Add a status through `statusLine()` and let the heading stack it. Optional rows such as advice or actions follow the readings in document order. Give a row a named grid area only when it needs to move or span other rows.

For a new gauge state, change `levelReading()` and style the meter's severity. The fill follows the severity even when a warning in the heading already explains the level and the gauge omits its icon.

Put spacing rules that apply across layouts in the [browser layout audit](../e2e/layout-audit.ts). For a particular combination, use [mount](../e2e/card.ts) with `states` for reported values or `missingStates` for sensors still waiting on a first reading. Check the space the text occupies and which control receives a tap. Run `pnpm e2e` to rebuild both the card and demo before testing.

Write readable CSS with comments. The [production transform](../scripts/css-literals.mts) removes optional whitespace and shortens private `--_lr-*` names across the cards and editors. Keep these names literal so the build can match declarations to uses. Public theme names stay intact. The transform skips templates with expressions inside strings or URLs.

Vite maps the edits back to the original TypeScript. If you change the transform, add a [fixture](../test/scripts/css-literals.spec.ts) and run `pnpm e2e` to check the built card and its [source maps](../e2e/source-maps.spec.ts).

## Checks

Run `pnpm pass` before opening a pull request. It uses [Biome](../biome.json) to format files, organise imports and lint the code. It also checks all four TypeScript projects and runs the unit tests.

| Command                                   | What it checks                                        |
| ----------------------------------------- | ----------------------------------------------------- |
| `pnpm format:check`                       | Formatting and import order without changing files    |
| `pnpm lint` / `pnpm lint:fix`             | Lint rules or their safe fixes                        |
| `pnpm test test/cards/robot/card.spec.ts` | One unit test file                                    |
| `pnpm test:watch`                         | Unit tests while you edit                             |
| `pnpm test:coverage`                      | All unit tests with V8 coverage                       |
| `pnpm compat && pnpm size`                | Production build, JavaScript features and bundle size |
| `pnpm package`                            | Compatibility, size, ZIP contents and loose files     |
| `pnpm e2e`                                | Packaged card and demo in Chromium and WebKit         |
| `pnpm test:ha`                            | Picker, editor and saved card in Home Assistant       |

Before the first browser run and after a Playwright upgrade, install the browsers with `pnpm exec playwright install chromium webkit`. Run the browser tests for every layout or CSS change. jsdom cannot measure layout. Failed browser tests save screenshots and traces in `e2e/results/`.

If text wraps only in CI, check which font Ubuntu uses with `fc-match system-ui`. To reproduce the layout in a Playwright container, install `fonts-dejavu-core` and check that the command reports DejaVu Sans. The card and demo both use the viewer’s system font.

With [uv](https://docs.astral.sh/uv/getting-started/installation/) installed, run `pnpm test:ha` after `pnpm package` or `pnpm e2e`. The test gives Marketplace the local release files to choose and extract. It uses the resulting resource URL in a temporary Home Assistant on `127.0.0.1:18330`, opens the picker and saves and reopens a pet card. It removes the test configuration and user on exit. Update the Core, frontend and Marketplace dependency pins together in [the test server](../scripts/home-assistant.py).

CI also validates HACS metadata. Pull requests and manual CI runs offer the tested ZIP as a download for seven days. The [size budget](../scripts/check-bundle-size.mjs) covers the entry module and all its static imports. Vite's manifest lists these separately from the editors and languages that load on demand. When startup size grows on purpose, explain why and update the budget in the same pull request.

## Dependencies

- Run `pnpm outdated --include-github-actions` to review available updates and `pnpm deps:update` to refresh packages and pnpm. Commit the manifest and lockfile together.
- Review lockfile changes and any new install scripts. Run `pnpm audit` and try a frozen install after updating.
- The `docs:build` script in [`package.json`](../package.json) pins Zensical. Update that version there and run `pnpm docs:build` to check the site.

## Translations

English is the source for every key in [src/translations](../src/translations/). To add a language, copy `en.json` to a file named for its language tag, such as `it.json` or `pt-BR.json`. Add a dynamic import such as `['it', () => import('../translations/it.json')]` to `LANGUAGES` in [localize.ts](../src/common/localize.ts).

Translate the keys you know and omit the rest so they fall back to English. Keep each `{placeholder}` intact, moving it where the sentence needs it. Keep Litter-Robot, LitterHopper and Whisker in their original form. Home Assistant supplies its own entity state translations.

Run `pnpm test` to check keys, placeholders and blank strings. Use the language picker in the demo to review the result.

## Documentation

Edit the guides in [docs/](../docs/) and the navigation in [zensical.toml](../zensical.toml).

Use a sentence for a simple state or setting. For an interactive example, set up the [demo](https://sitapix.github.io/litter-robot-card/demo/), copy the part of the address starting with `#` and append it to the relative link to `demo/index.html`. See [Layout and picture](../docs/configuration/LAYOUT.md) for examples.

The README and quick starts share the desktop and mobile card previews and the pet list in [docs/assets](../docs/assets/). Reuse those files or link to the guide that shows the feature. Add a screenshot only when readers need a visual comparison or help finding a control. Use WebP and remove images that have no links left.

When a preview would mislead readers, run `pnpm screenshots`. It builds the demo and refreshes both galleries, the pet list, the visual editor and the device controls. It writes only changed files. Small spacing or color changes can wait.

Install Playwright’s Chromium (`pnpm exec playwright install chromium`) and `cwebp` (`brew install webp` on macOS) once. The [capture script](../scripts/screenshots/render.mjs) uses a fixed date, the demo household and [local photos](../scripts/screenshots/photos/) credited in the [README](../README.md#acknowledgments). It needs no running server or Home Assistant instance. Gallery captions use From the Stars when installed and fall back to the system font.

The [finish comparison](../docs/configuration/EXAMPLES.md#robot-color) uses the card’s own pictures. [docs/robots](../docs/robots/) links to the AVIFs in [src/assets](../src/assets/). The [stylesheet](../docs/stylesheets/docs.css) crops those same pictures for the close-ups. Check the framing if the camera angle changes.

Zensical’s `llmstxt` plugin writes the guide index to `site/llms.txt`, a Markdown copy of each guide beside its HTML page and the combined text to `site/llms-full.txt`. Add each new page to both `nav` and `project.plugins.llmstxt.sections` in `zensical.toml`. Link to the demo’s `index.html` explicitly so the Markdown copies point to the working demo.

The card and demo build with pnpm alone. To preview the whole site, install [uv](https://docs.astral.sh/uv/getting-started/installation/). The `docs:build` script runs [Zensical](https://zensical.org/) with `uvx` in an isolated environment, then adds the demo to `site/demo/`.

```sh
pnpm docs:build
pnpm demo:serve
```

Open [the docs](http://127.0.0.1:8391/) or [the demo](http://127.0.0.1:8391/demo/). CI and the [Pages workflow](workflows/docs.yaml) run the same build. Pages publishes `site/` on changes to the relevant files on `main`.

- Put a quick start for each card first. Explain concepts in [Learn](../docs/FEATURES.md) and put tasks in Guides. Link each inline YAML key to its Reference heading.
- In Reference, give each setting a level-three heading with the key in backticks. Follow it with the type, defaults and choices in the same format as the surrounding entries. Link to a Learn heading from each entry. [The reference tests](../test/docs/options.spec.ts) compare these lines with the card settings, stats and theme inputs.
- Use a complete `yaml` block for each example. Link to it from other pages. For a short preview, use the expandable examples in [Options](../docs/configuration/OPTIONS.md#stats). Label shell commands `sh` and plain text `text`. The build parses the rendered YAML with the Home Assistant version used by `pnpm test:ha` and checks cards with their validators and TypeScript.
- Run `pnpm docs:urls` to build and record new pages and headings in [the URL list](../test/docs/urls.txt). Keep every old URL. For a renamed heading, put `<span id="old-heading"></span>` immediately above its replacement. For a moved page, keep its heading IDs at the destination. Leave an HTML redirect at the original path as shown below.
- Run `pnpm docs:check` to repeat the checks on an existing build. After editing a page, run `pnpm docs:build` to rebuild it first.

For example, if `docs/OLD.md` moves to `docs/NEW.md`, put this in `docs/OLD/index.html`. The script keeps bookmarked headings and the refresh takes readers without JavaScript to the new page.

```html
<script>
  location.replace("../NEW/" + location.search + location.hash);
</script>
<noscript><meta http-equiv="refresh" content="0; url=../NEW/" /></noscript>
```

## Pull requests

Branch from `main`, add a test for changed behaviour and update the relevant guide. Start commit subjects with a type, for example `fix: show the hopper below the robot status`. Include the checks you ran. For visible changes, share the demo settings or attach a screenshot to the pull request if it helps reviewers. Keep your branch rebased on `main` for a fast-forward merge.

After checks pass, a maintainer applies the `merge` label for a fast-forward merge, including for Dependabot updates. A push with GitHub’s workflow token [does not start push workflows](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow), so the merge workflow starts CI on `main`. It also starts a Pages build when the merge touches a path listed in [the Pages workflow](workflows/docs.yaml).

Contributions use the project’s [MIT license](../LICENSE).

## First publication

Set the public repository’s description, enable issues and add relevant topics such as `home-assistant`, `lovelace-custom-card`, `hacs` and `litter-robot`. Choose **GitHub Actions** under **Settings → Pages → Source** and run **Deploy Documentation** on `main`. Check the [demo](https://sitapix.github.io/litter-robot-card/demo/) and both links from the card picker.

The [Marketplace dashboard guide](https://contributors.home-assistant.io/marketplace/guides/dashboard/) calls the category `plugin`. Keep `filename` in [hacs.json](../hacs.json) set to the JavaScript resource. Marketplace looks for the ZIP with the same base name. The project distributes builds through releases, so a branch alone has no installable files.

Before the first published release, [HACS checks the default branch](https://www.hacs.xyz/docs/publish/plugin/) and reports a repository structure error because the build is absent. After publishing, check that the release includes `litter-robot-card.js` alongside the ZIP and rerun HACS validation.

Once a full release is available, test the custom repository link in the README. After HACS validation passes, follow the [catalog guide](https://contributors.home-assistant.io/marketplace/guides/catalog/) to request a listing in `hacs/default`. Marketplace and HACS share that catalog.

## Releasing

1. Check the [guides](../docs/index.md) against the current demo. Update any misleading previews. Set `version` in `package.json` to a new version. Merge the commit to `main` for a stable release. A prerelease can come from any branch.
2. Push a matching tag such as `0.12.0` or `0.12.0-beta.1`.
3. The [release workflow](workflows/release.yaml) checks the tag and tests one build in both browsers and Home Assistant. It attaches `litter-robot-card.zip` for Marketplace and manual installs, plus the same modules and pictures for older installers. It downloads the draft assets and compares them byte for byte with `dist/release/`.
4. Publish only after the workflow succeeds and the draft title matches the tag. If it still says **Unverified build**, inspect the failed step and resolve it before retrying. [Pull request labels](release.yml) group the notes. Review them for plain language, model-specific changes and any setup steps before publishing by hand.
