# Features

- **Model-aware artwork.** The card detects your robot from the device's model and serial number (Litter-Robot 3, 4, 5, 5 Pro, or Evo) and shows matching artwork. The `color` option picks white or black artwork; on the LR3 the choices are Beige and Grey ([Configuration options](configuration/OPTIONS.md)).
- **Status line.** The card shows a title (the device name or an optional override), human-readable status text, and a colored **status icon** based on the `status_code` sensor.
- **Maintenance alerts.** The card shows the robot’s almost-full drawer warning and remaining cycle count. It also shows **Reinsert waste drawer**, **Refit bonnet**, or **Clean laser sensors** while the matching drawer, bonnet, or laser sensor is active.
- **Cycle status.** During the wait after a visit, the card estimates how many minutes remain. During sleep, it shows the end time when available. A filter reminder appears when the robot’s replacement date arrives.
- **Quick actions.** Start a cycle from the card face. LR3 and LR5 also let you mark the drawer empty. On LR4 and LR5, **Reset robot** is in Device controls. See [Interactions](configuration/INTERACTIONS.md).
- **Activity and details.** Open the sheet to see today’s completed cycles, pet visits and optional graphs and stats. The dashboard stays in place. Use [inline details](configuration/LAYOUT.md#start-with-details-open) if you want to keep the list on the card.

  ![The card with Details open: pets, today, weight and visit history, and totals](assets/details.webp)

- **Device controls.** Tap the ⋯ button in the card’s top corner to open settings over the card, or over the dashboard with `controls_style`. Scroll for cycle delay, lighting, and the panel lock. On supported robots, the controls also include the weekly sleep schedule and filter maintenance.
- **Pet weight.** Each cat's own weight is on its row under **Activity & details**, and the pet weight graph below charts the trend.
- **Weight history.** An optional seven-day line for each pet, with daily average weights and the latest recorded average. You can also choose the detailed history or statistics graph. See [Weight history options](configuration/OPTIONS.md#pet-weight-graph).
- **Visit history.** An optional week of daily bars for each pet. Tap a row for individual days, or choose the detailed Home Assistant graph. See [Visit history options](configuration/OPTIONS.md#pet-visits-graph).
- **Pet card.** A separate `litter-robot-pet-card` lists each pet's weight and visits today and can show the same weight and visits graphs as the robot card. With several Litter-Robots, it shows each cat's numbers in one place ([Pet card](configuration/PET-CARD.md)).

  ![The pet card listing three cats with their weight and visits today](assets/pet-card.webp)

- **Collapsible graphs.** Each graph sits in its own titled, collapsible section, so you can fold either one away. Set `collapsed: true` to start a section closed ([Collapsible sections](configuration/OPTIONS.md#collapsible-sections)).
- **[Compact layout](configuration/OPTIONS.md#compact-layout).** Set `layout: compact` to show the name, status and gauges together. They fit in one row on wide cards. Add a thumbnail with `picture: small`, action buttons with `show_actions: true` or device controls with `show_controls: true`.
- **LitterHopper status.** On a **Litter-Robot 4 or 5** with a **LitterHopper** attached, the card shows a **Hopper badge** below the robot status when the hopper needs a refill or has a fault. Set `hopper_status: always` to show its state at all times. You can also add **Hopper status** and **Hopper connected** to the [stats](configuration/STATS.md).
- **Cleaning reminder.** Point the card at any on/off-style entity with `cleaning_entity`. While that entity is active, the card shows a **Needs cleaning** badge with the `mdi:broom` icon next to the status, in bold. Tap the badge for more-info. You can drive it from a calendar for a "needs cleaned" loop ([Cleaning reminder](configuration/CLEANING-REMINDER.md)).

![Card showing the needs-cleaning badge](assets/cleaning.webp)

## LitterHopper badge

The badge appears only when the hopper needs you, and names the condition in words: **Refill LitterHopper**, **LitterHopper jammed**, **LitterHopper offline**, or a motor fault. A hopper that is ready, switched off, or disconnected gets no badge unless you set `hopper_status: always` to show its state at all times. The badge combines `hopper_connected` and `hopper_status`, and a disconnected hopper takes priority over the status.

| Condition                                       | Badge                             |
| ----------------------------------------------- | --------------------------------- |
| Ready, enabled, disabled, disconnected, unknown | None                              |
| Low litter or empty                             | Warning sign, Refill LitterHopper |
| Offline                                         | Warning sign                      |
| Jammed                                          | Fault sign                        |
| Motor disconnected, short, or over-current      | Fault sign                        |

Tap the badge to open the more-info dialog for the hopper status entity, or for the connected entity if the status entity is missing.

![Four compact cards with the hopper reading below Ready. The hopper is ready, needs a refill, is offline or has jammed.](assets/hopper.webp)

- **Litter and waste gauges.** Full starts with bars and Compact starts with a globe and a bin. Both show percentages and warn as the drawer fills. Choose `gauges: bars` or `gauges: tanks` on either layout ([Layout and picture](configuration/LAYOUT.md)).

  When Home Assistant reports only the litter percentage, the card estimates **Empty** at 0%, **Refill** above 0% and below 35%, and **Low** from 35% to below 70%. At 70% and above, the gauge shows no warning. The robot's own litter state takes priority when available. Only that state can trigger **Overfilled**.

- **Optional stats.** Add the last weight measured at this robot, the next filter replacement date or other [stats](configuration/STATS.md).

![Device controls in light and dark appearance](assets/device-controls.webp)
