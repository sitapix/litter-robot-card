# Layout and picture

Choose the [Full or Compact layout](../FEATURES.md#layouts) in the [visual editor](../CONFIGURATION.md#visual-editor). For a wall tablet, [try Compact in the demo](../demo/index.html#card=compact&tab=layout). To keep activity and graphs on a shorter card, use Full [without the picture](#without-the-picture).

For YAML, start with [your robot’s device ID](../INSTALLATION.md#add-a-card). See the [robot settings](OPTIONS.md#layout) for each layout’s defaults.

## Picture

Open **Robot picture** and [choose a size](OPTIONS.md#picture). To change the [picture](../FEATURES.md#robot-picture) alone, use [`artwork`](OPTIONS.md#artwork) for the model and [`hopper_artwork`](OPTIONS.md#hopper_artwork) for the hopper.

To put a large picture on the right of a left-to-right dashboard, set [`picture_side`](OPTIONS.md#picture_side) to `end`.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture_side: end
```

## Without the picture

Select **None** to hide the picture and its settings. You keep the action buttons and [activity panel](../FEATURES.md#activity-panel).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture: none
```

[Preview the card without a picture](../demo/index.html#tab=picture&picture=none). Choose **Large** to compare the two heights.

## Hide pets

To keep the [household’s pets](../FEATURES.md#activity-and-pets) on one [pet card](../PET-QUICK-START.md), turn off [the pet list](OPTIONS.md#show_pets) and [both graphs](GRAPHS.md#presentation) on each robot. Check the [activity panel](../FEATURES.md#activity-panel) for completed cycles.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
show_pets: false
weight: { presentation: 'off' }
visits: { presentation: 'off' }
```

## Start with details open

The [activity panel](../FEATURES.md#activity-panel) starts closed. It expands in the card on desktop and opens full screen on phones. Choose [`details: expanded`](OPTIONS.md#details) to start with it open in the card on every screen, or [`details: collapsed`](OPTIONS.md#details) to expand in place on phones too.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
details: expanded
```

[Try this layout in the demo](../demo/index.html#tab=details&details=expanded) and use **Open details** to compare it with a sheet.

## Picture in Compact

Choose [`picture: small`](OPTIONS.md#picture) to add a thumbnail beside the name. With a picture, the gauges sit below the heading until the card reaches 680 px wide.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
```

## Action buttons

Open **Actions & controls** to choose how you reach [your robot’s controls](INTERACTIONS.md).

| [`show_actions`](OPTIONS.md#show_actions) | [`show_controls`](OPTIONS.md#show_controls) | Where to find the actions                                                                            |
| ----------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `true`                                    | `true`                                      | **Start cycle** and, on supported models, **Mark drawer empty** on the card. Use **⋯** for settings. |
| `true`                                    | `false`                                     | Action buttons on the card, no **⋯** menu.                                                           |
| `false`                                   | `true`                                      | Action buttons at the top of **⋯ → Device controls**.                                                |
| `false`                                   | `false`                                     | No action buttons or **⋯** menu.                                                                     |

Use [`button_style`](OPTIONS.md#button_style) for the main action button and [`controls_style`](OPTIONS.md#controls_style) for the panel. To keep both on a compact card, use these settings.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
show_actions: true
show_controls: true
```

## Levels side by side in Compact

To put two bars on one row, hide the picture and choose **Levels & status → Level gauges → Bars**. Select **Side by side** under **Levels**.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
gauges: bars
levels: side_by_side
```

In a narrow column, the percentages sit below their labels. If the readings still need more room, the bars stack.

## Always show the LitterHopper status

To add normal readings to the [LitterHopper warnings and faults](../FEATURES.md#litterhopper-chip), set [`hopper_status: always`](OPTIONS.md#hopper_status) to see readings such as **LitterHopper ready** and **LitterHopper off** on either layout. You need a hopper status or connection sensor.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
hopper_status: always
```

## Levels as a globe and a bin

Choose [`gauges: tanks`](OPTIONS.md#gauges) on the full card to match Compact. Read the waste bin from the bottom up. For litter, the dashed line across the middle of the globe marks a full supply.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
gauges: tanks
```

Both layouts use the same [warning thresholds](../FEATURES.md#litter-and-waste-levels).
