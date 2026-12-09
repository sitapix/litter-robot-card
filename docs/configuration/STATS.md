# Stats

Choose which stats the **Details** row lists and in what order. The default rows are **Scoops saved**, **Cycles**, **Status changed**, and **Last seen**, when their sensors are available. Scoops saved uses the robot’s own counter.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
stats:
  - total_cycles
  - status_changed
  - pet_weight
  - last_seen
```

**Available stats:** `scoops_saved`, `total_cycles`, `status_changed`, `last_seen`, `pet_weight`, `status`, `litter_level`, `waste_drawer`, `hopper_status`, `hopper_connected`.

An empty list (`stats: []`) shows no stats; leaving `stats` out shows the defaults. In the visual editor they are under **Details** → **Stats**.

**LitterHopper** uses `hopper_status` and `hopper_connected` on a **Litter-Robot 4 or 5** when the [`litterrobot` integration](https://www.home-assistant.io/integrations/litterrobot/) exposes those entities. If they are missing, the card leaves those stats out. A hopper status badge also appears in the card header when hopper entities are present — see [LitterHopper header badge](../FEATURES.md#litterhopper-badge) for how the badge icon and color are chosen.

See [Home Assistant entity states](https://www.home-assistant.io/docs/configuration/state_object/) for how `last_changed` differs from `last_updated`.
