# AGENTS.md - Common

This folder contains shared utilities used across cards, delegates, and helpers.

- Keep utilities generic enough to justify living in `src/common/`.
- Prefer pure, well-named functions with narrow inputs and outputs.
- Avoid importing card components from this folder to prevent dependency cycles.
- Add focused tests for sorting, filtering, mapping, or formatting changes.

## Words

Nothing the viewer reads is written in the code. It is a key in `src/translations/en.json`, read with `localize('key')` from `localize.ts` at the moment it is shown (never at module load: the language is set later, from `hass`). A table of wording holds keys typed `TranslationKey`, so a key English lacks does not compile.

- `localize(key, values?)` speaks the viewer's language and falls back to English. `{holes}` in a sentence are filled from `values`.
- `localizeIn(language, key)` answers only in that language. Use it where Home Assistant has its own translated wording to fall back on (the status line).
- The cards and editors call `setLanguage()` from `hass`; nothing else needs `hass` to find its words.
- Another language is a file beside `en.json` holding any part of its keys, plus one line in `LANGUAGES`. `test/common/localize.spec.ts` checks every file for unknown keys, lost `{holes}` and blanks.
- Config errors thrown from `setConfig` and the card picker's descriptions stay English: neither has a `hass` to read a language from.

## Notable utilities

- **`map-entities.ts`** — maps Whisker integration `translation_key` values onto `DutyReport` fields.
- **`stat-slots.ts`** — `resolveStatSlots(config, duty)`: the configured `stats` (or `DEFAULT_STATS`) the robot has an entity for, in order.
- **`litterrobot-status.ts`** — one descriptor per `status_code` (severity, sign, wording, cycle phase, advice) and the predicates read from it (`isLitterRobotSettled`, `canLitterRobotCycle`, …). A new code is one row here; components never compare status codes or colours themselves. `litterRobotEffectiveStatus()` is the one place that decides a robot is offline.
- **`robot-headline.ts`** — `robotHeadline(duty, states)`: the alerts, the robot's own line (offline / sleeping / status / none), its advice and help link, and whether the waste gauge's sign is already said. The card only renders it.
- **`litterrobot-help.ts`** — Whisker support article per status and robot family.
- **`robot-model.ts`** — `MODELS` (one row per model), `identifyModelKey()` / `detectModelKey()` from the device's model and serial, `pictureModel()` (the model the picture shows), `accessoryFamily()` and `hasGlobeMotion()`.
- **`level-severity.ts`** — the thresholds that make a litter or waste level a caution, warning or error.
- **`hopper-status.ts`** — hopper state → label and severity.
- **`shared-request.ts`** — `sharedRequest()`, so cards that show the same pets share one recorder read.
- **`pet-entities.ts`** — how a pet's weight / visits / photo entities are recognized, shared by the duty report and the pet card. `litterRobotEntities(hass)` returns the integration's entities, filtered once per `hass.entities` registry object; scan that, not the whole registry.
- **`frontend-hass.ts`** — `hassUrl()` and `formatTime()`, the one place that reads `hass` fields the vendored type does not declare.
- **`hass-changed.ts`** — `entitiesChanged(previous, hass, ids)`, the one test `HassElement` (and each card's `hass` setter) uses to ignore `hass` updates that touch none of its entities.
- **`day.ts`** — days in a time zone: `calendarDay()` (a sortable label), `startOfDay()` (the midnight it began, exact across clock changes) and `watchDay()`, the timer a view of "today" uses to notice midnight on a dashboard left open.
