# Layout and picture

Choose **Full** or **Compact** at the top of the [visual editor](../CONFIGURATION.md#visual-editor). Open **Robot picture** to adjust the photo, **Levels & status** for the gauges and LitterHopper status, and **Actions & controls** for the buttons. The full layout also offers **Activity & details** and both graphs.

## Picture

`picture` sets the robot picture. Left out, it is `large` on the full card and `none` on Compact.

| Value    | Picture                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `large`  | Down one side of the card, with the levels stacked beside it.                                                                  |
| `medium` | At the start of the card, between the thumbnail and the large picture in size, with the name and the stacked levels beside it. |
| `small`  | A thumbnail beside the name, with the levels side by side.                                                                     |
| `none`   | No picture; the rest of the card stays.                                                                                        |

Compact has room for the thumbnail only, so the card draws `large` and `medium` as `small` there. A full card narrower than about 336px always shows the thumbnail.

A `large` picture takes the `start` side of the card by default. Set `picture_side: end` to put it on the other side:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture_side: end
```

On a left-to-right dashboard `start` is the left and `end` the right; a right-to-left one mirrors them.

## Without the picture

Drop the robot picture and keep everything else on the full card: status, quick actions, controls menu, gauges, pets, graphs and stats. This suits an overview dashboard where the full card is too tall.

Left to right: the default card, `picture: none`, and `picture: none` with a [cleaning reminder](CLEANING-REMINDER.md) active.

![The default card, the card without its picture, and the card without its picture with a cleaning reminder](../assets/hide-image.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture: none
```

The [compact layout](OPTIONS.md#compact-layout) is a title row plus gauges only. `picture: none` keeps every section and removes only the picture.

The `color`, `artwork`, `picture_side` and `hopper_artwork` options only change the picture, so the visual editor hides them while there is none.

## Hide pets

Each pet’s row shows its name, visits today and weight. Tap a reading to open its sensor. Hide the pet list and individual visits while keeping the robot’s completed cycles with this setting.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
show_pets: false
```

The weight and visits graphs have their own settings, `weight` and `visits`.

> For pet weight, set up the pet weight **graph** with the `weight` option. See [Pet weight graph](OPTIONS.md#pet-weight-graph).

> For pet visits, set up the visits graph with the `visits` option. See [Pet visits graph](OPTIONS.md#pet-visits-graph).

## Start with details open

The full card opens **Activity & details** in a sheet over the dashboard. Set `details: collapsed` to open the list inline on tap or `details: expanded` to keep it visible from the start.

![The card with Details open: pets, today, weight and visit history, and totals](../assets/details.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
details: expanded
```

## Picture in Compact

In [Compact](OPTIONS.md#compact-layout), set `picture: small` to add a thumbnail beside the name and status. The gauges sit below them. On cards at least 680 px wide, the gauges sit alongside the heading.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
```

The `color` option picks the picture as usual.

## Action buttons

`show_actions` shows or hides the **Start cycle** and **Mark drawer empty** buttons, and `show_controls` shows or hides the ⋯ **Device controls** button. Both are on by default in Full and off in Compact. To show both on a Compact card, use the following settings.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
show_actions: true
show_controls: true
```

Set `show_controls: false` to keep the two buttons without the ⋯ button, or `show_actions: false` to keep only the ⋯ button; the two buttons then sit at the top of the device controls, so a cycle can still be started from the card. Set both to `false` for a full card that only reports. `button_style` styles the action buttons and `controls_style` says where the device controls open, so the visual editor hides each while its button is hidden.

## Levels side by side in Compact

Compact starts with tanks. They share a line when both fit and stack when space is tight.

For bars, choose **Bars** under **Level gauges** in the editor or turn off **Levels as tanks** in the demo. Without a picture, the bars start stacked. Set `levels: side_by_side` for a shorter card. In narrow columns each percentage sits below its label. The bars stack if the two readings no longer fit.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
gauges: bars
levels: side_by_side
```

## Always show the LitterHopper status

The hopper has its own line below the robot’s status on both layouts. A robot can be **Ready** while the next line says **Refill LitterHopper**. By default (`hopper_status: attention`), the line appears only when the hopper needs attention. Choose `always` to see everyday readings such as **LitterHopper ready** or **LitterHopper off** too.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
hopper_status: always
```

It has no effect on a robot without a LitterHopper.

## Levels as a globe and a bin

The full card starts with bars. To use the same tanks as Compact, set `gauges: tanks`. The waste bin fills from the bottom. The litter globe counts as full at the dashed line across its middle, as in the Whisker app. The colours and warning signs match the bars.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
gauges: tanks
```

Both layouts accept `gauges: bars` and `gauges: tanks`, with or without a picture.
