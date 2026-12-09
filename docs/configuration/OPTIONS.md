# Configuration options

| Option             | Type     | Description                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `device_id`        | string   | **Required.** Home Assistant device id for the Litter-Robot.                                                                                                                                                                                                                                                                                                                                              |
| `title`            | string   | Optional. Overrides the card heading; defaults to the device name.                                                                                                                                                                                                                                                                                                                                        |
| `cleaning_entity`  | string   | Optional. Entity (`input_boolean`, `alert`, `binary_sensor`, or `switch`) whose active state shows a "needs cleaning" header badge. See [Cleaning reminder](CLEANING-REMINDER.md).                                                                                                                                                                                                                        |
| `layout`           | string   | Optional. `full` (default) is the whole card; `mini` is the name, status and levels for wall-mount and small dashboards. See [Mini layout](#mini-layout) below.                                                                                                                                                                                                                                           |
| `picture`          | string   | Optional. The robot picture: `auto` (default) is `large` on the full card and `none` on mini; `large` puts it down one side with the levels stacked beside it; `small` is a thumbnail beside the name; `none` leaves it out. Mini has room for the thumbnail only, so it draws `large` as `small`. A full card narrower than about 336px always shows the thumbnail. See [Layout and picture](LAYOUT.md). |
| `picture_side`     | string   | Optional. Side a `large` picture takes: `start` (default) or `end`. That is left and right on a left-to-right dashboard; a right-to-left one mirrors them.                                                                                                                                                                                                                                                |
| `artwork`          | string   | Optional. Robot shown in the picture: `auto` (default) for the device's own model, or `lr3`, `lr4`, `lr5`, `lr5-pro` or `lre` to show another. Only the picture changes: the ramp, LitterHopper artwork and globe animation follow the robot shown, and everything else follows the real one.                                                                                                             |
| `color`            | string   | Optional. Robot artwork color: `white` (default) or `black`.                                                                                                                                                                                                                                                                                                                                              |
| `ramp`             | string   | Optional. Ramp drawn in the robot picture for Litter-Robot 4, 5 and 5 Pro: `none` (default) for the built-in step only, `match` for a ramp matching the robot color, or `white` or `black` to set the ramp color independently.                                                                                                                                                                           |
| `hopper_artwork`   | string   | Optional. LitterHopper shown in the LR4, LR5 and LR5 Pro picture. `auto` (default) follows a connection reading, or a fitted hopper status when the connection sensor is absent. Unconfirmed installations start bare. Choose `installed` or `none` to set the picture yourself. Works independently of `ramp` and of `hopper_status`.                                                                    |
| `animate_cleaning` | boolean  | Optional. Turn the globe in the picture while the robot cleans: a standard Litter-Robot 5, on the full card only. Defaults to `false`. See [Animate the globe while cleaning](LAYOUT.md#animate-the-globe-while-cleaning).                                                                                                                                                                                |
| `gauges`           | string   | Optional. How the full card draws the litter and waste levels: `bars` (default) or `tanks`, a globe and a bin as the Whisker app draws them. Mini keeps the bars.                                                                                                                                                                                                                                         |
| `levels`           | string   | Optional. Levels on the mini layout without a picture: `stacked` (default) puts one above the other, each with its reading; `side_by_side` puts both on one line on a card 360px or wider, for a shorter card.                                                                                                                                                                                            |
| `actions`          | string   | Optional. **Start cycle**, **Mark drawer empty** and the ⋯ Device controls button: `auto` (default) shows them on the full card and hides them on mini; `shown` or `hidden` sets them for either layout.                                                                                                                                                                                                  |
| `controls_style`   | string   | Optional. Where the ⋯ button opens Device controls: `card` (default) over the card, `auto` a sheet on phones and a popover on larger screens, `popover` or `sheet` always that one. See [Device controls](#device-controls) below.                                                                                                                                                                        |
| `button_style`     | string   | Optional. How the main action button is drawn: `tinted` (default) is grey like the other button, with its label in the accent colour; `filled` has the accent colour as its background with a white label.                                                                                                                                                                                                |
| `hopper_status`    | string   | Optional. When the LitterHopper's state shows beside the robot's status: `attention` (default) only when it needs you, `always` whatever its state. See [LitterHopper badge](../FEATURES.md#litterhopper-badge).                                                                                                                                                                                          |
| `details`          | string   | Optional. Whether the **Details** row (pets, today's visits, graphs and stats) starts `collapsed` (default) or `expanded`. The full card only.                                                                                                                                                                                                                                                            |
| `show_pets`        | boolean  | Optional. List each pet in the details with its visits and weight, and today's visits. Defaults to `true`.                                                                                                                                                                                                                                                                                                |
| `stats`            | string[] | Optional. Stats in the details, in display order. An empty list shows none. See [Stats](#stats) below.                                                                                                                                                                                                                                                                                                    |
| `weight`           | object   | Optional. Pet weight graph options. See [Pet weight graph](#pet-weight-graph) below.                                                                                                                                                                                                                                                                                                                      |
| `visits`           | object   | Optional. Pet visits graph options (daily litter box visits per cat). See [Pet visits graph](#pet-visits-graph) below.                                                                                                                                                                                                                                                                                    |

### Robot picture

In the card editor, open **Robot picture**. In the demo, open **Picture**. Choose the robot model and **Robot color**, then use **Ramp** on a Litter-Robot 4, 5, or 5 Pro. On the mini layout, choose the small picture to see these choices.

| Ramp choice        | What the picture shows                        |
| ------------------ | --------------------------------------------- |
| Built-in step only | The robot with its standard step.             |
| Match robot color  | A ramp that follows the selected robot color. |
| White ramp         | A white ramp on either robot color.           |
| Black ramp         | A black ramp on either robot color.           |

[Try a black Litter-Robot 4 with a white ramp in the demo.](https://sitapix.github.io/litter-robot-card/demo/#tab=picture&model=lr4&color=black&ramp=white)

### Device controls

By default the ⋯ button turns the card over to its **Device controls**. With `controls_style` they open in a layer of their own and the card stays as it is underneath.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
controls_style: auto
```

| Value     | Opens                                                 |
| --------- | ----------------------------------------------------- |
| `card`    | Over the card (default).                              |
| `auto`    | A sheet on a phone, a popover on a tablet or desktop. |
| `popover` | Always a popover.                                     |
| `sheet`   | Always a sheet.                                       |

- The popover stands beside the ⋯ button: below it where there is room, otherwise above or to a side, shortened and scrolling if it has to be. Click outside it, press Escape or use its close button to dismiss it. Where no side has room it sits at the foot of the screen.
- The sheet rises from the foot of the screen. Pull it down by its title, or from the list once that is at its top, and let go: past half way, or flicked, it goes; otherwise it springs back.

A layer of its own suits the mini layout and short cards, where the controls would otherwise have little room.

### Theming

The card takes its text and background colours from your Home Assistant theme. Three more variables are its own, for a theme to set:

| Variable                       | What it changes                                                                                                    | Default                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `litter-robot-accent-color`    | The accent: the main action button's label (its fill with `button_style: filled`), links, sliders and focus rings. | System blue: `#005cc8` on a light theme, `#0091ff` on a dark one (`#5cb8ff` with increased contrast). The filled button uses `#1e6ef4`. |
| `litter-robot-on-accent-color` | Text drawn on the accent fill: the filled main button's label, and a row while it has keyboard focus.              | `#fff`                                                                                                                                  |
| `litter-robot-card-radius`     | The card's corner radius.                                                                                          | `40px` where the browser draws continuous (iOS-style) corners, `24px` elsewhere.                                                        |

Set them in a theme like any other theme variable, without the leading `--`:

```yaml
# in your themes file, for example themes/litter-robot.yaml
Litter-Robot orange:
  litter-robot-accent-color: '#ff9500'
  litter-robot-on-accent-color: '#000'
  litter-robot-card-radius: 16px
```

Pick a theme for one dashboard view or for your profile as usual. A theme with light and dark `modes` can give each its own accent. The card's other custom properties are internal and may change between versions; only these three are meant to be set.

## Mini layout

![The mini layout in light mode, and in dark mode with the small picture and the action buttons](../assets/mini.webp)

Set `layout: mini` for a compact, low-profile card built for wall-mount and small dashboards:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
```

The mini card keeps the **device name**, with the status text and icon on a line under it — plus the [cleaning](CLEANING-REMINDER.md) and LitterHopper badges when configured — and the **litter and waste gauges**, which stretch to the full card width.

Set `picture: small` to keep a small robot picture at the leading edge, and `actions: shown` for **Start cycle**, **Mark drawer empty**, and the Device controls menu:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: mini
picture: small
actions: shown
```

Without a picture, `levels: side_by_side` puts both levels on one line for a shorter card.

Omitted in mini: the details (pets, today's visits, both pet graphs and the stats), and the `tanks` gauges. Because those do nothing here, the visual editor hides their options while the layout is mini.

Want the full card without the tall robot picture instead? Use [`picture: none`](LAYOUT.md#without-the-picture).

### Stats

Values for `stats`:

- `scoops_saved`
- `total_cycles`
- `status_changed`
- `last_seen`
- `pet_weight`
- `status`
- `litter_level`
- `waste_drawer`
- `hopper_status`
- `hopper_connected`

`hopper_status` and `hopper_connected` appear when the LitterHopper entities are available on an LR4 or LR5.

More detail in [Stats](STATS.md).

### Pet weight graph

Weight history is optional in **Activity & details**. In the card editor, open **Weight history** and set **Display** to **7-day trend**. Each pet gets a line showing daily average weights for the last seven completed days. Tap a pet for dates and exact readings. Missing readings leave a gap.

Choose **History graph** or **Statistics graph** for Home Assistant's own charts. In YAML, `presentation` sets the display:

```yaml
weight:
  presentation: trend
```

The `weight` settings are listed below. A setting not in this list is refused, so a typo shows as an error rather than being ignored.

| Key             | Type     | Display             | Description                                                                                                                  |
| --------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `presentation`  | string   | all                 | `off` (default), `trend` for the 7-day trend, `history` for the history graph, or `statistics` for the statistics graph.     |
| `entities`      | string[] | all                 | Optional. Weight sensor entity ids to plot. When omitted, the card auto-detects per-cat weight sensors from the integration. |
| `collapsed`     | boolean  | all                 | Optional. Start the titled collapsible section closed. Defaults to `false` (starts open).                                    |
| `hide_names`    | boolean  | history, statistics | Optional. History graph: hide entity names. Statistics graph: hide the legend. Defaults to `false`.                          |
| `hours_to_show` | number   | history             | Optional. Hours of history to show. Defaults to `168` (7 days).                                                              |
| `days_to_show`  | number   | statistics          | Optional. Days of statistics to show. Defaults to `30`.                                                                      |
| `period`        | string   | statistics          | Defaults to `day`. Also accepts `auto`, `5minute`, `hour`, `week`, or `month`.                                               |
| `stat_types`    | string[] | statistics          | Defaults to `mean`, `max`, and `min`. Also accepts `state`, `change`, and `sum`.                                             |
| `chart_type`    | string   | statistics          | Optional. Chart style: `line` (default), `line-stack`, `bar`, or `bar-stack`.                                                |

#### History graph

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

#### Statistics graph

Plots long-term statistics, which is ideal for spotting weight trends over weeks or months.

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

### Pet visits graph

Choose **7-day trend** in the editor's **Visit history** section to show each pet's daily counts as bars. The total covers the recorded days. A short dash marks a recorded zero, and a gap marks a missing day. Tap a pet to see each date and its reading.

**Statistics graph** opens Home Assistant's statistics chart. Its default is stacked daily bars using the change in each pet's `visits_today` counter. **History graph** plots the counters themselves.

The `visits` settings are listed below. As with `weight`, a setting not in this list is refused.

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

Enable weekly visit history using the auto-detected pets.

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

Use plain `bar` (as above) to give each cat its own bar instead of stacking them.

Hide it entirely:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: off
```

#### Whole-number axis

Visits are whole numbers, but when your busiest day is only 1–3 visits, Home Assistant's graph can label the axis `0.5`, `1.5` and so on. Turn on `whole_numbers` to keep the labels on whole numbers:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: statistics
  whole_numbers: true
```

The axis then starts at 0 and always goes up to at least 4, growing taller on busier days. Low-visit cats get shorter bars in exchange for cleaner labels. It works on the [pet card](PET-CARD.md) too, and you can turn it on in the visual editor under **Visit history** → **Whole-number axis**.

#### Collapsible sections

Each graph sits in its own titled section ("Pet weight", "Pet visits") that you can click to open and close. Set `collapsed: true` to have a section start closed — useful when you want a graph available without making the card tall:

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

Expanding a section lasts for as long as the dashboard stays loaded; it returns to closed on the next refresh. Use `presentation: off` instead of `collapsed` if you never want the graph shown at all.
