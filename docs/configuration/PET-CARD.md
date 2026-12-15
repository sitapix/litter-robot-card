# Pet card

`litter-robot-pet-card` is a separate card for your cats. The Litter-Robot integration reports weight and visits for each pet, so with more than one Litter-Robot every robot card repeats the same cat data. The pet card shows it once.

```yaml
type: custom:litter-robot-pet-card
```

With this configuration, the card lists every pet the integration reports with its current weight and visits today. Tap a value to open its more-info dialog.

To show one cat, start from its weight, visits or photo in Home Assistant’s card picker. The suggested pet card selects that cat. You can change the list in the editor.

The screenshot shows, left to right: the pet list alone, the graphs alone (`show_pets: false`), and both.

![The pet card listing three cats with their weight and visits today](../assets/pet-card.webp)

## Options

| Option      | Type     | Description                                                                                                                                                     |
| ----------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`     | string   | Optional. Card heading. Defaults to "Pets".                                                                                                                     |
| `pets`      | string[] | Optional. Home Assistant **device** ids of the pets to show. The visual editor lists them by name. When omitted, the card shows every pet.                      |
| `show_pets` | boolean  | Optional. List each pet's current weight and visits today. Defaults to `true`. Turn it off to show only the graphs.                                             |
| `weight`    | object   | Optional. Pet weight graph options, the same as the robot card's [`weight`](OPTIONS.md#pet-weight-graph). The graph shows when its `presentation` is not `off`. |
| `visits`    | object   | Optional. Pet visits graph options, the same as the robot card's [`visits`](OPTIONS.md#pet-visits-graph). The graph shows when its `presentation` is not `off`. |

Open **Weight history** or **Visit history** in the editor. Leave the sensor list empty to follow the pets selected above. The editor lists which pets have a sensor for that graph. Pick individual sensors to override the list.

Both graphs start off. Turn on a graph to make **Show pets** optional. If you turn the last graph off or none of the selected pets has a sensor for it, the pet list appears again.

The card names each pet after its device. Rename the device in Home Assistant and the card shows the new name.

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

Pick the pet in the visual editor, or paste its device id:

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

### A week at a glance

```yaml
type: custom:litter-robot-pet-card
weight:
  presentation: trend
visits:
  presentation: trend
```

## Using it with the robot card

The robot card's histories are opt-in too. To keep cat history on the pet card alone, leave the `weight` and `visits` sections off on the robot card, and set `show_pets: false` there if the pet card already lists the cats.

Both cards read the same [`litterrobot` integration](https://www.home-assistant.io/integrations/litterrobot/) entities, so you have nothing else to set up.
