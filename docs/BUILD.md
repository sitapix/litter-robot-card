# Build and development

## Prerequisites

Download and extract the [source](https://github.com/sitapix/litter-robot-card/archive/refs/heads/main.zip) or clone the [repository](https://github.com/sitapix/litter-robot-card). Install Node.js 26 or later and the pnpm version in [`package.json`](https://github.com/sitapix/litter-robot-card/blob/main/package.json). From the repository root, install the dependencies.

```sh
pnpm install --frozen-lockfile
```

## Run the card locally

After [installing the dependencies](#prerequisites), start the demo.

```sh
pnpm demo:dev
```

Copy the Vite URL from your terminal into a browser. Try a cycle or simulate a fault, then select **Get YAML** to copy your card settings. You can run the demo without a robot or a Home Assistant server.

## Build for Home Assistant

[Install the dependencies](#prerequisites), then run this command from the repository root.

```sh
pnpm package
```

The command checks browser compatibility and bundle size, then creates `dist/release/litter-robot-card.zip`. Follow the [manual installation steps](INSTALLATION.md#manual-installation) to extract the ZIP and register `litter-robot-card.js`.

Use `pnpm build` for individual files in `dist/` or `pnpm watch` to rebuild as you edit. Run `pnpm package` for a fresh ZIP. Keep the source maps and build manifest on your machine.

To test a pull request from a contributor you trust, open its successful **CI** run in GitHub Actions. Download **litter-robot-card.zip** under **Artifacts** within seven days.

## Check a change

| To check                                 | Run                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Formatting, types, lint and unit tests   | `pnpm pass`                                                                                               |
| The packaged card in Chromium and WebKit | `pnpm exec playwright install chromium webkit` on first use or after a Playwright update, then `pnpm e2e` |
| The ZIP in a temporary Home Assistant    | `pnpm test:ha` after `pnpm package` or `pnpm e2e`                                                         |
| The guides and live demo                 | `pnpm docs:build`, then `pnpm demo:serve`                                                                 |

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) for the Home Assistant test and docs build. See the [contributor guide](https://github.com/sitapix/litter-robot-card/blob/main/.github/CONTRIBUTING.md) for translations, dependency updates and releases.
