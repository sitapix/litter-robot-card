# Features

- **Model-aware artwork** — The card shows an image matching your robot, detected from the device's model and serial number (Litter-Robot 3, 4, 5, 5 Pro, or Evo). A `color` option picks white or black artwork — on the LR3, Beige and Grey ([Configuration options](configuration/OPTIONS.md)).
- **Status line** — Friendly title (device name or optional override), human-readable status text, and a colored **status icon** derived from the `status_code` sensor.
- **Maintenance alerts** — The card shows the robot’s almost-full drawer warning and remaining cycle count. Active drawer, bonnet, and laser sensors can also show **Reinsert waste drawer**, **Refit bonnet**, or **Clean laser sensors**.
- **Cycle status** — The button shows **Waiting** during the delay after a visit, **Cycling** while the robot runs a clean cycle, and **Emptying** during an empty cycle.
- **Quick actions** — **Start cycle** and **Mark drawer empty** appear on the face. **Reset robot** is in Device controls. [Interactions](configuration/INTERACTIONS.md)
- **Details** — Pets, today's visits, optional histories and the footer stats sit behind a **Details** row, so the card stays short until you open it. Use `expand_details` to start with it open ([Feature flags](configuration/FEATURE-FLAGS.md#start-with-details-open)).

  ![The card with Details open: pets, today, weight and visit history, and totals](assets/details.webp)

- **Device controls** — Tap the ⋯ button in the card’s top corner to open settings on the card. Scroll for cycle delay, lighting, and the panel lock. Supported robots also show the weekly sleep schedule and filter maintenance.
- **Pet weight** — Show the **pet weight** sensor by adding `pet_weight` to the [footer](configuration/FOOTER.md), or visualize trends with the pet weight graph below.
- **Weight history** — An optional seven-day line for each pet with daily average weights and the latest recorded average. The detailed history and statistics graphs are also available. [Weight history options](configuration/OPTIONS.md#pet-weight-graph).
- **Visit history** — An optional week of daily bars for each pet. Tap a row for individual days, or choose the detailed Home Assistant graph. [Visit history options](configuration/OPTIONS.md#pet-visits-graph).
- **Pet card** — A separate `litter-robot-pet-card` for your cats. It lists each pet's weight and visits today and can show the same weight and visits graphs as the robot card. With several Litter-Robots, you see each cat's numbers once instead of on every robot card ([Pet card](configuration/PET-CARD.md)).

  ![The pet card listing three cats with their weight and visits today](assets/pet-card.webp)

- **Collapsible graphs** — Each graph sits in its own titled, collapsible section, so you can fold either one away while browsing the card. Set `collapsed: true` to have a section start closed, keeping the card compact with the data one tap away ([Collapsible sections](configuration/OPTIONS.md#collapsible-sections)).
- **Mini layout** — Set `mini: true` for a compact, low-profile card showing just the name, status, and full-width litter/waste gauges — no artwork, controls, graphs, or footer. The `mini_image` and `mini_actions` feature flags bring back a small photo and the action buttons. Built for wall-mount and small dashboards ([Mini layout](configuration/OPTIONS.md#mini-layout)).
- **LitterHopper status** — On **Litter-Robot 4 or 5** with a **LitterHopper** attached, a **Hopper badge** appears next to the robot status when the hopper needs a refill or has a fault. You can also add **Hopper status** and **Hopper connected** to the footer ([Footer configuration](configuration/FOOTER.md)).
- **Cleaning reminder** — Point the card at any on/off-style entity with `cleaning_entity`; when it's active, a `mdi:broom` **Needs cleaning** badge appears next to the status, in bold, signalling the unit needs cleaning. Tap the badge for more-info. Great for a calendar-driven "needs cleaned" loop ([Cleaning reminder](configuration/CLEANING-REMINDER.md)).

![Card showing the needs-cleaning badge](assets/cleaning.webp)

### LitterHopper badge

The badge appears only when the hopper needs you, and reads the condition in words: **Refill LitterHopper**, **LitterHopper jammed**, **LitterHopper offline**, or a motor fault. A hopper that is ready, switched off, or disconnected shows nothing. It combines `hopper_connected` and `hopper_status`; when the hopper is disconnected, that takes priority over status.

| Condition                                       | Badge                             |
| ----------------------------------------------- | --------------------------------- |
| Ready, enabled, disabled, disconnected, unknown | None                              |
| Low litter or empty                             | Warning sign, Refill LitterHopper |
| Offline                                         | Warning sign                      |
| Jammed                                          | Fault sign                        |
| Motor disconnected, short, or over-current      | Fault sign                        |

Tap the badge to open the hopper status more-info dialog (or the connected entity when status is missing).

![Hopper badge in four states](assets/hopper.webp)

- **Litter and waste gauges** — Visual fill levels; waste styling reflects severity as the drawer fills. Every layout shows each level's percentage. Or hide the robot photo entirely and keep the rest of the card ([Feature flags](configuration/FEATURE-FLAGS.md)).

- **Customizable footer** — Choose which device metrics appear in the card footer ([Footer configuration](configuration/FOOTER.md)). Defaults to scoops saved, total cycles, status last changed, and last seen when their entities are available.

![Device controls in light and dark appearance](assets/device-controls.webp)
