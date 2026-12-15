# Configuration options

| Option                 | Type     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `device_id`            | string   | **Required.** Home Assistant device id for the Litter-Robot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `title`                | string   | Optional. Overrides the card heading; defaults to the device name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `cleaning_entity`      | string   | Optional. Entity (`input_boolean`, `alert`, `binary_sensor`, or `switch`) whose active state shows a "needs cleaning" header badge. See [Cleaning reminder](CLEANING-REMINDER.md).                                                                                                                                                                                                                                                                                                                                                                        |
| `layout`               | string   | Optional. `full` (default) is the whole card; `compact` is the name, status and levels for wall-mount and small dashboards. See [Compact layout](#compact-layout) below.                                                                                                                                                                                                                                                                                                                                                                                  |
| `picture`              | string   | Optional. The robot picture. Left out, it is `large` on the full card and `none` on Compact. `large` puts it down one side with the levels stacked beside it; `medium` sets it at the start of the card with the name and the stacked levels beside it, at a size between the two; `small` is a thumbnail beside the name; `none` leaves it out. Compact only has room for the thumbnail, so the card draws `large` and `medium` as `small` there. A full card narrower than about 336px always shows the thumbnail. See [Layout and picture](LAYOUT.md). |
| `picture_side`         | string   | Optional. The side a `large` picture takes: `start` (default) or `end`, meaning left and right on a left-to-right dashboard. A right-to-left dashboard mirrors them.                                                                                                                                                                                                                                                                                                                                                                                      |
| `artwork`              | string   | Optional. Robot shown in the picture: `auto` (default) for the device's own model, or `lr3`, `lr4`, `lr5`, `lr5-pro` or `lre` to show another. This changes the picture only: the LitterHopper artwork goes with the robot shown, and everything else comes from the real one.                                                                                                                                                                                                                                                                            |
| `color`                | string   | Optional. Robot artwork color: `white` (default) or `black`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hopper_artwork`       | string   | Optional. LitterHopper shown in the LR4, LR5 and LR5 Pro picture. `auto` (default) follows the hopper connection sensor or, without that sensor, a hopper status that reports one fitted. Until a reading confirms a hopper, the picture shows none. Choose `installed` or `none` to set the picture yourself. Separate from `hopper_status`.                                                                                                                                                                                                             |
| `gauges`               | string   | Optional. Choose `bars` or `tanks` (a globe for litter and a bin for waste). The full layout defaults to `bars` and Compact defaults to `tanks`.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `levels`               | string   | Optional. On Compact with `gauges: bars` and no picture, `stacked` (default) puts one bar above the other. Use `side_by_side` to keep the two bars together wherever they fit. In narrow columns the readings sit below their labels. Tanks share a line whenever they fit.                                                                                                                                                                                                                                                                               |
| `show_actions`         | boolean  | Optional. Show the **Start cycle** and **Mark drawer empty** buttons on the card. Hidden, they sit in the ⋯ device controls instead. Left out, the full card shows them and Compact hides them.                                                                                                                                                                                                                                                                                                                                                           |
| `show_controls`        | boolean  | Optional. Show the ⋯ Device controls button. Left out, the full card shows it and Compact hides it.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `controls_style`       | string   | Optional. Where the ⋯ button opens Device controls: `card` (default) over the card, `popup` a sheet on phones and a popover on larger screens, `popover` or `sheet` always that one. See [Device controls](#device-controls) below.                                                                                                                                                                                                                                                                                                                       |
| `button_style`         | string   | Optional. How the card draws the main action button: `tinted` (default) is grey like the other button, with its label in the accent colour; `filled` has the accent colour as its background with a white label.                                                                                                                                                                                                                                                                                                                                          |
| `hopper_status`        | string   | Optional. The LitterHopper has its own line below the robot’s status. Choose `attention` (default) for warnings and faults or `always` for all states. See [LitterHopper badge](../FEATURES.md#litterhopper-badge).                                                                                                                                                                                                                                                                                                                                       |
| `show_timing`          | boolean  | Show the estimated time until cleaning and the end of an active sleep window when available. Defaults to `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `show_filter_reminder` | boolean  | Show **Replace filter** when the reported replacement time arrives. Defaults to `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `details`              | string   | On Full, open activity and details in a `sheet` (default) over the dashboard, or inline. Choose `collapsed` to start inline details closed or `expanded` to start them open.                                                                                                                                                                                                                                                                                                                                                                              |
| `show_activity`        | boolean  | Show today’s completed cycles and visits from the listed pets on Full. Defaults to `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `show_pets`            | boolean  | List pets with their visits and weight. Setting this to `false` also hides individual visits. Completed cycles remain available. Defaults to `true`.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `stats`                | string[] | Optional [stats](#stats) in display order. No stats appear until you choose them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `weight`               | object   | Optional. Pet weight graph options. See [Pet weight graph](#pet-weight-graph) below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `visits`               | object   | Optional. Pet visits graph options (daily litter box visits per cat). See [Pet visits graph](#pet-visits-graph) below.                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Robot picture

In the card editor, open **Robot picture**. In the demo, open **Picture**. Choose the robot model and **Robot color**, then set **LitterHopper artwork** for a Litter-Robot 4, 5, or 5 Pro. On the compact layout, choose the small picture to see these choices.

[Try a black Litter-Robot 4 in the demo.](../demo/#tab=picture&model=lr4&color=black)

## Device controls

By default, ⋯ opens **Device controls** over the card. The card stays the same height. Scroll inside it to reach the remaining settings. To open settings in a separate layer, use `controls_style`.

With `show_actions: false` and `show_controls: true`, the actions move into ⋯. Turn both off for a display without action buttons. **Mark drawer empty** appears only when the robot has a reset button for the drawer.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
controls_style: popup
```

| Value     | Opens                                                 |
| --------- | ----------------------------------------------------- |
| `card`    | Over the card (default).                              |
| `popup`   | A sheet on a phone, a popover on a tablet or desktop. |
| `popover` | Always a popover.                                     |
| `sheet`   | Always a sheet.                                       |

- The popover opens beside the ⋯ button: below it if there is room, otherwise above it or to one side, shortened to fit and scrolling when it has to. If no side has room, it sits at the foot of the screen. To dismiss it, click outside it, press Escape or use its close button.
- The sheet rises from the foot of the screen. To dismiss it, pull it down by its title, or by the list once the list is scrolled to its top, and let go. If you pulled it past half way or flicked it, the sheet closes; otherwise it springs back.

A separate layer suits the compact layout and short cards, which leave the controls little room on the card itself.

## Theming

The card takes its text and background colours from your Home Assistant theme. A theme can also set three variables of the card's own:

| Variable                       | What it changes                                                                                                    | Default                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `litter-robot-accent-color`    | The accent: the main action button's label (its fill with `button_style: filled`), links, sliders and focus rings. | `#005cc8` on a light theme, `#0091ff` on a dark one (`#5cb8ff` with increased contrast). The filled button uses `#1e6ef4`. |
| `litter-robot-on-accent-color` | Text drawn on the accent fill: the filled main button's label, and a row while it has keyboard focus.              | `#fff`                                                                                                                     |
| `litter-robot-card-radius`     | The card's corner radius.                                                                                          | `40px` where the browser draws continuous corners, `24px` elsewhere.                                                       |

Set them in a theme like any other theme variable, without the leading `--`:

```yaml
# in your themes file, for example themes/litter-robot.yaml
Litter-Robot orange:
  litter-robot-accent-color: '#ff9500'
  litter-robot-on-accent-color: '#000'
  litter-robot-card-radius: 16px
```

Apply the theme to one dashboard view or to your profile as usual. A theme with light and dark `modes` can give each mode its own accent. Set only these three: the card's other custom properties are internal and may change between versions.

## Compact layout

![The compact layout in light mode, and in dark mode with the small picture and the action buttons](../assets/compact.webp)

Choose **Compact** for a quick view of the robot on a wall tablet or shared dashboard.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
```

Compact is a layout of the robot card. It shows the name, status and available gauges. The litter globe and waste bin sit below the heading on small cards and beside it on cards at least 680 px wide. The gauges stack when they need more room. The card also shows [cleaning reminders](CLEANING-REMINDER.md) and LitterHopper updates when configured.

**Last seen** appears below **Offline** when the robot reports a time. Compact makes room for that line only while it’s visible. Hover over a status for troubleshooting advice, or use Full to keep the instructions visible.

Set `picture: small` to keep a small robot picture at the leading edge, `show_actions: true` for **Start cycle** and **Mark drawer empty**, and `show_controls: true` for the ⋯ Device controls button:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
show_actions: true
show_controls: true
```

Choose **Bars** under **Level gauges** or set `gauges: bars` to use bars. Without a picture, you can also [put the bars side by side](LAYOUT.md#levels-side-by-side-in-compact).

Compact leaves out the details, so the visual editor hides the settings for pets, today's visits, graphs and stats.

For the full card without the tall robot picture, use [`picture: none`](LAYOUT.md#without-the-picture).

## Activity and timing

Tap the row below the levels to open the sheet. **Today** lists the latest events first. A completed cycle comes from this robot’s recorded change from cleaning to a settled state. Visits come from the household’s pet counters, which can cover multiple robots. The list starts at midnight in Home Assistant’s time zone. The card reads history only while the list is open.

To show just the robot’s cycles, set `show_pets: false` and leave graphs and stats off. To remove the row, also set `show_activity: false`.

While the robot waits after a visit, the card estimates minutes remaining from the start of the wait and the cycle delay. If the delay changes during the wait, the estimate expires, or the readings are missing, the card says **Waiting to clean**. During sleep, it shows the reported end time only while that time is still ahead. Turn off `show_timing` to keep the short status.

## Stats

Values for `stats`:

- `pet_weight`
- `next_filter_replacement`
- `scoops_saved`
- `total_cycles`
- `status_changed`
- `last_seen`
- `status`
- `litter_level`
- `waste_drawer`
- `hopper_status`
- `hopper_connected`

The editor offers only stats the selected robot reports. For example, `hopper_status` and `hopper_connected` appear when the robot reports those LitterHopper entities. Set `stats: []` to hide every stat. When activity, the pet list and graphs are also off, the row disappears.

See [Stats](STATS.md) for more on each.

## Pet weight graph

Weight history is an optional part of **Activity & details**. To show it, open **Weight history** in the card editor and set **Display** to **7-day trend**. The card draws a line for each pet with its daily average weight over the last seven completed days, leaving a gap wherever a reading is missing. Tap a pet for dates and exact readings.

Choose **History graph** or **Statistics graph** for Home Assistant's own charts. In YAML, `presentation` sets the display:

```yaml
weight:
  presentation: trend
```

The `weight` section takes the settings below. The card refuses a setting it doesn't know, so a typo shows as an error.

| Key             | Type     | Display             | Description                                                                                                                  |
| --------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `presentation`  | string   | all                 | `off` (default), `trend` for the 7-day trend, `history` for the history graph, or `statistics` for the statistics graph.     |
| `entities`      | string[] | all                 | Optional. Weight sensor entity ids to plot. When omitted, the card auto-detects per-cat weight sensors from the integration. |
| `collapsed`     | boolean  | all                 | Optional. Start the titled collapsible section closed. Defaults to `false` (starts open).                                    |
| `hide_names`    | boolean  | history, statistics | Optional. History graph: hide entity names. Statistics graph: hide the legend. Defaults to `false`.                          |
| `hours_to_show` | number   | history             | Optional. Hours of history to show. Defaults to `168` (7 days).                                                              |
| `days_to_show`  | number   | statistics          | Optional. Days of statistics to show. Defaults to `30`.                                                                      |
| `period`        | string   | statistics          | Optional. Defaults to `day`. Also accepts `auto`, `5minute`, `hour`, `week`, or `month`.                                     |
| `stat_types`    | string[] | statistics          | Optional. Defaults to `mean`, `max`, and `min`. Also accepts `state`, `change`, and `sum`.                                   |
| `chart_type`    | string   | statistics          | Optional. Chart style: `line` (default), `line-stack`, `bar`, or `bar-stack`.                                                |

### History graph

![Pet weight history graph](../assets/history.webp)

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

### Statistics graph

Plots long-term statistics, so you can spot weight trends over weeks or months.

![Pet weight statistics graph](../assets/statistics.webp)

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

Use a stacked chart (`line-stack` or `bar-stack`) to compare combined weight across cats:

![Stacked line statistics graph](../assets/line-stack.webp)

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
weight:
  presentation: statistics
  chart_type: line-stack
  stat_types:
    - mean
```

## Pet visits graph

Choose **7-day trend** in the editor's **Visit history** section to show each pet's daily counts as bars. The total covers the recorded days. A short dash marks a recorded zero, and a gap marks a missing day. Tap a pet to see each date and its reading.

**Statistics graph** shows Home Assistant's statistics chart, by default as stacked daily bars of the change in each pet's `visits_today` counter. **History graph** plots the counters themselves.

The `visits` section takes the settings below. As with `weight`, the card refuses a setting it doesn't know.

| Key             | Type     | Display             | Description                                                                                                                    |
| --------------- | -------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `presentation`  | string   | all                 | `off` (default), `trend`, `history`, or `statistics`.                                                                          |
| `entities`      | string[] | all                 | Optional. `visits_today` sensor entity ids to plot. When omitted, the card auto-detects them from the integration.             |
| `collapsed`     | boolean  | all                 | Optional. Start the titled collapsible section closed. Defaults to `false` (starts open).                                      |
| `hide_names`    | boolean  | history, statistics | Optional. History graph: hide entity names. Statistics graph: hide the legend. Defaults to `false`.                            |
| `whole_numbers` | boolean  | history, statistics | Optional. Keep the y-axis on whole numbers (no `0.5` ticks). See [Whole-number axis](#whole-number-axis). Defaults to `false`. |
| `hours_to_show` | number   | history             | Optional. Hours of history to show. Defaults to `168` (7 days).                                                                |
| `days_to_show`  | number   | statistics          | Optional. Days of statistics to show. Defaults to `30`.                                                                        |
| `period`        | string   | statistics          | Optional. Aggregation period: `day` (default), `auto`, `5minute`, `hour`, `week`, or `month`.                                  |
| `stat_types`    | string[] | statistics          | Optional. Statistic series to plot: `change` (default) or `sum`.                                                               |
| `chart_type`    | string   | statistics          | Optional. Chart style: `bar-stack` (default), `bar`, `line`, or `line-stack`.                                                  |

Turn on the 7-day visit trend for the auto-detected pets:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: trend
```

Pick specific cats and a shorter window:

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

Use plain `bar` (as above) to give each cat its own bar.

Turn the graph off:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: off
```

### Whole-number axis

Visits are whole numbers, but if your busiest day has 1–3 visits, Home Assistant's graph can label the axis `0.5`, `1.5` and so on. Turn on `whole_numbers` to keep the labels on whole numbers:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: statistics
  whole_numbers: true
```

The axis then starts at 0 and goes up to at least 4, growing taller on busier days. Cats with few visits get shorter bars in exchange for cleaner labels. The option works on the [pet card](PET-CARD.md) too. In the visual editor, turn it on under **Visit history** → **Whole-number axis**.

## Collapsible sections

Each graph sits in its own titled section ("Pet weight", "Pet visits") that you can click to open and close. Set `collapsed: true` to start a section closed, which keeps the graph within reach without making the card tall:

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

A graph keeps its open or closed state while its parent section is visible. Reopening the sheet or inline details restores the graph’s configured starting state. To remove the graph, use `presentation: off`.
