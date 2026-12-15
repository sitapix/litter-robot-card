# Troubleshooting

## Missing picture, language or visual editor

Check **Settings → Dashboards → Resources** for a single entry ending in `litter-robot-card.js`, possibly followed by a version. Remove duplicate entries for this card if you switched installation methods. The pet card and editors use the same resource.

If a file fails to load after an update, download the card again through Marketplace or HACS. For a [manual install](INSTALLATION.md#manual-installation), extract the whole release ZIP into the card folder. Reload the dashboard with a fresh browser cache.

## Model compatibility

Check the [model comparison](INSTALLATION.md#compatibility) first. A single waste gauge on LR3 and a single **Start cycle** button on LR4 are expected. The LR4 measures the drawer during a cycle. **Reset robot** clears errors and may start a cycle. It does not mark the drawer empty.

Home Assistant disables several optional entities by default. Open the robot under **Settings → Devices & services → Whisker**, then enable the ones you want.

- **Sleeping** and **Total cycles** are optional on all three generations. On LR3, enable sleep mode in Whisker before editing the start time. Changing the time alone leaves the mode unchanged.
- **Power status** on LR3 and LR4 reports whether the robot has mains power. **Check power supply** can mean battery operation or a lost connection.
- **Hopper connected** is optional on LR4 and LR5. The card can use **Hopper status** alone.
- **Online** and the individual sleep schedule controls are available on LR5. LR3 and LR4 report an offline state through **Status code**.

If the LR4 picture shows a hopper you don't own, check **Hopper connected**. Home Assistant can report it as connected when the LR4 sends no removal information. Leave that optional sensor disabled to let the card use **Hopper status**, or set `hopper_artwork: none` to hide the hopper in the picture. An unknown status alone never adds a hopper.

If controls or gauges are missing:

- Confirm that you've set up the **Whisker** integration and that the robot **device** exists.
- Verify `device_id` in YAML matches **Settings → Devices & services → Whisker →** your device (or use the card editor).
- Check that the expected entities exist in **Developer tools → States** for that device.

## Pet weight graph is empty

- **History graph** (`presentation: history`): the graph uses the **history** integration, which Home Assistant enables by default. Confirm it's loaded, that the weight sensor(s) have recorded history (Developer tools → History), and that the `recorder` doesn't exclude them.
- **Statistics graph** (`presentation: statistics`): the graph uses **long-term statistics**, which accumulate over time. A brand-new sensor may show nothing until Home Assistant generates statistics for it, and only entities the recorder tracks appear. Try a shorter `period` (e.g. `hour`) or switch to the history graph to confirm data exists.
- If auto-detection finds nothing, set `weight.entities` yourself. See [Pet weight graph](configuration/OPTIONS.md#pet-weight-graph).

## Pet visits graph is empty

- The graph needs the per-pet **`visits_today`** sensors from the `litterrobot` integration. Confirm they exist in **Developer tools → States**. If you haven't set up your pets in the Whisker app, the integration won't create them.
- **Statistics graph**: `visits_today` is a `total` sensor that resets daily, so the card plots `change` (visits per period). Long-term statistics accumulate over time, so a newly added pet may show nothing for a while.
- If auto-detection finds nothing, set `visits.entities` yourself. See [Pet visits graph](configuration/OPTIONS.md#pet-visits-graph).

## Getting help

- [GitHub issues](https://github.com/sitapix/litter-robot-card/issues): include your HA version, integration version, and robot model when you can.
- [Discussions](https://github.com/sitapix/litter-robot-card/discussions)
