# Layout and picture

How much of the card shows, and how. Every setting here is also in the visual editor: **Content** holds the layout, levels, action buttons and LitterHopper status, **Robot picture** the picture, and **Details** what sits behind the Details row.

## Picture

`picture` sets the robot picture:

| Value   | Picture                                                       |
| ------- | ------------------------------------------------------------- |
| `auto`  | `large` on the full card, `none` on mini (default).           |
| `large` | Down one side of the card, with the levels stacked beside it. |
| `small` | A thumbnail beside the name, with the levels side by side.    |
| `none`  | No picture; the rest of the card stays.                       |

Mini has room for the thumbnail only, so it draws `large` as `small`. A full card narrower than about 336px always shows the thumbnail.

A `large` picture takes the `start` side of the card by default. Set `picture_side: end` to put it on the other side:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture_side: end
```

On a left-to-right dashboard `start` is the left and `end` the right; a right-to-left one mirrors them.

## Without the picture

Drop the robot picture but keep everything else on the full card — status, quick actions, controls menu, gauges, pets, graphs and stats. Handy on an overview dashboard where the full card is too tall.

Left to right: the default card, `picture: none`, and `picture: none` with a [cleaning reminder](CLEANING-REMINDER.md) active.

![The default card, the card without its picture, and the card without its picture with a cleaning reminder](../assets/hide-image.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture: none
```

How it differs from the [mini layout](OPTIONS.md#mini-layout): mini is a title row plus gauges only; `picture: none` keeps every section and removes just the picture.

The `color`, `artwork` and `ramp` options only pick the picture, so the visual editor hides them while there is none.

## Hide pets

The details list each cat on a row — name, visits today, and current weight — and today's visits beneath. Tap a value to open that sensor's more-info dialog. To drop both (for example when a [pet card](PET-CARD.md) already shows them):

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
show_pets: false
```

The weight and visits graphs are set apart from this, in `weight` and `visits`.

> Looking for pet weight? Add `pet_weight` to the [stats](STATS.md), or use the pet weight **graph**, configured via the `weight` option. See [Pet weight graph](OPTIONS.md#pet-weight-graph).

> Looking for pet visits? That graph is configured via the `visits` option. See [Pet visits graph](OPTIONS.md#pet-visits-graph).

## Start with details open

The card shows the robot, its status, the litter and waste levels and the action buttons. Pets, graphs and the stats sit behind a **Details** row that the viewer opens. Set `details: expanded` to start with it open, for example on a wall tablet:

![The card with Details open: pets, today, weight and visit history, and totals](../assets/details.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
details: expanded
```

## Picture in mini

The [mini layout](OPTIONS.md#mini-layout) leaves out the robot picture. Set `picture: small` to keep a small one, with the name, status and one-line level meters beside it:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
picture: small
```

The `color` option picks the picture as usual.

## Action buttons

`actions` shows or hides **Start cycle**, **Mark drawer empty** and the ⋯ **Device controls** button. Left at `auto`, the full card shows them and mini does not. Set `shown` to add them to mini, under the gauges with Device controls beside the name:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
picture: small
actions: shown
```

Set `hidden` for a full card that only reports, with no buttons on it. `controls_style` and `button_style` style the buttons, so the visual editor hides them while the buttons are hidden.

## Levels side by side in mini

On the mini layout without a picture the two levels sit one above the other, each with its reading (`levels: stacked`). Set `levels: side_by_side` to put both on one line on a card 360px or wider, for a shorter card:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
levels: side_by_side
```

## Always show the LitterHopper status

A LitterHopper normally says nothing on the card until it needs you: a refill, a jam or a fault (`hopper_status: attention`). With `hopper_status: always` its state is always shown beside the robot's status, as a quiet line such as "LitterHopper ready" or "LitterHopper off".

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
hopper_status: always
```

It has no effect on a robot without a LitterHopper.

## Levels as a globe and a bin

By default the litter level and waste drawer are `bars`. With `gauges: tanks` they are drawn the way the Whisker app draws them: the drawer as a bin that fills from the bottom, and the litter as a globe that counts as full at the dashed line across its middle. Colours and warning signs are the same as the bars.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
gauges: tanks
```

It has no effect in the mini layout, which keeps the bars.

## Animate the globe while cleaning

With `animate_cleaning: true` the globe in the robot's picture turns while the robot is running a clean cycle, and the picture is still the rest of the time.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
animate_cleaning: true
```

- It is drawn for the standard Litter-Robot 5 only. Other robots, a Litter-Robot 5 Pro, and a device the card cannot identify keep their picture.
- It shows on the full card, not in the mini layout.
- It shows that a cycle is running. It does not follow the globe's real position, and the loop is not a progress bar.
- The picture stays as it is when the browser asks for reduced motion, when the card is off screen or its tab is hidden, and where the clip cannot play. The clip (about 100 KB) is fetched only when a cycle starts.
