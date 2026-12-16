# AGENTS.md - Types

This folder contains TypeScript contracts for configs, entities, locale data, and Home Assistant-facing shapes.

- Keep exported types stable when they represent user config or public card APIs.
- Prefer specific types over broad `any` or unstructured records.
- Reuse Home Assistant types from `hass` (`@hass/*`).
- Keep type-only modules free of runtime side effects.

## Key contracts

- **`config.ts`** — public card config (`Config`, `PetConfig`): `device_id`, optional `title` and `cleaning_entity`, one-of-a-list settings (`CONFIG_CHOICES`, defaults in `CONFIG_DEFAULTS`), on/off settings (`CONFIG_SWITCHES`, with their defaults), `stats` (`StatItem[]`, empty by default), and the shared `GraphSectionConfig` for `weight` / `visits` (`GRAPH_PRESENTATIONS`, defaults in `GRAPH_DEFAULTS`). Read a choice with `choiceOf` and a switch with `switchOf` (`src/config/choice.ts`). `dropDefaults` in `src/config/normalize.ts` removes default choices, switches and graph values on save, along with empty stats and graph sections.
- **`types.ts`** — `DutyReport`, the resolved robot entity snapshot passed to the card. Includes `model` and `serial_number` from the device registry for robot artwork selection. `PetReport` is the equivalent snapshot for one pet, used by both cards.

## Adding a setting that is one choice from a list

Most of this is enforced: the build or a test fails until each step is done.

1. In `config.ts`, add the tuple and a line each in `CONFIG_CHOICES` and `CONFIG_DEFAULTS`. The optional `Config` field, its value type and validation follow from the table.
2. In `src/translations/en.json`, name the setting (`editor.<setting>`) and each choice (`editor.<setting>.<choice>`). `src/cards/editors/choice-fields.ts` fails to compile until English has them.
3. Say when it changes what the card draws with a line in `offeredSettings()` (`src/config/view.ts`); its place in that list is its place in the editor. Give it a section in `SECTION_OF` (`src/cards/robot/editor.ts`), which fails to compile until it has one. The editor builds its field (a select for a choice, a switch for an on/off setting), shows it only while it is offered, and saving strips the default by itself. The demo offers it by the same rule once `demo/index.html` has a control named after the key, valued as the YAML has it, and `FIELDS` and `SETTINGS` in `demo/draft.ts` list it; `test/demo/form.spec.ts` fails until they agree.
4. Read it in the card with `choiceOf(config, 'your_key')` from `src/config/choice.ts`; never repeat the default.
5. If its default depends on the layout, give compact's in `COMPACT_DEFAULTS` (`config.ts`); `choiceOf`, `switchOf` and `dropDefaults` read it, and the editor lets such a setting follow a new layout while it is unset. Do not add an `auto` choice for this: `auto` is only for a choice the device decides (`artwork`, `hopper_artwork`). What a layout draws in place of a choice (compact's thumbnail for `large`) is decided in `viewOf()` (`src/config/view.ts`), where the card and the editor both read it.
6. Give it an entry in `docs/configuration/OPTIONS.md` with its type, layout defaults, choices and a Learn link. Run `pnpm docs:urls` to check the site and record the new heading.

A setting that belongs to one robot rather than the card (its name, its picture choices, its reminder) is also listed in `ROBOT_CHOICES` or `ROBOT_TEXTS` in `config.ts`. `ROBOT_SETTINGS` gives the order, validation and `dropDefaults` follow from those tables, and `offeredRobotSettings()` in `src/config/view.ts` says when a robot is offered it. `AllRobotSettingsListed` fails to compile while a field of `RobotConfig` is in neither table.

Adding a choice to an existing setting is step 1's tuple, step 2's name and step 6's docs. For an on/off setting, add a boolean field to the card config and its default to `CONFIG_SWITCHES`. Read it with `switchOf`.

## Adding a robot model

1. Add its key to `MODEL_KEYS` in `config.ts`. The artwork setting, the editor and the demo lists follow.
2. Describe it in `MODELS` in `src/common/robot-model.ts` (name, family, whether it has accessory artwork), and teach `identifyModelKey` its serial prefix and model name.
3. Add its pictures to `ROBOT_IMAGES` in `src/cards/robot/assets.ts` and a stand-in to `MODELS` in `demo/house.ts`. For a model with LitterHopper artwork, add the fitted pictures to `FITTED_IMAGES` too.
4. Cover model detection and picture selection in `test/cards/robot/picture.spec.ts`. The tests read the AVIF files in `src/assets/`.
5. Add both finishes to the [robot color comparison](../../docs/configuration/EXAMPLES.md#robot-color). In `docs/robots/`, symlink each `<model>-<color>.avif` to the matching picture in `ROBOT_IMAGES`. Run `pnpm docs:build` to check the published pictures.
