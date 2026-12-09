# AGENTS.md - Cards

This folder contains Lit-based card UI, editors, and card-specific components.

- Keep rendering logic declarative and close to the component that owns the UI state.
- Use delegates, helpers, or common utilities for business logic that can be tested without DOM rendering.
- Preserve Home Assistant custom element registration patterns used by the repo.
- Keep editor components focused on config editing and emitting config change events.
- Prefer existing local component, mixin, and style patterns before adding new abstractions.

## Look

The cards follow iOS conventions. `components/ios-tokens.ts` sets the shared values on `ha-card` (system font, label/fill/hairline colors mixed from the theme's text color, tint, easing); sub-components read them as `--litter-robot-*` custom properties, without fallbacks. The card has no outline or shadow (its surface against the page is its edge); a 1px outline returns under `prefers-contrast: more` and forced colors. Rows are at least 44px, separators are 0.5px hairlines, and controls respond on press (`:active`), not on release. The pressed look lands at once and eases back on release: text controls dim (`pressDim`), rows and filled controls change their fill (`pressRelease`), both from `button-styles.ts`. `:hover` styles sit inside `@media (hover: hover)` so a tap does not leave them stuck. Short text buttons grow their hit area with `hitPadding`. Disclosure chevrons all turn with `--litter-robot-chevron-turn`; content that replaces other content (the controls panel, the returning face, an opened details body) fades in over `--litter-robot-arrive` and leaves at once. Use logical properties (`text-align: start`, `inset-inline`) so rows mirror in right-to-left languages. An action button plays a `success` or `failure` haptic on the frame its result shows.

The face should answer whether the robot needs attention. Use plain action names and a single prominent button. Draw measured levels with flat fills and pair warnings with text or a meaningful icon. Keep normal status still and show progress on the control doing work. [Apple’s feedback guidance](https://developer.apple.com/design/human-interface-guidelines/feedback) and the [UI review examples](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) cover these decisions.

## Layout rules at every width

The card has to look right in any column a dashboard gives it, at any text size, whatever the robot reports. `e2e/layout.spec.ts` holds it to these rules from 200px to 900px in every arrangement (`auditLayout` in `e2e/layout-audit.ts` measures them); run `yarn e2e` after any change to a layout.

- **Nothing spills** past the card's edges, and **nothing is cut short**: a reading, a label or a caption is never ellipsed. Text that runs out of line wraps; a value drops under its caption.
- **A line never ends inside a word.** A name that would is set smaller (`clamp()` with `cqi`) before it breaks.
- **Separate things keep 8px between them** and never overlap.
- **Everything tappable is 44px** both ways. Short text controls reach it with `hitPadding`, which measures from the control's own size; such a control must not clip its block axis (`overflow-x: clip`, not `overflow: hidden`).
- **Content decides the arrangement, not a width.** Things that sit side by side (the two gauges, the two action buttons) are `flex-wrap` items with `flex: 1 1 0; min-width: fit-content`: equal parts while each has room for all it says, one above the other once either does not. Do not add a container query to say when text fits; it is wrong at the next text size or translation. Container queries are for choosing an arrangement (thumbnail, large picture, two halves), and sizes that follow the card use `cqi`.
- **A reading never moves the layout.** What can change at runtime holds the width of the longest thing it comes to say (the gauge's `--litter-robot-reading-reserve`, the action button's `.action-size`), so a warning sign or a longer number does not tip two things onto separate lines.

## Layout

The full robot card is a glance card: photo, name, status, the two level meters and the action buttons stay on its face. Pets, today's visit log, graphs and the footer stats live behind one activity and details row (`_renderDetails` in `robot/card.ts`), closed unless the `expand_details` feature is set.

- **`robot/`** — main card (`card.ts`), visual editor (`editor.ts`), shared `styles.ts`, and bundled artwork (`assets.ts` for the URLs, `artwork.ts` for which one a robot gets). Model detection lives in `@common/robot-model`.
- **`pet/`** — standalone pet card (`litter-robot-pet-card`): `card.ts`, `editor.ts`, `styles.ts`. Pets come from `herdKitties()`; the card owns no business logic.
- **`editors/`** — `ha-form` schema shared by both editors. `graph-section.ts` builds the `chonk` / `visits` expandable sections and strips their defaults on save, so the two cards stay in sync.
- **`components/`** — focused sub-components: `status`, `status-panel`, `controls`, `footer`, `toilet-levels`, `pet-graph`, `pet-states`, `visit-log`. `status`, `hopper` and `cleaning` share the icon-plus-text status item in `chip-styles.ts`. `ios-tokens.ts` sets the card's design tokens once on `ha-card` (components read them without fallbacks) and holds the shared card-title style; `button-styles.ts` holds the `buttonReset`, `focusRing` and press-feedback fragments every tappable control interpolates. `controls/controls-entity-row.ts` draws every settings row itself (a picker for `select`, a switch for `switch` and `light`, a time field for `time`, a tappable reading for `sensor`) and only hands other domains to Home Assistant's own row, whose icon and truncated name do not match. A row's value drops under its name only when the two do not fit on one line; never gate that on a width. `toilet-levels` gauges draw as `bar` (mini, label over bar) or `meter` (full card, with a reading and its qualifier above the rail). A healthy level is drawn in the text color; warning and error levels add color plus an icon, so no level is told apart by hue alone (see `PRODUCT.md`, Accessibility). `pet-states` renders the pet rows for both cards. Its avatar (`petAvatar` and `petAvatarStyles` in `pet-states/avatar.ts`, also used by `visit-log`) is the pet's photo from the integration's `image` entity over a tinted initial. `visit-log` lists today's visits (which pet, what time) from the recorder history of each pet's `visits_today` counter: every increase is one visit. Weight and visits both render via `pet-graph` (header / entities / options / defaults props). Each graph always sits in `collapsible-section.ts` (HA's `ha-expansion-panel`); `collapsed` only sets the initial open/closed state. Shared styles live in `graph-styles.ts`; wrapped-card config is built with `buildGraphConfig()` from `@delegates/utils/graph-config`.
- **`components/sent-request.ts`** — `SentRequest`, the reactive controller every control that sends something to the robot uses: sending, then sent (held until the robot reports or time runs out) or failed, with late answers dropped. Do not hand-roll timers and counters for this.

## What Home Assistant asks of a card

- `setConfig` calls `assertConfig` / `assertPetConfig` (`src/config/validate.ts`) first. A new setting needs a line there, or a mistyped value reaches the card; the lists of what is accepted (`FEATURES`, `FOOTER_ITEMS`, …) live beside their types in `src/types/config.ts`.
- `getCardSize` and `getGridOptions` size the card on masonry and sections dashboards. Both cards leave their height to their content (`rows: 'auto'`), since the details and controls open in place.
- `getEntitySuggestion` (`src/delegates/utils/entity-suggestion.ts`) is what the card picker offers for a Litter-Robot entity: the full card and the mini one.

## Robot artwork

- **`@common/robot-model`** — maps device `serial_number` (authoritative prefix: `LR3`, `LR4`, `LR5`, `LRE`) and `model` string (LR5 Pro) to a `ModelKey` (`lr3`, `lr4`, `lr5`, `lr5-pro`, `lre`). Defaults to `lr5`.
- **`assets.ts`** — tables of bundled artwork URLs and nothing else. Each `new URL(...)` **must** use a string literal path; Parcel only inlines literal `new URL('…', import.meta.url)` calls. A ramp's entry also carries its drawing's `viewBox`, which places the robot's photo over it.
- **`artwork.ts`** — picks from those tables: `resolveRobotImage()` (model key + config `color`, with the fallbacks), `resolveRamp()` and `resolveGlobeMotion()`.
- **`src/assets/`** — model artwork keyed `${modelKey}-${color}`. The LR3's `white` (Beige) and `black` (Grey) pictures are standalone SVGs. Edit `src/assets/masters/lr3.svg` and run `scripts/render-robot-artwork.py` to export both finishes.
- **`globe-motion.ts`** — `litter-robot-globe-motion`, the `animate_cleaning` illustration: a masked clip of the globe laid over the photo of a standard LR5 on the full card while it cleans. `resolveGlobeMotion()` in `artwork.ts` returns its clip and mask only when `isStandardLr5()` is sure of the device. The photo underneath is the fallback for reduced motion, a hidden or off-screen card and a refused or failed play. The clips begin and end on the photo's own pixels, so new LR5 artwork needs new clips.
- Tests swap `./assets` for stand-in tables via `test/helpers/card-assets-stub.cjs` so `import.meta.url` is not evaluated under the CommonJS test tsconfig; `artwork.ts` runs for real against them (`test/cards/robot/artwork.spec.ts`).

When adding a new robot model, follow the recipe in [src/types/AGENTS.md](../types/AGENTS.md); the compiler points at each table that needs the new key.
