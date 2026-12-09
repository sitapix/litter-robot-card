# AGENTS.md - Types

This folder contains TypeScript contracts for configs, entities, locale data, and Home Assistant-facing shapes.

- Keep exported types stable when they represent user config or public card APIs.
- Prefer specific types over broad `any` or unstructured records.
- Reuse Home Assistant types from `hass` (`@hass/*`) rather than duplicating incompatible shapes.
- Keep type-only modules free of runtime side effects.

## Key contracts

- **`config.ts`** — public card config: `device_id`, optional `title`, `color` (`RobotColor`), `footer` (`FooterItem[]`), `features`, and shared `GraphSectionConfig` for `chonk` / `visits`. Defaults live here (`CONFIG_DEFAULTS` for the choice settings, `DEFAULT_FOOTER`, weight/visits graph defaults).
- **`types.ts`** — `DutyReport`, the resolved device/entity snapshot passed to the card. Includes `model` and `serial_number` from the device registry for robot artwork selection. `PetReport` is the equivalent snapshot for one pet, used by the pet card.
- **`entity.ts`**, **`lovelace.ts`**, **`assets.d.ts`** — entity shapes, Lovelace types, and Parcel asset module declarations.

## Adding a setting that is one choice from a list

Most of this is enforced: the build or a test fails until each step is done.

1. In `config.ts`, add the tuple and its type, the `Config` field, and a line each in `CONFIG_CHOICES` and `CONFIG_DEFAULTS`. Validation follows from the table.
2. In `src/translations/en.json`, name the setting (`editor.<setting>`) and each choice (`editor.<setting>.<choice>`). `src/cards/editors/choice-fields.ts` fails to compile until English has them.
3. Place the field in the editor with `choiceSchema('your_key')` in `src/cards/robot/editor.ts`, and fill its form value with `choiceOf` where the field is shown. Saving strips the default by itself.
4. Read it in the card with `choiceOf(config, 'your_key')` from `src/config/choice.ts`; never repeat the default.
5. Document it in `docs/configuration/OPTIONS.md` (`test/docs/options.spec.ts` fails until the key and every choice are named).

Adding a choice to an existing setting is step 1's tuple, step 2's name and step 5's docs.

## Adding a robot model

1. Add its key to `MODEL_KEYS` in `config.ts`. The artwork setting, the editor and the demo lists follow.
2. Describe it in `MODELS` in `src/common/robot-model.ts` (name, family, whether it has accessory artwork or the cleaning clip), and teach `identifyModelKey` its serial prefix and model name.
3. Add its pictures to `ROBOT_IMAGES` in `src/cards/robot/assets.ts`, and a stand-in to `MODELS` in `demo/house.ts`. All three are compile errors until done.
4. If it takes a ramp, add the ramp's pictures and the drawing's `viewBox` to `RAMP_ART` in the same file; the photo's place over the ramp follows from it. Which picture a robot gets is decided in `src/cards/robot/artwork.ts`, and the test stand-in (`test/helpers/card-assets-stub.cjs`) needs the new keys too.
