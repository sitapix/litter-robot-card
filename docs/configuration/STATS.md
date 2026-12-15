# Stats

Choose readings under **Activity & details → Stats** in the editor. The card lists them in your chosen order. Leave `stats` out or set `stats: []` to show none.

**Last weight** (`pet_weight`) is the last weight measured at this robot. It has no pet name attached. For an individual cat’s weight, use the pet list. **Filter due** (`next_filter_replacement`) shows the next replacement date even when the reminder is off.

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

The available stats are `pet_weight`, `next_filter_replacement`, `scoops_saved`, `total_cycles`, `status_changed`, `last_seen`, `status`, `litter_level`, `waste_drawer`, `hopper_status`, `hopper_connected`.

**Total cycles** is disabled by default in Home Assistant. On LR3 it counts cycles since the last drawer reset and returns to zero when you mark the drawer empty. On LR4 and LR5 it reads the clean cycle odometer. **Scoops saved** is a separate LR5 counter. **Status changed** records any change of state. To find out when a cycle finished, open **Today**.

The **LitterHopper** stats, `hopper_status` and `hopper_connected`, work on a **Litter-Robot 4 or 5** when the [`litterrobot` integration](https://www.home-assistant.io/integrations/litterrobot/) exposes those entities. If they are missing, the card leaves those stats out. A hopper status badge also appears in the card header when the hopper needs attention, or all the time with `hopper_status: always`. [LitterHopper header badge](../FEATURES.md#litterhopper-badge) explains how the card picks the badge icon and color.

See [Home Assistant entity states](https://www.home-assistant.io/docs/configuration/state_object/) for how `last_changed` differs from `last_updated`.
