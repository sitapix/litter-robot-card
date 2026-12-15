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

On the LR3, [`color: white`](OPTIONS.md#color) selects Beige and [`color: black`](OPTIONS.md#color) selects Grey. [Try both finishes in the demo](../demo/index.html#model=lr3&tab=picture).

<div class="robot-finishes">
  <figure>
    <figcaption>Litter-Robot 3</figcaption>
    <img
      src="../robots/lr3-white.avif"
      width="128"
      alt="Beige Litter-Robot 3"
    />
    <img src="../robots/lr3-black.avif" width="128" alt="Grey Litter-Robot 3" />
  </figure>
  <figure>
    <figcaption>Litter-Robot 4</figcaption>
    <img
      src="../robots/lr4-white.avif"
      width="128"
      alt="White Litter-Robot 4"
    />
    <img
      src="../robots/lr4-black.avif"
      width="128"
      alt="Black Litter-Robot 4"
    />
  </figure>
  <figure>
    <figcaption>Litter-Robot 5</figcaption>
    <img
      src="../robots/lr5-white.avif"
      width="128"
      alt="White Litter-Robot 5"
    />
    <img
      src="../robots/lr5-black.avif"
      width="128"
      alt="Black Litter-Robot 5"
    />
  </figure>
  <figure>
    <figcaption>Litter-Robot 5 Pro</figcaption>
    <img
      src="../robots/lr5-pro-white.avif"
      width="128"
      alt="White Litter-Robot 5 Pro"
    />
    <img
      src="../robots/lr5-pro-black.avif"
      width="128"
      alt="Black Litter-Robot 5 Pro"
    />
  </figure>
  <figure>
    <figcaption>Litter-Robot Evo</figcaption>
    <img
      src="../robots/lre-white.avif"
      width="128"
      alt="White Litter-Robot Evo"
    />
    <img
      src="../robots/lre-black.avif"
      width="128"
      alt="Black Litter-Robot Evo"
    />
  </figure>
</div>

<details class="robot-closeups">
  <summary>Globe, step and drawer close-ups</summary>
  <figure class="globe">
    <figcaption>Litter-Robot 3 · Globe interior</figcaption>
    <span
      ><img
        src="../robots/lr3-white.avif"
        width="240"
        alt="Beige globe with a dark interior"
      /></span
    >
    <span
      ><img
        src="../robots/lr3-black.avif"
        width="240"
        alt="Grey globe with a dark interior"
      /></span
    >
  </figure>
  <figure>
    <figcaption>Litter-Robot 3 · Step and drawer</figcaption>
    <span
      ><img
        src="../robots/lr3-white.avif"
        width="240"
        alt="Recessed step above the beige drawer"
      /></span
    >
    <span
      ><img
        src="../robots/lr3-black.avif"
        width="240"
        alt="Recessed step above the grey drawer"
      /></span
    >
  </figure>
  <figure>
    <figcaption>Litter-Robot 4 · Drawer step</figcaption>
    <span
      ><img
        src="../robots/lr4-white.avif"
        width="240"
        alt="White step with a black rubber insert"
      /></span
    >
    <span
      ><img
        src="../robots/lr4-black.avif"
        width="240"
        alt="Black step with a black rubber insert"
      /></span
    >
  </figure>
  <figure class="evo">
    <figcaption>Litter-Robot Evo · Controls above the drawer</figcaption>
    <span
      ><img
        src="../robots/lre-white.avif"
        width="240"
        alt="Controls above the white drawer"
      /></span
    >
    <span
      ><img
        src="../robots/lre-black.avif"
        width="240"
        alt="Controls above the black drawer"
      /></span
    >
  </figure>
</details>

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

To stack the daily averages, choose [`chart_type: line-stack`](GRAPHS.md#chart_type). With two cats averaging 9 lb and 10 lb, the first line shows 9 lb and the second shows their combined 19 lb.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  chart_type: line-stack
  stat_types:
    - mean
```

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
