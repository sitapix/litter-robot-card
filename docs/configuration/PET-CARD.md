# Pet card

## `litter-robot-pet-card`

Use `type: custom:litter-robot-pet-card` for the [household’s pets](../FEATURES.md#activity-and-pets). All settings below are optional. The card reports an error for a value of the wrong type, including a single device ID where a list is required.

## Add your cats

Follow the [pet quick start](../PET-QUICK-START.md) for the minimal YAML. For one cat, start from its weight, visits or photo in the card picker. Choose the suggested pet card to select that cat. To change a name, rename the pet’s device in Home Assistant.

## Options

### `title`

String · Default `Pets`

Sets the heading above the [pet list](../FEATURES.md#activity-and-pets).

### `pets`

List of strings · Default all cats

Selects [cats](../FEATURES.md#activity-and-pets) by pet device ID. Pick names in the editor or use the IDs from the pets’ device pages. This selection also supplies the default [graph sensors](GRAPHS.md#entities).

### `show_pets`

Boolean · Default `true`

Shows the [pet list](../FEATURES.md#activity-and-pets). With `false`, a graph can fill the card. If every graph is off or has no sensors, the list reappears. As soon as a graph can be shown again, the card uses your saved list setting. See [robot card behavior](OPTIONS.md#show_pets) for hiding visits on a robot.

### `weight`

Mapping · Default `trend`

Shows the selected cats’ [daily average weights](../FEATURES.md#pet-graphs) over seven days. Open **Weight history** to choose a display. Unknown [graph keys](GRAPHS.md) raise an error.

### `visits`

Mapping · Default `trend`

Shows the selected cats’ [daily visit counts](../FEATURES.md#pet-graphs) over seven days. Open **Visit history** to choose a display. Unknown [graph keys](GRAPHS.md) raise an error.

## Examples

### The list and both graphs

```yaml
type: custom:litter-robot-pet-card
title: The Cats
weight:
  presentation: statistics
visits:
  presentation: statistics
```

### One cat, graphs only

Replace the sample ID with your cat’s device ID.

```yaml
type: custom:litter-robot-pet-card
title: Ziggy
pets:
  - 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d
show_pets: false
weight:
  presentation: statistics
visits:
  presentation: statistics
```

### 60 days of mean weight, visits collapsed

```yaml
type: custom:litter-robot-pet-card
weight:
  presentation: statistics
  days_to_show: 60
  stat_types:
    - mean
visits:
  presentation: statistics
  collapsed: true
```

<span id="a-week-at-a-glance"></span>

### Seven days of weight and visits

The [minimal card](../PET-QUICK-START.md#add-a-pet-card) shows both trends. Tap a cat under **Weight history** or **Visit history** to read each day.

## Using it with the robot card

A [grouped robot card](OPTIONS.md#robots) already lists the household’s pets once. If you prefer a separate pet card, [hide the pet list and both graphs](LAYOUT.md#hide-pets) on the robot card. You can still check which robot completed each cycle.
