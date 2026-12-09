# Examples

## Minimal

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

## Custom title

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
title: Cat HQ
```

## Robot color

The model (Litter-Robot 3, 4, 5, 5 Pro, or Evo) is auto-detected; pick the color to match your unit (`white` is the default; on the LR3 it selects Beige, and `black` selects Grey).

![White and black finishes for Litter-Robot 3, 4, 5, 5 Pro, and Evo. The top row shows the white option and the bottom row shows black.](../assets/robot-color-comparison.webp)

Both LR3 finishes are shown in these close-ups of the [globe interior](../assets/lr3-globe-detail.webp) and [step and drawer](../assets/lr3-drawer-detail.webp).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
color: black
```

## Without the picture

The full card without the robot picture — a shorter card for overview dashboards:

![The default card, the card without its picture, and the card without its picture with a cleaning reminder](../assets/hide-image.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture: none
```

## Picture on the right

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
picture_side: end
```

## Details open, levels as tanks

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
details: expanded
gauges: tanks
```

## Mini layout

![The mini layout in light mode, and in dark mode with the small picture and the action buttons](../assets/mini.webp)

A compact card for wall-mount dashboards — name, status, and the two gauges.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
```

With a small picture and the action buttons:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
picture: small
actions: shown
```

Mini pairs well with a cleaning reminder:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
title: Upstairs
cleaning_entity: input_boolean.litter_robot_needs_cleaning
```

## Pet weight history graph

Auto-detects per-cat weight sensors. List them explicitly to control which appear:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: history
  entities:
    - sensor.tuna_weight
    - sensor.mittens_weight
  hours_to_show: 168
```

## Pet weight statistics graph

Plots long-term statistics (mean/min/max) — great for spotting trends over weeks or months:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  days_to_show: 30
  period: day
  stat_types:
    - mean
    - max
    - min
  chart_type: line
```

Stacked line chart:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  chart_type: line-stack
  stat_types:
    - mean
```

Hide the graph entirely:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: off
```

## Pet visits graph

With `presentation: statistics`, auto-detects the per-cat `visits_today` sensors and plots daily totals as bars. To pick specific cats and a shorter window:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: statistics
  entities:
    - sensor.tuna_visits_today
    - sensor.mittens_visits_today
  days_to_show: 14
  chart_type: bar
```

Watch the last couple of days hour by hour with the history graph instead:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: history
  hours_to_show: 48
```

Hide the visits graph entirely:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: off
```

## Collapsible graphs

Keep both graphs on the card but start them closed, so the card stays compact:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  collapsed: true
visits:
  presentation: statistics
  collapsed: true
```

## Custom stats

Order matters:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - total_cycles
  - status_changed
  - pet_weight
  - last_seen
```

## LitterHopper stats

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - hopper_status
  - hopper_connected
```

To show the hopper's state beside the robot's status at all times, not only when it needs you:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
hopper_status: always
```
