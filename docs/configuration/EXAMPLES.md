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

The card detects the model (Litter-Robot 3, 4, 5, 5 Pro or Evo) automatically. You pick the color to match your unit. `white` is the default; on the LR3 it selects Beige, and `black` selects Grey.

![White and black finishes for Litter-Robot 3, 4, 5, 5 Pro, and Evo. The top row shows the white option and the bottom row shows black.](../assets/robot-color-comparison.webp)

These close-ups of the [globe interior](../assets/lr3-globe-detail.webp) and [step and drawer](../assets/lr3-drawer-detail.webp) show both LR3 finishes.

The LR4 has a black rubber insert on both the white and black drawer steps. [See both finishes and the step close-up.](../assets/lr4-drawer-step.webp)

On the Evo, the controls sit in the base above the waste drawer. [See the drawer and control panel in both finishes.](../assets/evo-drawer-detail.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
color: black
```

## Without the picture

The full card without the robot picture, for a shorter card on overview dashboards:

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

## Compact layout

![The compact layout in light mode, and in dark mode with the small picture and the action buttons](../assets/compact.webp)

Compact shows the name, status and two tanks by default. Add `gauges: bars` to use bars instead.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
```

With a small picture and the action buttons:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
show_actions: true
```

Compact with a cleaning reminder:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
title: Upstairs
cleaning_entity: input_boolean.litter_robot_needs_cleaning
```

## Pet weight history graph

The card finds each cat's weight sensor automatically. To choose which ones appear, list them:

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

The statistics graph plots the long-term mean, min and max, for spotting trends over weeks or months:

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

Turn the graph off:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: off
```

## Pet visits graph

With `presentation: statistics`, the card finds each cat's `visits_today` sensor automatically and plots daily totals as bars. To pick specific cats and a shorter window:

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

Turn the visits graph off:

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

The card lists the stats in the order you give them:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - total_cycles
  - status_changed
  - litter_level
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

Use this setting to keep the hopper’s state on a separate line below the robot’s status.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
hopper_status: always
```
