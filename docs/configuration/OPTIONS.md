# Configuration options

## `litter-robot-card`

Use `type: custom:litter-robot-card` for [one or more robots](../FEATURES.md#activity-and-pets). The [robot quick start](../index.md#quick-start) shows the smallest complete card. For cats alone, use the [pet card](PET-CARD.md#litter-robot-pet-card).

The card reports a configuration error if a setting has the wrong type or a value outside its choices. Use `true` and `false` for booleans. Home Assistant can add its own top-level keys. Check for typos there if a setting seems to have no effect.

### `device_id`

String · Required unless `robots` is set

Selects the [robot](../FEATURES.md#activity-and-pets). Copy its [device ID](../INSTALLATION.md#add-a-card). An empty string leaves the card waiting for a selection. For several robots, move this setting into the first entry under [`robots`](#robots).

### `robots`

List of robots · Required unless `device_id` is set

List **every robot** on the card in display order. The models can differ. Each entry needs a unique [`device_id`](#device_id). The card finds the model, picture, sensors and controls through Home Assistant.

```yaml
type: custom:litter-robot-card
robots:
  - device_id: YOUR_LR4_DEVICE_ID
    title: Hall
    color: black
  - device_id: YOUR_LR5_DEVICE_ID
    title: Laundry room
  - device_id: YOUR_LR5_PRO_DEVICE_ID
    title: Office
```

Set `title`, `color`, `artwork`, `hopper_artwork` and `cleaning_entity` inside the entry for the robot they describe. Keep the layout, actions, activity, stats and graph settings at the top level. A list with one entry uses the single-robot layout. The editor saves that selection as a top-level `device_id`.

[Try this combination in the demo](../demo/index.html#card=group&order=2,1,3&r2.waste=24&r2.status=ccp&r2.title=Hall&title=Laundry+room&r3.hopper=ready&r3.title=Office). A group starts with thumbnails, side-by-side bars and a **⋯** menu on each row. Set `show_actions: true` to show action buttons on the rows. Controls open in a popup by default, including when `controls_style` is `card`. You can also choose `sheet` or `popover`.

<img src="../assets/grouped-card.webp" width="440" alt="Hall is cleaning while Laundry room and Office are ready. Each Litter-Robot has its own litter and waste gauges above a shared Activity &amp; details button." />

Full includes one [activity panel](../FEATURES.md#activity-and-pets) with the household’s pets and visits. Each completed cycle names the robot that ran it. Each robot shows the selected stats it supports. Compact leaves the panel out.

### `title`

String · Default robot’s name

Sets the heading above the [status line](../FEATURES.md#robot-status). Leave the editor field blank to use the name in Home Assistant.

### `layout`

String · Default `full` · Choices `full`, `compact`

Selects the [layout](../FEATURES.md#layouts). Only Full includes the [activity panel](../FEATURES.md#activity-panel). See [Compact layout](#compact-layout) for a smaller card.

## Robot picture

[Try a black Litter-Robot 4](../demo/index.html#tab=picture&model=lr4&color=black) in the demo.

### `picture`

String · Full `large` · Compact `none` · Choices `large`, `medium`, `small`, `none`

Sets the [robot picture](../FEATURES.md#robot-picture). On Full, `large` fills one side, `medium` sits beside the name and gauges, and `small` puts a thumbnail beside the name. Compact and cards narrower than 336 px use a thumbnail for any visible size. Choose `none` to hide it.

### `picture_side`

String · Default `start` · Choices `start`, `end`

Places a large [picture](../FEATURES.md#robot-picture) at the start or end of a line. On a left-to-right dashboard, `end` puts it on the right. The sides reverse for right-to-left text.

### `artwork`

String · Default `auto` · Choices `auto`, `lr3`, `lr4`, `lr5`, `lr5-pro`, `lre`

Overrides [model detection](../FEATURES.md#robot-picture) for the picture. Use `lre` for Evo.

### `color`

String · Default `white` · Choices `white`, `black`

Sets the finish of the [robot picture](../FEATURES.md#robot-picture). On the LR3, `white` selects Beige and `black` selects Grey. [Compare the finishes](EXAMPLES.md#robot-color).

### `hopper_artwork`

String · Default `auto` · Choices `auto`, `installed`, `none`

Shows or hides the hopper in an LR4, LR5 or LR5 Pro [picture](../FEATURES.md#robot-picture). Automatic detection uses **Hopper connected** or, without that sensor, a confirmed hopper status. A missing reading preserves the last confirmed picture. The [LitterHopper chip](../FEATURES.md#litterhopper-chip) still follows the sensors.

## Levels and reminders

### `gauges`

String · Full `bars` · Compact `tanks` · Choices `bars`, `tanks`

Draws [levels](../FEATURES.md#litter-and-waste-levels) as bars or as a [globe and bin](LAYOUT.md#levels-as-a-globe-and-a-bin).

### `levels`

String · Default `stacked` · Choices `stacked`, `side_by_side`

Arranges the [gauges](../FEATURES.md#litter-and-waste-levels) in Compact with bars and no picture. [Side by side](LAYOUT.md#levels-side-by-side-in-compact) stacks the bars when space runs out.

### `hopper_status`

String · Default `attention` · Choices `attention`, `always`

Limits the [LitterHopper chip](../FEATURES.md#litterhopper-chip) to warnings and faults or [shows all readings](LAYOUT.md#always-show-the-litterhopper-status). For a row inside the activity panel, use the [hopper status stat](STATS.md#hopper_status).

### `show_timing`

Boolean · Default `true`

Includes the [time until cleaning and the end of sleep](../FEATURES.md#robot-status) when available.

### `show_filter_reminder`

Boolean · Default `true`

Shows the [filter reminder](../FEATURES.md#reminders) when replacement is due. The [filter date](STATS.md#next_filter_replacement) remains available as a stat.

### `cleaning_entity`

String · Default none

Sets the entity ID for the [cleaning reminder](../FEATURES.md#reminders). Tap **Needs cleaning** to open the entity. See [Set a cleaning reminder](CLEANING-REMINDER.md#add-the-reminder).

| Entity type                                  | States that show the reminder |
| -------------------------------------------- | ----------------------------- |
| `input_boolean`, `binary_sensor` or `switch` | `on`                          |
| `alert`                                      | `on` or `off`                 |

Acknowledging an alert changes its state to `off`. The reminder stays visible until the underlying condition clears and the alert returns to `idle`.

## Device controls

### `show_actions`

Boolean · Full `true` · Compact `false`

Shows [action buttons](../FEATURES.md#actions-and-device-controls) on the card. If hidden, the buttons move to the top of **Device controls** when that menu is available.

### `show_controls`

Boolean · Full `true` · Compact `false`

Shows **⋯** when the robot has [device controls](../FEATURES.md#actions-and-device-controls) to offer. [Choose where to put the actions](LAYOUT.md#action-buttons).

### `button_style`

String · Default `tinted` · Choices `tinted`, `filled`

Styles the main [action](../FEATURES.md#actions-and-device-controls). Tinted uses an accent-colored label on gray. Filled uses the [theme accent](THEME.md#litter-robot-accent-color) as the background.

### `controls_style`

String · Default `card` · Choices `card`, `popup`, `popover`, `sheet`

Sets where [Device controls](../FEATURES.md#actions-and-device-controls) opens.

| Value     | Where to find the controls                                       |
| --------- | ---------------------------------------------------------------- |
| `card`    | Inside the card at its current height. Scroll for more settings. |
| `popup`   | Full screen on phones or in a popover on larger screens.         |
| `popover` | Beside **⋯** if there’s room, or at the bottom of the screen.    |
| `sheet`   | Full screen on phones or in a bottom sheet on larger screens.    |

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
controls_style: popup
```

## Compact layout

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
```

At 680 px wide, the gauges fit beside the heading. [Try Compact in the demo](../demo/index.html#card=compact&width=720&tab=layout) and switch from **Wide** to **Narrow** to see how the gauges wrap or stack.

You can [add a thumbnail and controls](LAYOUT.md#action-buttons) or [place two bars on one row](LAYOUT.md#levels-side-by-side-in-compact).

## Activity and timing

These settings apply to Full. For cleaning and sleep times on either layout, see [`show_timing`](#show_timing).

### `details`

String · Default `responsive` · Choices `responsive`, `sheet`, `collapsed`, `expanded`

By default, tap **Activity & details** to [expand the card](../FEATURES.md#activity-panel) on desktop. Tap again to collapse it. On phones the panel opens full screen. The browser window determines which you get, even when the card sits in a narrow dashboard column.

| Value                                           | How the activity panel opens                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `responsive`                                    | In the card by default. Full screen when the window is narrower than 540 px or shorter than 440 px. |
| `sheet`                                         | In a bottom sheet on larger screens and full screen on phones.                                      |
| `collapsed`                                     | In the card on every screen, initially closed.                                                      |
| [`expanded`](LAYOUT.md#start-with-details-open) | In the card on every screen, initially open.                                                        |

The **⋯** menu has its own [device controls setting](#controls_style).

### `show_activity`

Boolean · Default `true`

Includes [today’s events](../FEATURES.md#activity-panel). With `false`, a pet’s row can still show the time of its last visit today. To remove the panel, also turn off [the pet list and both graphs](LAYOUT.md#hide-pets) and leave out stats.

### `show_pets`

Boolean · Default `true`

Includes the [household’s pets](../FEATURES.md#activity-and-pets) and their individual visits. [Hiding pets](LAYOUT.md#hide-pets) keeps completed cycles. The weight and visit graphs have their own display settings. The [pet card](PET-CARD.md#show_pets) handles an empty panel differently.

### `stats`

List of strings · Default `[]`

Lists [robot stats](../FEATURES.md#robot-stats) in display order. Unknown [stat names](STATS.md#available-readings) raise an error. Omit the list or use `[]` to clear it.

??? example "`stats: [next_filter_replacement, total_cycles]` — Copy the complete card"

    ```yaml
    type: custom:litter-robot-card
    device_id: YOUR_DEVICE_ID
    stats: [next_filter_replacement, total_cycles]
    ```

### `weight`

Mapping · Default `trend`

Shows a [seven-day trend](../FEATURES.md#pet-graphs) of each cat’s daily average weight. Use [graph settings](GRAPHS.md) to select the display and sensors. Unknown keys raise an error.

### `visits`

Mapping · Default `trend`

Shows a [seven-day trend](../FEATURES.md#pet-graphs) of each cat’s daily visit counts. Use [graph settings](GRAPHS.md) to select the display and sensors. Unknown keys raise an error.

## Graph settings

For [`weight`](#weight) or [`visits`](#visits), use [`presentation`](GRAPHS.md#presentation) to choose a [trend, history or statistics graph](../FEATURES.md#pet-graphs). See [all graph keys and defaults](GRAPHS.md) for both cards.

## Pet weight graph

??? example "`weight: {presentation: trend}` — Copy the complete card"

    ```yaml
    type: custom:litter-robot-card
    device_id: YOUR_DEVICE_ID
    weight: {presentation: trend}
    ```

### History graph

[Compare two cats’ weight readings over a week](EXAMPLES.md#pet-weight-history-graph).

### Statistics graph

[Compare daily averages and extremes or stack the averages](EXAMPLES.md#pet-weight-statistics-graph).

## Pet visits graph

[Plot daily visits or follow a counter over 48 hours](EXAMPLES.md#pet-visits-graph).

### Whole-number axis

[Use whole numbers on the visit axis](GRAPHS.md#whole_numbers).

## Collapsible sections

[Start both graphs closed](EXAMPLES.md#collapsible-graphs) or check [how long the choice lasts](GRAPHS.md#collapsed).

## Theming

[Set the accent color, text color and corner radius](THEME.md) for both cards.
