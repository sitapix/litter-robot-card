# AGENTS.md - Vendored Home Assistant code

Copied or adapted Home Assistant frontend types, helpers, mixins and websocket glue. Imported elsewhere as `@hass/*`.

- Check [home-assistant/frontend](https://github.com/home-assistant/frontend) and [home-assistant-js-websocket](https://github.com/home-assistant/home-assistant-js-websocket) for upstream changes. See [LICENSE](./LICENSE) for the MIT notice.
- Keep types matching upstream Home Assistant shapes. When a new HA type or helper is needed, copy the smallest upstream surface here instead of inventing a parallel type.
- Use relative imports inside this folder. Do not import from `@cards/*`, `@delegates/*`, `@common/*`, `@html/*` or `@type/*` (enforced by ESLint).
- Tests live in `test/hass/`, mirroring this folder.
