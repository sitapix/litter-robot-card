# AGENTS.md - Common

This folder contains shared utilities used across cards, delegates, and helpers.

- Keep utilities generic enough to justify living in `src/common/`.
- Prefer pure, well-named functions with narrow inputs and outputs.
- Avoid importing card components from this folder to prevent dependency cycles.
- Add focused tests for sorting, filtering, mapping, or formatting changes.

## Words

Every word the viewer reads is a key in `src/translations/en.json`, read with `localize('key')` from `localize.ts` at the moment it is shown (never at module load: the language is set later, from `hass`). A table of wording holds keys typed `TranslationKey`, so a key English lacks does not compile.

- `localize(key, values?)` speaks the viewer's language and falls back to English. `{holes}` in a sentence are filled from `values`.
- `localizeIn(language, key)` answers only in that language. Use it where Home Assistant has its own translated wording to fall back on (the status line).
- The cards and editors call `setLanguage()` from `hass`; English is available immediately. `watchTranslations()` tells connected views when the selected language has loaded.
- Another language is a file beside `en.json` holding any part of its keys, plus one dynamic import in `LANGUAGES`. `test/common/localize.spec.ts` checks every file for unknown keys, lost `{holes}` and blanks.
- Config errors thrown from `setConfig` and the card picker's descriptions stay English: neither has a `hass` to read a language from.

## Notable utilities

- **`action-reading.ts`** — `actionReading(kind, duty, states, phase)`: everything an action button says and does (its words, sign, busy and locked, whether it is the main button, what a screen reader hears, the captions it reserves room for, and the service a tap calls) from the robot's status and the button's own request. The button only draws it and times the hold. A new action is one row in its table.
- **`stat-slots.ts`** — `resolveStatSlots(config, duty)`: the configured `stats` the robot has an entity for, in order.
- **`litterrobot-status.ts`** — one descriptor per `status_code` (severity, sign, wording, cycle phase, advice) and the predicates read from it (`isLitterRobotSettled`, `canLitterRobotCycle`, …). A new code is one row here; components never compare status codes or colours themselves. `litterRobotEffectiveStatus()` is the one place that decides a robot is offline.
- **`status-line.ts`** — `statusLine(duty, hass, config)`: every chip the card's status line shows, in order (the hardware alerts, the robot's own line — offline with when it was last seen, sleeping, or its status — with the next step and help link under it, the hopper, and the reminder to clean), each with its entity, sign and words; plus the status to go by and whether the waste gauge's sign is already said. The card draws every chip the same way and decides none of them.
- **`litterrobot-help.ts`** — Whisker support article per status and robot family.
- **`robot-model.ts`** — `MODELS` (one row per model), `identifyModelKey()` / `detectModelKey()` from the device's model and serial. Which picture a robot gets is decided in `src/cards/robot/picture.ts`.
- **`level-reading.ts`** — `levelReading(kind, level, { word, tanks, cueSaid })`: everything a gauge says about one level (how far to fill it, its colour, its sign and the words with the number), from the thresholds that make a litter or waste level a caution, warning or error. The gauge only draws it. `formatLevelPercent()` shows the nearest whole percentage from 0% to 100% on gauges and stats.
- **`hopper-status.ts`** — hopper state → label and severity, and `hopperFitted(duty, states, before)`: whether the robot has a LitterHopper fitted, keeping what was last confirmed through a reading that settles nothing.
- **`shared-request.ts`** — `sharedRequest()`, so cards that show the same pets share one recorder read (through `RecorderRead`).
- **`pet-entities.ts`** — how a pet's weight / visits / photo entities are recognized, shared by the duty report and the pet card. `litterRobotEntities(hass)` returns the integration's entities, filtered once per `hass.entities` registry object; scan that list.
- **`frontend-hass.ts`** — resolves server paths, parses timestamps and formats dates and times for the viewer. It handles missing fields in the picker preview, demo and tests.
- **`hass-changed.ts`** — `entitiesChanged(previous, hass, ids)`, the one test `HassElement` (and each card's `CardReader`) uses to ignore `hass` updates that touch none of its entities. It also counts the wording (language, formats, the server's time zone) and the connection the recorder is read through.
- **`sheet-pull.ts`** — `SheetPull`, the controls sheet's pull-to-dismiss as plain numbers: when a press becomes a pull, where the sheet is drawn, whether it goes or springs back, and the click a pull ends with. `controls-sheet.ts` only wires events, reads geometry and runs the animations; `popover.ts` keeps the placement and the spring curves.
- **`week-cursor.ts`** — `WeekCursor`, the pet week charts' cursor as plain values: a pointer reduced to numbers (x, the tile's left and width, right to left or not), the days on the page, key names and page, range and calendar requests in; the page end, its length, the selected day and the previewed day out, as a `view` that keeps its identity until something changes. It also holds the slots both drawings and the hit test share (`slotAt()`, `slotMiddle()`, `slotStep()`). `pet-states/week.ts` only measures the tile, holds the pointer, moves focus and draws.
- **`day.ts`** — days in a time zone: `calendarDay()` (a sortable label), `startOfDay()` (the midnight it began, exact across clock changes) and `watchDay()`, the timer a view of "today" uses to notice midnight on a dashboard left open (through `RecorderRead`).
- **`device-controls.ts`** — `deviceControls(duty, states, actions)`: the settings a robot offers, grouped as its controls panel lists them, with the action buttons first when `actions` says the card's face hides them, or nothing when there is nothing to open. Entities registered for every robot (the night light, the filter, the schedule's days) count only while they report a state.
