# Stats

To include [robot stats](../FEATURES.md#robot-stats) on Full, open **Activity & details → Stats** in the editor. Choose readings in the order you want to see them. The [`stats` setting](OPTIONS.md#stats) takes a list of these names. Unknown names raise an error. The card skips readings without an entity.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - pet_weight
  - next_filter_replacement
  - total_cycles
  - status_changed
  - litter_level
  - last_seen
```

## Available readings

You can select a stat if the [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/) provides its entity for your robot. For **Total cycles**, [enable the sensor](../TROUBLESHOOTING.md#model-compatibility) in Home Assistant first.

### `pet_weight`

Weight · Last weight measured by [this robot](../FEATURES.md#robot-stats), without a pet name. See the [pet list](PET-CARD.md#pets) for individual cats.

### `next_filter_replacement`

Date · Next filter replacement, even with the [reminder](../FEATURES.md#reminders) off.

### `scoops_saved`

Count · Scoops saved by [the robot](../FEATURES.md#robot-stats) on an LR5.

### `total_cycles`

Count · [Cycles](../FEATURES.md#activity-and-pets) since the last drawer reset on an LR3. On an LR4 or LR5, the clean cycle odometer.

### `status_changed`

Timestamp · Last change to the [robot’s status](../FEATURES.md#robot-status). An update to a sensor attribute alone leaves [`last_changed`](https://www.home-assistant.io/docs/configuration/state_object/) unchanged. For the end of a cycle, open **Today’s Activity**.

### `last_seen`

Timestamp · Last contact with the [robot](../FEATURES.md#robot-status).

### `status`

State · Current [robot status](../FEATURES.md#robot-status).

### `litter_level`

Percentage · [Litter remaining](../FEATURES.md#litter-and-waste-levels) in the globe.

### `waste_drawer`

Percentage · How full the [waste drawer](../FEATURES.md#litter-and-waste-levels) is.

### `hopper_status`

State · [LitterHopper](../FEATURES.md#litterhopper-chip) reading, such as ready or low on litter. The separate [robot setting](OPTIONS.md#hopper_status) controls the chip under the title.

### `hopper_connected`

State · Connection between the robot and the [LitterHopper](../FEATURES.md#litterhopper-chip).
