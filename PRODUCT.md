# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who run Home Assistant and own a Litter-Robot (LR3, LR4, LR5, LR5 Pro or Evo). They look at the card to answer "does the litter box need me?" and, when it does, to act on it without opening the Whisker app.

This repository is a personal fork of Whisker Card, renamed Litter-Robot Card and published as `sitapix/litter-robot-card`. The fork's owner is the primary user and decision-maker; anyone who installs the fork is the secondary audience. Upstream's documented features are evidence of what users expect, not constraints: they may change or be removed here.

## Product Purpose

A custom Lovelace card (`litter-robot-card`, plus the standalone `litter-robot-pet-card`) that shows one Litter-Robot's status and exposes its common controls, built on the official Home Assistant `litterrobot` integration.

Success is a glance: status, waste and litter levels, and whether anything needs attention are readable in a second or two, and Start cycle and Mark drawer empty are one tap away. Reset robot lives in Device controls.

## Positioning

It lives inside the user's own Home Assistant dashboard, next to everything else they monitor, and reads the same entities their automations use. It is configured with a `device_id` and discovers the rest (entities, model artwork, pets, hopper) itself.

## Operating Context

The card is used in three places, all of which matter:

- **Phone** — Home Assistant app, narrow single-column dashboard, quick glance.
- **Wall tablet** — mounted or kiosk dashboard, read from a distance, often always-on. The `layout: mini` setting exists for this.
- **Desktop browser** — wide multi-column dashboard.

The card renders inside whatever Home Assistant theme the user has chosen, light or dark, and inherits its colours and type from that theme's variables. Its width is set by the dashboard grid, not the viewport.

The Whisker mobile app is the reference users compare the card against.

## Capabilities and Constraints

- Requires the official `litterrobot` integration; all data comes from Home Assistant entities and the device registry.
- Config: `device_id`, optional `title`, and one key per setting: layout and picture (`layout`, `picture`, `picture_side`, `color`, …), what shows (`gauges`, `actions`, `details`, `show_pets`, `stats`) and the `weight` / `visits` graph sections. `docs/configuration/OPTIONS.md` lists them all.
- Robot artwork is bundled AVIF, selected by serial prefix / model and `color`.
- Status derives from the `status_code` sensor; an active cycle is shown as a distinct state.
- Interactions: tap runs the action (`vacuum.start`, `button.press`), hold opens Home Assistant's more-info dialog. Settings open on the card with a fixed header and scrollable entity rows.
- Pets come from the account, not the robot: every robot card lists all pets.
- Must work for any household: pet names, pet count, robot names, units and entity-state text are unknown and arrive in the viewer's language. Nothing may be tuned to one setup.
- Ships as a single ES module, `dist/litter-robot-card.js`, loaded as a Lovelace resource (HACS or manual).
- Captions the card itself writes ("Clean", "Reset drawer", "Pets", stat labels) come in English, German, French, Dutch and Spanish; other languages read English, except where Home Assistant has its own wording for the state.

## Brand Commitments

- Name: Litter-Robot Card.
- The card should look and feel Apple-made: iOS conventions for type, rows, buttons, separators and press feedback, adapted to whatever Home Assistant theme is active. Where this conflicts with matching the rest of the dashboard, the iOS convention wins.
- The robot photographs are the card's imagery; there is no other illustration.
- The owner has rejected decoration that reads as generated: glows and halos, gradient washes, tinted pill chips, sheen on bars, uppercase tracked labels, and cards nested inside the card.

## Evidence on Hand

- Robot artwork: `src/assets/*.avif`.
- Docs and screenshots: `docs/`, `docs/assets/*.webp`, `README.md`. The screenshots predate the current redesign and no longer match the card.
- No analytics, user research or testimonials exist; none may be invented.

## Product Principles

1. **Glanceable first.** Status and levels must read at a distance and in a second; detail comes after.
2. **Works in any theme.** Derive surfaces and text from the theme's own colours so the card holds in light and dark, and use native Home Assistant affordances (more-info, entity rows) for anything it opens.
3. **Any household.** One cat or seven, any names, any language, any robot model, any card width.
4. **Quiet until needed.** A healthy robot looks calm; only a state that needs the owner gets emphasis.
5. **Acting is one tap.** The common controls stay on the card face.

## Accessibility & Inclusion

- The primary user has red-green colour blindness. No state may be distinguishable only by a red-versus-green hue: warning and error levels, status icons and per-pet colours must also differ by lightness, shape, icon or text.
- Per-pet colours use the Okabe–Ito palette, assigned by list position.
- Honour `prefers-reduced-motion`; controls are real buttons with visible keyboard focus.
