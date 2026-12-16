# AGENTS.md - Cards

This folder contains Lit-based card UI, editors, and card-specific components.

- Keep rendering logic declarative and close to the component that owns the UI state.
- Use delegates, helpers, or common utilities for business logic that can be tested without DOM rendering.
- Preserve Home Assistant custom element registration patterns used by the repo.
- Keep editor components focused on config editing and emitting config change events.
- Prefer existing local component, mixin, and style patterns before adding new abstractions.

## Look

`components/design-tokens.ts` sets the shared values on `ha-card` (system font, label/fill/hairline colors mixed from the theme's text color, tint, easing); sub-components read them as `--_lr-*` custom properties, without fallbacks. `--_lr-*` are private and may change at any time; the only theme inputs are `--litter-robot-accent-color`, `--litter-robot-on-accent-color` and `--litter-robot-card-radius`, read in `design-tokens.ts` and documented in `docs/configuration/OPTIONS.md` (Theming). The card has no outline or shadow (its surface against the page is its edge); a 1px outline returns under `prefers-contrast: more` and forced colors. Rows are at least 44px, separators are 0.5px hairlines, and controls respond on press (`:active`). The pressed look lands at once and eases back on release: text controls dim (`pressDim`), rows and filled controls change their fill (`pressRelease`), both from `button-styles.ts`. `:hover` styles sit inside `@media (hover: hover)` so a tap does not leave them stuck. Short text buttons grow their hit area with `hitPadding`. Disclosure chevrons all turn with `--_lr-chevron-turn`; content that replaces other content (the controls panel, the returning face, an opened details body) fades in over `--_lr-arrive` and leaves at once. Use logical properties (`text-align: start`, `inset-inline`) so rows mirror in right-to-left languages. An action button plays a `success` or `failure` haptic on the frame its result shows.

The face should answer whether the robot needs attention. Use plain action names and a single prominent button. Draw measured levels with flat fills and pair warnings with text or a meaningful icon. Keep normal status still and show progress on the control doing work.

## Spacing

How far apart two things are says how closely they belong together (proximity). Every gap, margin and padding in the cards is therefore one step of a scale set in `components/design-tokens.ts`, named for the relation it marks. Write the step, never a number:

| Step                 | Size | Stands between                                                                                   |
| -------------------- | ---- | ------------------------------------------------------------------------------------------------ |
| `--_lr-space-hair`   | 2px  | A caption under its line or a bar under its reading                                              |
| `--_lr-space-pair`   | 4px  | Two lines of one thing: a name and its status, a symbol and its word                             |
| `--_lr-space-part`   | 8px  | A label beside its reading or two buttons in a group. Also the least between two separate things |
| `--_lr-space-item`   | 12px | Like items in one group: one level and the next, the two ends of a row                           |
| `--_lr-space-group`  | 16px | One group and the next: the name, then the levels. Also the edge inset of a compact surface      |
| `--_lr-space-edge`   | 24px | The full card's edge inset, and the space round a band of its own                                |
| `--_lr-space-gutter` | 32px | Two columns of rows side by side, so they read as two lists                                      |

The rules the scale serves:

- **Closer means more related.** A gap inside a group is always a smaller step than the gap between that group and the next, and no gap inside a card is wider than the card's edge inset.
- **Steps are told apart at a glance.** Each is at least a third wider than the one before, so there is no 10px beside a 12px for the eye to wonder about. A value between two steps is moved to one of them.
- **A band is framed evenly.** The action buttons run across the card under what it reports, so they stand the edge inset from the levels, from the card's sides and from the line under them. Beside the picture on a wide card they are a group in the column and take the group gap.
- **The inset follows the surface.** The full card stands its content 24px in, clear of its round corners; a card under 336px, the compact card and the lists in the details and the controls stand 16px in.
- **A control's own measure is not a gap.** The room a chevron takes or the lift that centres a slider's thumb is that control's size. Such a value stays a number, and the line above it says what it measures in a comment that starts `metric:`.

`test/cards/scales.spec.ts` fails on a gap that is neither a step nor explained. To add a step, add it to `design-tokens.ts` with the relation it marks, and to the table above.

## Type

Use the viewer’s system font. Choose a named style from `components/design-tokens.ts` for each kind of text.

| Step                  | Size | Set in it                                                     |
| --------------------- | ---- | ------------------------------------------------------------- |
| `--_lr-type-caption`  | 12px | A word beside a reading, initials in a badge                  |
| `--_lr-type-footnote` | 13px | A note under something: advice, an error, a row's second line |
| `--_lr-type-subhead`  | 15px | The working size: labels, list rows, buttons, a status        |
| `--_lr-type-callout`  | 16px | A setting's row in the controls, and what a field holds       |
| `--_lr-type-body`     | 17px | A row that opens something, and a compact card's name         |
| `--_lr-type-title`    | 20px | The card's name, and a reading beside its label               |
| `--_lr-type-display`  | 22px | A reading that stands alone as the biggest thing on the card  |

Leading is one of three shares of the text's size: `--_lr-leading-solid` (1, one line in a box of its own height: a figure, a label over a bar), `--_lr-leading-title` (1.25, names and large figures) and `--_lr-leading-text` (1.35, everything read as text).

Weights are `--_lr-weight-regular` (what is read), `--_lr-weight-medium` (large figures), `--_lr-weight-semibold` (what names a thing or acts) and `--_lr-weight-bold` (card and panel titles and the activity row).

The rules the scale serves:

- **One thing leads.** On the face that is the robot's name, with the readings as large; everything else is a size or more under them. A status is a caption to the name, the size of the labels under it; one that says only that all is well is set quiet, so the card raises its voice when something changes.
- **Importance is carried by colour before size.** There are three colours of text, and one exception. Primary, the theme's own, is what is read first: a name, a reading, a row's label. Secondary (`--_lr-label-secondary`) explains it: a caption, a level's label, a calm status. Tertiary (`--_lr-label-tertiary`) is for marks only, a chevron or a dash, and is never a word. The exception is quiet (`--_lr-label-quiet`), a step under secondary, for the one line that carries no news: a status that says all is well (`quiet` on its chip, from `statusLine()`).
- **A list row's label is primary and its trailing value secondary.** The label helps the viewer find a row before reading the pet's weight, the stat's value or the time of a visit.
- **Every section under the details row has a title** in one style: subhead, semibold, secondary. A section that collapses keeps that style and adds a chevron.
- **No text is left at an inherited size.** A component that draws words sets their style using the type scale.
- **The colours are set by contrast.** Secondary stays near 6:1 against the card and tertiary stays over 3:1. All text, including a quiet status, needs at least 4.5:1 on the default light and dark surfaces. The quiet colour uses 52% of the text colour on a dark card and 64% on a light card. It uses the full text colour under `prefers-contrast: more`. Do not use the theme's `--secondary-text-color` because themes set it without regard to the card.
- **A status that needs the owner leaves the labels.** It takes its severity's colour and an icon, so it is not told from a calm one by hue alone.
- **Sizes are in `rem`**, so text follows the viewer's text size. Keep fields at least 16px to prevent automatic zoom on focus in mobile browsers.

`test/cards/scales.spec.ts` holds font sizes, weights and label colours to this as well.

## Layout rules at every width

The card has to look right in any column a dashboard gives it, at any text size, whatever the robot reports. Run `pnpm e2e` after layout changes. `e2e/layout.spec.ts` checks for overflow at a few widths, including both sides of the layout changes. Use `pnpm demo:dev` to inspect the arrangement you changed.

- **Nothing spills** past the card's edges, and **nothing is cut short**: a reading, a label or a caption is never ellipsed. Text that runs out of line wraps; a value drops under its caption.
- **A line never ends inside a word.** A name that would is set smaller (`clamp()` with `cqi`) before it breaks.
- **Separate things keep 8px between them** and never overlap.
- **Everything tappable is 44px** both ways. Short text controls reach it with `hitPadding`, which measures from the control's own size; such a control must not clip its block axis (`overflow-x: clip`, not `overflow: hidden`).
- **Content decides the arrangement.** Things that sit side by side (the two gauges, the two action buttons) are `flex-wrap` items with `flex: 1 1 0; min-width: fit-content`: equal parts while each has room for all it says, one above the other once either does not. Do not add a container query to say when text fits; it is wrong at the next text size or translation. Container queries are for choosing an arrangement (thumbnail, large picture, two halves), and sizes that follow the card use `cqi`.
- **What explains a thing sits with it.** A message belongs beside what it is about, so the advice for a status is drawn under that status. The one exception is beside a large or medium picture, where it would make the column taller than the picture and either move the picture or leave a hole under it: there the advice runs across the card under the levels (`.advice-band`), over the buttons that act on it. Apart from its status, it carries that status's sign, so the two are read together. Link separated things with a shared mark like this, never by saying the same words twice.
- **A reading never moves the layout.** What can change at runtime holds the width of the longest thing it comes to say (the gauge's `--_lr-reading-reserve`, the action button's `.action-size`), so a warning sign or a longer number does not tip two things onto separate lines.

## Layout

The full robot card is a glance card: photo, name, status, the two level meters and the action buttons stay on its face. Pets, today's visit log, graphs and the stats live behind one activity and details row, opening a sheet by default. `activityReading()` in `src/delegates/utils/activity-reading.ts` decides its heading, its sections and how it opens; `_renderDetails` in `robot/card.ts` draws what it returns. The inline options are `details: collapsed` and `details: expanded`. What a config comes to for its layout (the picture, the action buttons, the ⋯ button, how the levels are arranged and whether they are tanks) is decided once, by `viewOf()` in `src/config/view.ts`, and which settings a config offers by `offeredSettings()` beside it; the card, its editor and the demo all read them, so the rules live in one place.

- **`robot/`** — main card (`card.ts`), visual editor (`editor.ts`), shared `styles.ts`, and bundled artwork (`assets.ts` for the URLs, `picture.ts` for which one a robot gets). Model detection lives in `@common/robot-model`.
- **`pet/`** — standalone pet card (`litter-robot-pet-card`): `card.ts`, `editor.ts`, `styles.ts`. Pets come from `herdKitties()`; the card owns no business logic.
- **`editors/`** — `editor-form.ts` draws both editor forms. Apply each `EditorEdit` to the current config. The displayed form includes defaults and may omit unavailable stats. Keep sections and fields keyed by name so focus and open sections survive a change. The card’s own rows handle single choices and switches. Home Assistant’s `ha-form` handles devices, entities, lists and numbers, one field per form. `graph-section.ts` builds the `weight` and `visits` sections from the household and the selected pets. `dropDefaults()` in `src/config/normalize.ts` strips graph and layout defaults on save.
- **`components/`** — focused sub-components: `status-panel`, `controls`, `stats`, `toilet-levels`, `pet-graph`, `pet-states`, `visit-log`. Each one drawn from `hass` extends `HassElement` (`components/hass-element.ts`): it names the entities it reads in `watched` and draws again only when one of them, or the locale, changed (override `hassChanged` for anything else it reads, such as a registry). A part gets a new `hass` only when its card draws again, so the card's snapshot (`robotSnapshot()` / `petSnapshot()` in `@delegates/utils/card-snapshot`) lists in `watched` every entity any of its parts reads. `stats/` lists the configured stats (`litter-robot-stats`, one `litter-robot-stat` each), resolved by `resolveStatSlots()` in `@common/stat-slots`. The status line under the card's title is drawn by the card itself, one `.chip` button per entry of `statusLine()` in `@common/status-line` (each marked `data-chip` with its kind), styled by `chip-styles.ts`; a new thing to say about the robot is a new chip there. `design-tokens.ts` sets the card's design tokens once on `ha-card` (components read them without fallbacks) and holds the shared card-title style; `button-styles.ts` holds the `buttonReset`, `focusRing` and press-feedback fragments every tappable control interpolates. `controls/controls-entity-row.ts` draws every settings row itself (a picker for `select`, a switch for `switch` and `light`, a time field for `time`, a tappable reading for `sensor`) and only hands other domains to Home Assistant's own row, whose icon and truncated name do not match. A row's value drops under its name only when the two do not fit on one line; never gate that on a width. `toilet-levels` gauges draw what `levelReading()` in `@common/level-reading` says about each level, as `bar` (compact, label over bar) or `meter` (full card, with a reading and its qualifier above the rail). A healthy level is drawn in the text color; warning and error levels add color plus an icon, so no level is told apart by hue alone. `pet-states` renders the pet rows for both cards. Its avatar (`petAvatar` and `petAvatarStyles` in `pet-states/avatar.ts`, also used by `visit-log`) is the pet's photo from the integration's `image` entity over a tinted initial. `visit-log` lists today's visits (which pet, what time) from the recorder history of each pet's `visits_today` counter: every increase is one visit. The robot’s pet rows use `pet-states/week.ts` for grouped trends from the snapshot. Its page, range, selected day and preview are decided by `WeekCursor` in `@common/week-cursor`; the element hands it pointers as numbers and key names, and draws its `view`. With today’s activity hidden they use `LAST_VISITS` for the last visit time. Separate graphs render via `renderPetHistory()` in `pet-graph/pet-graph.ts`, handed the snapshot's plotted sensors: the default 7-day trend (`pet-trend.ts`, which draws each row with the pet and colour its `PlottedSensor` carries), or `litter-robot-pet-graph` (metric / type / entities / options props, defaults from `GRAPH_DEFAULTS`) wrapping Home Assistant's history or statistics graph. The graph compares its entities by value, so a new list with the same ids does not build it again. Both use the heading button in `collapsible-section.ts`. The trend reads the recorder only while open. Home Assistant’s graphs stay mounted after they first open. `collapsed` sets the initial open or closed state. Shared styles live in `graph-styles.ts`; wrapped-card config is built with `buildGraphConfig()` from `@delegates/utils/graph-config`.
- **`components/localized-element.ts`** — `LocalizedElement` asks for a redraw when the selected translation arrives. Use it for views that draw translated words. `HassElement` already extends it.
- **`components/card-reader.ts`** — `CardReader`, what each card hands its `hass` and its config to. It sets the language, works the card snapshot out again when the config or the registries change, and asks the card to redraw only for news (a new snapshot, a new language, a change to a watched entity). The card draws from `reader.snapshot`; do not hand-roll `makeupChanged` / `entitiesChanged` in a card. Handing it the same `hass` again rebuilds nothing.
- **`components/pending-setting.ts`** — `PendingSetting`, the reactive controller every settings control uses: give it the entity, how to read and send its value, and how long a typed value rests; call `set` (`flush` to send at once) and read `shown(state)`, `busy`, `failed` and `blocked`. It keeps the value on show, queues a value set while one is on its way (latest wins), drops a failed one, and lets go when the robot reports the entity anew or `SENT_HOLD_MS` runs out. Settings that reach one device one command at a time share a `SettingLine` (the night light and its mode row). Action buttons (`status-panel/status-panel-item.ts`) use the plainer `SentRequest` (`components/sent-request.ts`) and draw what `actionReading()` in `@common/action-reading` says, deciding nothing about the robot themselves. Do not hand-roll timers, counters or optimistic values for this.
- **`components/recorder-read.ts`** — `RecorderRead`, the controller the visit log and the trend read the recorder through. The element passes a view (`ACTIVITY_TODAY` / `LAST_VISITS` / `PET_WEEK`) and what it asks for, draws `value`, `error` and `pending`, calls `retry()`, and adds `hassChanged(previous)` to its own. Keys, sharing, the settle and commit re-reads and the day turn live there; do not hand-roll timers or `sharedRequest` keys in an element.
- **`components/controls/robot-controls.ts`** — `RobotControls`, the controller that owns the robot card's device controls. The robot face calls `draw(hass, reading)` once a render with its robot reading, and places what it returns: `trigger` in the title, `panel` as the card's last child (in the card, or in `litter-robot-controls-sheet` as `controls_style` says), and `covers`, whether the card's face is out of reach. It keeps whether they are open and what opened them, hands focus back to the button on close, and closes them in any update the card does not ask for them. `draw()` calls `deviceControls()` once. If there are no settings it returns `undefined` and closes the panel. Otherwise it gives the button its label and expanded state, and the panel the list of controls. The panel lists the action buttons while the face hides them, and its heading names the robot on a grouped card.
- **`components/controls/panel-frame.ts`** — `PanelFrame`, the frame the device controls panel and the activity panel share: a heading with a close button over a list that scrolls, styled by `panelFrameStyles`. A panel makes one frame and draws `frame.render({ heading, rows })`; the frame puts focus on the close button as the panel arrives, fires `close-controls`, and marks the view `data-scrolled` (and `data-more`, asked to `fade`). Do not restate that markup or its scroll handler in a panel. `litter-robot-controls-sheet` holds any panel with a `frame` (`SheetContent`), and reads its title bar, scroller and list from it.
- **Drag owners.** A press on a sheet can become a pull that closes it. A part that follows the pointer itself, as the pet week chart does, marks its element `data-own-drag`; the sheet's `OWN_DRAG` in `controls-sheet.ts` (native form controls, Home Assistant's sliders and that marker) is the only list of what a pull never starts on.

## What Home Assistant asks of a card

- `setConfig` calls `assertConfig` / `assertPetConfig` (`src/config/validate.ts`) first. A new setting needs a line there, or a mistyped value reaches the card; the lists of what is accepted (`CONFIG_CHOICES`, `CONFIG_SWITCHES`, `STAT_ITEMS`, `GRAPH_PRESENTATIONS`, …) live beside their types in `src/types/config.ts`. Unknown keys are refused inside the `weight` / `visits` sections only: the top level also holds Home Assistant's and other cards' keys.
- `getCardSize` and `getGridOptions` size the card on masonry and sections dashboards. Both cards leave their height to their content (`rows: 'auto'`), since the details and controls open in place.
- `getEntitySuggestion` (`src/delegates/utils/entity-suggestion.ts`) is what the card picker offers for a Litter-Robot entity: the full card and the compact one.

## Robot artwork

- **`@common/robot-model`** — maps device `serial_number` (authoritative prefix: `LR3`, `LR4`, `LR5`, `LRE`) and `model` string (LR5 Pro) to a `ModelKey` (`lr3`, `lr4`, `lr5`, `lr5-pro`, `lre`). Defaults to `lr5`.
- **`assets.ts`** — tables of bundled artwork URLs and nothing else. Use a string literal path in each `new URL('…', import.meta.url)` call so Vite can bundle the file.
- **`picture.ts`** — `robotPicture(device, config, hopperFitted)`, the one place the picture is decided: the photo (a configured `artwork` in place of the device's own, the `color`, the hopper fitted or not), and `offers`, the picture settings that apply to the model shown, which the editor and the demo pass to `offeredSettings()`. The reader's settings always win; the device only fills in what is left on `auto`. The card only draws what it returns.
- **`src/assets/`** — `../litter-robot-studio/card-export.py` renders the AVIF pictures from the studio’s 3D models. Use the same camera and crop for each model with and without a LitterHopper. Keep the interiors dark, include the LR5 Pro cameras and use Beige for LR3 `white` and Grey for LR3 `black`. The LR3's shell is glossy, as the real one is, and the later models are satin. The Grey gets a softer gloss than the Beige, because highlights show more on a dark shell.
- Pictures are 560 × 702 with the unit standing on the bottom margin.
- `test/cards/robot/picture.spec.ts` checks that each model, colour and supported hopper combination resolves to its own AVIF file.

When adding a new robot model, follow the recipe in [src/types/AGENTS.md](../types/AGENTS.md); the compiler points at each table that needs the new key.
