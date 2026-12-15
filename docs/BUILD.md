# Build and development

## Run the card locally

Use the Node.js range and pnpm version in [`package.json`](https://github.com/sitapix/litter-robot-card/blob/main/package.json). From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm demo:dev
```

Open the URL printed by Vite. The demo simulates a robot and pets. Choose a model or a fault, try the controls, then select **Get YAML** to copy your settings.

## Build for Home Assistant

Run `pnpm package`. It builds the card, checks browser compatibility and bundle size, and writes **`dist/release/litter-robot-card.zip`**. Follow [manual installation](INSTALLATION.md#manual-installation) to extract the ZIP and register only `litter-robot-card.js`. The source maps and build manifest stay local.

For a pull request, open the successful **CI** run in GitHub Actions and download **litter-robot-card.zip** under **Artifacts**. These test builds expire after seven days. Only install builds from contributors you trust.

Use `pnpm build` or `pnpm watch` for the individual files in `dist/`. Run `pnpm package` again when you want a fresh ZIP.

## Check a change

Run `pnpm pass` for formatting, type checking, lint and unit tests. For browser tests, install Chromium and WebKit with `pnpm exec playwright install chromium webkit` and run `pnpm e2e`.

With [uv](https://docs.astral.sh/uv/getting-started/installation/) installed, run `pnpm test:ha` after `pnpm package` or `pnpm e2e` to try the ZIP in a temporary Home Assistant. To preview the documentation and demo together, run `pnpm docs:build`, then `pnpm demo:serve`.

The [contributor guide](https://github.com/sitapix/litter-robot-card/blob/main/.github/CONTRIBUTING.md) covers the Zensical documentation site, translations, dependency updates and releases.
