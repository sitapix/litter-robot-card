# AGENTS.md

Project instructions for AI coding agents (Claude Code, Cursor, Codex, etc.). All agents working in this repo should read this file. For deeper architecture and conventions, see [CLAUDE.md](./CLAUDE.md).

## Before you change code

Read the **nearest** `AGENTS.md` before editing files in a subdirectory. Scoped guidance lives in:

| Path                                                       | Scope                                     |
| ---------------------------------------------------------- | ----------------------------------------- |
| [test/AGENTS.md](./test/AGENTS.md)                         | Mocha setup, test commands, asset stubs   |
| [src/cards/AGENTS.md](./src/cards/AGENTS.md)               | Lit card UI, editor, components           |
| [src/cards/mixins/AGENTS.md](./src/cards/mixins/AGENTS.md) | Shared card mixins                        |
| [src/delegates/AGENTS.md](./src/delegates/AGENTS.md)       | Business logic, retrievers, subscriptions |
| [src/hass/AGENTS.md](./src/hass/AGENTS.md)                 | Vendored Home Assistant frontend code     |
| [src/html/AGENTS.md](./src/html/AGENTS.md)                 | Lit template helpers                      |
| [src/common/AGENTS.md](./src/common/AGENTS.md)             | Cross-cutting utilities                   |
| [src/config/AGENTS.md](./src/config/AGENTS.md)             | Feature flags and config helpers          |
| [src/types/AGENTS.md](./src/types/AGENTS.md)               | TypeScript contracts                      |

When a change spans layers (e.g. config type + editor schema + card render), read every scoped file that touches those folders.

## Validation

Before shipping, run:

```bash
yarn pass
```

This runs format, typecheck, lint, and the full test suite. All steps must pass.

## Demo page

`demo/` is the live demo published beside the docs at `/demo/`: the card from `src/` on a house that exists only in the page. `house.ts` is the robot and pets as data (the browser tests use it too), `home.ts` makes a working Home Assistant of it (entity subscriptions, recorder answers, and services that run a cycle), `elements.ts` stands in for `ha-card`, `ha-icon` and `state-display`, and `main.ts` ties the form to both. `yarn demo:dev` serves it; `yarn demo` builds it into `site/demo/`, which the docs workflow does after `mkdocs build`. A new card option worth showing needs a control in `demo/index.html` and a line in `configOf`.

## Docs images (WebP)

Marketing/docs screenshots live under `assets/` and `docs/assets/`. Store them as **`.webp` only** (animated WebP for former GIFs). Do not add `.png` / `.gif` / `.jpg` there. Runtime card art under `src/assets/` is exempt (e.g. Whisker AVIF).

If you only have a PNG/GIF, run `./scripts/convert-docs-images.sh` from the repo root (needs `cwebp` / `gif2webp` from `brew install webp`).
