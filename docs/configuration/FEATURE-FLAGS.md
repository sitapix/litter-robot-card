# Feature flags

## Hide robot image

Drop the robot photo but keep everything else on the full card — status, quick actions, controls menu, gauges, pet graphs, and footer. Handy on an overview dashboard where the full card is too tall.

Left to right: the default card, `hide_image`, and `hide_image` with a [cleaning reminder](CLEANING-REMINDER.md) active.

![Default card, hide_image, and hide_image with a cleaning reminder](../assets/hide-image.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - hide_image
```

How it differs from the [mini layout](OPTIONS.md#mini-layout): mini is a title row plus gauges only; `hide_image` keeps every section and removes just the picture.

The `color` option only picks the photo, so the visual editor hides it while `hide_image` is on.

## Hide pets

The full card lists each cat on a row — name, visits today, and current weight. Tap a value to open that sensor's more-info dialog. To drop the list (for example when a [pet card](PET-CARD.md) already shows them):

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - hide_pets
```

> Looking for pet weight? Add `pet_weight` to the [footer](FOOTER.md), or use the pet weight **graph** (history or statistics) configured via the `chonk` option. See [Pet weight graph](OPTIONS.md#pet-weight-graph).

> Looking for pet visits? That graph is configured via the `visits` option, not a feature flag. See [Pet visits graph](OPTIONS.md#pet-visits-graph).

## Start with details open

The card shows the robot, its status, the litter and waste levels and the action buttons. Pets, graphs and the footer stats sit behind a **Details** row that the viewer opens. Use `expand_details` to start with it open, for example on a wall tablet:

![The card with Details open: pets, today, weight and visit history, and totals](../assets/details.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - expand_details
```

## Robot image in mini

The [mini layout](OPTIONS.md#mini-layout) drops the robot photo. Use `mini_image` to keep a small one, with the name, status and one-line level meters beside it:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
mini: true
features:
  - mini_image
```

It has no effect outside mini. The `color` option picks the photo as usual.

## Action buttons in mini

Use `mini_actions` in the [mini layout](OPTIONS.md#mini-layout) to show **Start cycle** and **Mark drawer empty** under the gauges and **Device controls** beside the name.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
mini: true
features:
  - mini_image
  - mini_actions
```

It works with or without `mini_image`, and has no effect outside mini.

## Always show the LitterHopper status

A LitterHopper normally says nothing on the card until it needs you: a refill, a jam or a fault. With `hopper_status` its state is always shown beside the robot's status, as a quiet line such as "LitterHopper ready" or "LitterHopper off".

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - hopper_status
```

It has no effect on a robot without a LitterHopper.

## Levels as a globe and a bin

By default the litter level and waste drawer are bars. With `tank_gauges` they are drawn the way the Whisker app draws them: the drawer as a bin that fills from the bottom, and the litter as a globe that counts as full at the dashed line across its middle. Colours and warning signs are the same as the bars.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - tank_gauges
```

It has no effect in the mini layout, which keeps the bars.

## Animate the globe while cleaning

With `animate_cleaning` the globe in the robot's photo turns while the robot is running a clean cycle, and the photo is still the rest of the time.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - animate_cleaning
```

- It is drawn for the standard Litter-Robot 5 only. Other robots, a Litter-Robot 5 Pro, and a device the card cannot identify keep their photo.
- It shows on the full card, not in the mini layout.
- It shows that a cycle is running. It does not follow the globe's real position, and the loop is not a progress bar.
- The photo stays as it is when the browser asks for reduced motion, when the card is off screen or its tab is hidden, and where the clip cannot play. The clip (about 100 KB) is fetched only when a cycle starts.
