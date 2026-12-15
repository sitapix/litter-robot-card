# Examples

Replace `YOUR_DEVICE_ID` with the [ID from your robot’s device page](../INSTALLATION.md#add-a-card). For graphs and reminders, use the entity IDs from your Home Assistant.

## Minimal

See the [robot quick start](../index.md#quick-start) or [pet quick start](../PET-QUICK-START.md) for the shortest working card.

## Custom title

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
title: Cat HQ
```

## Robot color

Use [`color`](OPTIONS.md#color) to match your [robot picture](../FEATURES.md#robot-picture) to the finish in your home. Leave out [`artwork`](OPTIONS.md#artwork) to use your robot’s model.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
color: black
```

![Litter-Robot 3, 4, 5, 5 Pro and Evo in the white finishes above and black finishes below.](../assets/robot-color-comparison.webp)

Compare the LR3 finishes on the [globe interior](../assets/lr3-globe-detail.webp) and [step and drawer](../assets/lr3-drawer-detail.webp). Both [LR4 drawer steps](../assets/lr4-drawer-step.webp) have a black rubber insert. On the [Evo](../assets/evo-drawer-detail.webp), look for the controls above the drawer.

## Without the picture

[Hide the picture](LAYOUT.md#without-the-picture) and keep the [activity panel](../FEATURES.md#activity-panel).

## Picture on the right

[Move a large picture to the right](LAYOUT.md#picture) on a left-to-right dashboard.

## Details open, levels as tanks

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
details: expanded
gauges: tanks
```

## Compact layout

Try the [Compact example](OPTIONS.md#compact-layout) for a wall tablet. Add [`gauges: bars`](OPTIONS.md#gauges) if you prefer bars to tanks.

### Add a thumbnail and action buttons

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
show_actions: true
```

### Add a cleaning reminder

[Create a toggle](CLEANING-REMINDER.md#add-the-reminder) for the upstairs robot.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
title: Upstairs
cleaning_entity: input_boolean.litter_robot_needs_cleaning
```

## Pet weight history graph

Choose [sensors](GRAPHS.md#entities) for a [history graph](../FEATURES.md#pet-graphs) of the last week.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: history
  entities:
    - sensor.kitty_weight
    - sensor.mittens_weight
  hours_to_show: 168
```

![Seven days of weight readings for Kitty and Mittens.](../assets/history.webp)

## Pet weight statistics graph

Compare each cat’s daily average, highest and lowest weights over 30 days.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  entities:
    - sensor.kitty_weight
    - sensor.mittens_weight
  days_to_show: 30
  period: day
  stat_types:
    - mean
    - max
    - min
  chart_type: line
```

![Daily weight statistics for each cat.](../assets/statistics.webp)

To stack the daily averages, choose [`chart_type: line-stack`](GRAPHS.md#chart_type).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  chart_type: line-stack
  stat_types:
    - mean
```

![The lower line shows Kitty’s weight. The upper line shows Kitty and Mittens’ combined weight.](../assets/line-stack.webp)

To hide the graph, omit [`weight`](OPTIONS.md#weight) or set its [display](GRAPHS.md#presentation) to `'off'`.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: 'off'
```

## Pet visits graph

Give each cat a bar for each of the last 14 days. Omit [`entities`](GRAPHS.md#entities) to include all cats with a `visits_today` sensor.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: statistics
  entities:
    - sensor.ellie_visits_today
    - sensor.mittens_visits_today
  days_to_show: 14
  chart_type: bar
```

For a [seven-day trend](../FEATURES.md#pet-graphs), choose [`presentation: trend`](GRAPHS.md#presentation).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: trend
```

To see each change in the visit counters over 48 hours, use a history graph.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: history
  hours_to_show: 48
```

To hide the graph, omit [`visits`](OPTIONS.md#visits) or set its [display](GRAPHS.md#presentation) to `'off'`.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: 'off'
```

## Collapsible graphs

Set [`collapsed: true`](GRAPHS.md#collapsed) for both graphs. Tap a heading to open one.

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

List [robot stats](../FEATURES.md#robot-stats) in the order you want to read them.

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

Add the [hopper’s status](STATS.md#hopper_status) and [connection](STATS.md#hopper_connected) to the [activity panel](../FEATURES.md#activity-panel).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - hopper_status
  - hopper_connected
```

The top-level [`hopper_status`](OPTIONS.md#hopper_status) controls the [LitterHopper chip](../FEATURES.md#litterhopper-chip). [Show the chip even when the hopper is ready](LAYOUT.md#always-show-the-litterhopper-status).
