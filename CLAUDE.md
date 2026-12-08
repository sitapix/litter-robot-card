# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> Cross-agent instructions and the rule for diagnosing `yarn test` failures live in [AGENTS.md](./AGENTS.md) and per-folder `AGENTS.md` files (`test/`, `src/cards/` (+ `mixins/`), `src/delegates/`, `src/html/`, `src/common/`, `src/config/`, `src/types/`). Read the nearest one before editing files in a subdirectory.

## Project

**Litter-Robot Card** is a Home Assistant custom Lovelace card that surfaces Litter-Robot status and controls. It depends on the official Home Assistant `litterrobot` integration and is configured with a `device_id` plus optional `title`, `color`, `footer`, and `features`. Supports LR3, LR4, LR5, LR5 Pro, and Litter-Robot Evo artwork (auto-detected from device serial/model). Developed and tested against a Litter-Robot 5 (LR5).

The bundled output is a single ES module at `dist/litter-robot-card.js`, intended to be loaded as a Lovelace resource.

## Package Manager

Yarn project — use `yarn`, not `npm`.

## Commands

Scripts are defined in `package.json`. Run `yarn pass` (format + typecheck + lint + test) before shipping.

### Single test

```bash
TS_NODE_PROJECT='./tsconfig.test.json' npx mocha test/path/to/specific.spec.ts
```

### Diagnosing `yarn test` ERR_MODULE_NOT_FOUND

If `yarn test` reports `Cannot find package '@cards/...'` (or any `@*` alias) with `ERR_MODULE_NOT_FOUND`, it is almost never a path-alias / `tsconfig-paths` issue — those aliases are wired through `tsconfig.json` and registered at runtime by the Mocha setup. The real cause is usually a TypeScript compile error in the imported file or one of its transitive imports, which `ts-node` surfaces as a misleading module-resolution failure.

Diagnose with:

```bash
npx tsc -p tsconfig.test.json --noEmit
```

Fix the type errors first, then rerun `yarn test`. Do not investigate path aliases or test config until the typecheck is clean.

## Layering rules

- Cards call into `src/delegates/`; delegates do not import from `src/cards/`.
- `src/common/` must not import from `src/cards/` (avoid cycles).
- `src/html/` helpers only return Lit templates: no side effects, no business logic.
- Reuse HASS types from `src/hass/` (`@hass/*`, vendored Home Assistant frontend code) instead of duplicating them.
- `src/hass/` must not import from the rest of the card.
