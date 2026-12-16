# Graph settings

Both cards accept these keys inside `weight` and `visits`. Each section must be a mapping. The card rejects unknown keys, values outside the listed choices, incorrect types and ranges at or below zero. The [editor](../CONFIGURATION.md#visual-editor) shows the settings for the display you choose.

## Display and sensors

### `presentation`

String · Default `trend` · Choices `'off'`, `trend`, `history`, `statistics`

Both cards show a [seven-day trend](../FEATURES.md#pet-graphs) for each metric with sensors. On the full robot card, the default trends open together in each cat’s row. Choose **30D** in the row to view the last 30 complete days. Choose `history` or `statistics` for Home Assistant’s own graphs. An explicit choice stays in effect until you change it. Remove `presentation` to return to the trend.

To hide a graph, set its display to `'off'`. Keep the quotes so Home Assistant reads it as text. This example shows just the weight trend below the pet list.

```yaml
type: custom:litter-robot-pet-card
visits:
  presentation: 'off'
```

### `entities`

List of strings · Default selected pets’ sensors

Chooses the sensor entity IDs to plot, in order. A nonempty list gives the graph its own section, even when every sensor belongs to a cat in the pet list. An empty list follows the [household’s pets](../FEATURES.md#activity-and-pets) or the pet card’s [selection](PET-CARD.md#pets). If a graph has no sensors, the card leaves it out.

### `collapsed`

Boolean · Default `false`

Starts a [graph](../FEATURES.md#pet-graphs) closed under its own heading, including a trend that otherwise opens in each cat’s row. Tap the heading to open or close it. On the robot card, reopening the activity panel restores the configured state. [Start both graphs closed](EXAMPLES.md#collapsible-graphs).

## History and statistics

### `hide_names`

Boolean · Default `false`

Hides the sensor names on a [history graph](../FEATURES.md#pet-graphs) or the legend on a statistics graph.

### `whole_numbers`

Boolean · Default `false`

Starts the vertical axis of a [history or statistics graph](../FEATURES.md#pet-graphs) at zero. The scale reaches at least four and grows for higher readings. This avoids fractional labels on quiet days. The editor offers this for visits. YAML accepts it for either metric.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
visits:
  presentation: statistics
  whole_numbers: true
```

### `hours_to_show`

Positive number · Default `168`

Sets the range in hours for a [history graph](../FEATURES.md#pet-graphs) only. [Compare a week of weights](EXAMPLES.md#pet-weight-history-graph).

## Statistics only

### `days_to_show`

Positive number · Default `30`

Sets the range in days for a [statistics graph](../FEATURES.md#pet-graphs). [Plot two weeks of visits](EXAMPLES.md#pet-visits-graph).

### `period`

String · Default `day` · Choices `auto`, `5minute`, `hour`, `day`, `week`, `month`

Groups [statistics](../FEATURES.md#pet-graphs) by time. With `auto`, Home Assistant picks the interval.

### `stat_types`

List of strings · Weight `[mean, max, min]` · Visits `[change]` · Choices `change`, `state`, `sum`, `min`, `max`, `mean`

Selects the [statistics series](../FEATURES.md#pet-graphs) to draw. An empty list uses the defaults. The editor offers `mean`, `min` and `max` for weight, and `change` and `sum` for visits. YAML accepts all six choices for either metric. The sensor must supply the requested statistics.

### `chart_type`

String · Weight `line` · Visits `bar-stack` · Choices `line`, `line-stack`, `bar`, `bar-stack`

Draws [statistics](../FEATURES.md#pet-graphs) as lines or bars. Stacking adds each series to those below it. [Compare individual and combined weights](EXAMPLES.md#pet-weight-statistics-graph).
