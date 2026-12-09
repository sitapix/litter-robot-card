# AGENTS.md - Types

This folder contains TypeScript contracts for configs, entities, locale data, and Home Assistant-facing shapes.

- Keep exported types stable when they represent user config or public card APIs.
- Prefer specific types over broad `any` or unstructured records.
- Reuse Home Assistant types from `hass` (`@hass/*`) rather than duplicating incompatible shapes.
- Keep type-only modules free of runtime side effects.

## Key contracts

- **`config.ts`** — public card config (`Config`, `PetConfig`): `device_id`, optional `title` and `cleaning_entity`, one-of-a-list settings (`CONFIG_CHOICES`, defaults in `CONFIG_DEFAULTS`), on/off settings (`CONFIG_SWITCHES`, with their defaults), `stats` (`StatItem[]`, default `DEFAULT_STATS`), and the shared `GraphSectionConfig` for `weight` / `visits` (`GRAPH_PRESENTATIONS`, defaults in `GRAPH_DEFAULTS`). Read a choice with `choiceOf` and a switch with `switchOf` (`src/config/choice.ts`); `dropDefaults` strips both on save.
- **`types.ts`** — `DutyReport`, the resolved robot entity snapshot passed to the card. Includes `model` and `serial_number` from the device registry for robot artwork selection. `PetReport` is the equivalent snapshot for one pet, used by both cards.
- **`assets.d.ts`** — Parcel asset module declarations. Entity and Lovelace shapes come from `@hass/*`.

## Adding a setting that is one choice from a list

Most of this is enforced: the build or a test fails until each step is done.

1. In `config.ts`, add the tuple and its type, the `Config` field, and a line each in `CONFIG_CHOICES` and `CONFIG_DEFAULTS`. Validation follows from the table.
2. In `src/translations/en.json`, name the setting (`editor.<setting>`) and each choice (`editor.<setting>.<choice>`). `src/cards/editors/choice-fields.ts` fails to compile until English has them.
3. Place the field in the editor with `choiceSchema('your_key')` in `src/cards/robot/editor.ts`, and fill its form value with `choiceOf` where the field is shown. Saving strips the default by itself.
4. Read it in the card with `choiceOf(config, 'your_key')` from `src/config/choice.ts`; never repeat the default.
5. If its `auto` depends on the layout, decide it in `viewOf()` (`src/config/view.ts`), not in the card or the editor.
6. Document it in `docs/configuration/OPTIONS.md` (`test/docs/options.spec.ts` fails until the key and every choice are named).

Adding a choice to an existing setting is step 1's tuple, step 2's name and step 6's docs. An on/off setting is a line in `CONFIG_SWITCHES` instead, read with `switchOf`.

## Adding a robot model

1. Add its key to `MODEL_KEYS` in `config.ts`. The artwork setting, the editor and the demo lists follow.
2. Describe it in `MODELS` in `src/common/robot-model.ts` (name, family, whether it has accessory artwork or the cleaning clip), and teach `identifyModelKey` its serial prefix and model name.
3. Add its pictures to `ROBOT_IMAGES` in `src/cards/robot/assets.ts`, and a stand-in to `MODELS` in `demo/house.ts`. All three are compile errors until done.
4. If it takes a ramp, add the ramp's pictures and the drawing's `viewBox` to `RAMP_ART` in the same file; the photo's place over the ramp follows from it. Which picture a robot gets is decided in `src/cards/robot/artwork.ts`, and the test stand-in (`test/helpers/card-assets-stub.cjs`) needs the new keys too.
