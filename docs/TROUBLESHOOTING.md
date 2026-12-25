# Troubleshooting

## Missing picture, language or visual editor

Open [dashboard resources](https://my.home-assistant.io/redirect/lovelace_resources/) and look for one entry ending in `litter-robot-card.js`. A version number after `?` is fine. Both cards and their editors share that entry. If you changed installation methods, remove duplicate entries for this card.

If the problem started after an update through Marketplace or HACS, download the card again there. For a [manual install](INSTALLATION.md#manual-installation), extract the entire release ZIP into the card folder. Clear your browser cache and reload the dashboard.

## Missing controls or gauges

1. Open **Settings → Devices & services → Whisker** and check for your robot.
2. Select the robot in the card editor or [check the device ID](INSTALLATION.md#add-a-card) in your YAML.
3. Compare the [controls for your model](INSTALLATION.md#compatibility) with the entities on the robot’s device page. Check their values under [Tools → States](https://my.home-assistant.io/redirect/tools_states/).
4. If you use Compact, turn on the [action buttons or device controls](configuration/LAYOUT.md#action-buttons) you want.

## Robot offline

For an offline [status](FEATURES.md#robot-status), check the robot’s power and Wi-Fi. If Whisker reports a time, **Last seen** tells you when the robot last checked in. The gauges turn grey and keep the last readings while the action buttons are disabled.

## Model compatibility

Check the [model comparison](INSTALLATION.md#compatibility) before looking for a missing button. The LR4, LR5 and LR5 Pro measure the drawer level during each clean cycle. On an LR5 or LR5 Pro, Home Assistant may list **Reset waste drawer** even though the card omits **Mark drawer empty**. After you empty the drawer, the gauge can keep its previous reading until the next cycle.

[Reset robot](configuration/INTERACTIONS.md#action-buttons) clears errors and can start a cycle. It leaves the drawer reading alone.

You can enable optional entities on your robot’s device page under **Settings → Devices & services → Whisker**.

| Entity                         | Models        | What to check                                                                                       |
| ------------------------------ | ------------- | --------------------------------------------------------------------------------------------------- |
| **Sleeping**, **Total cycles** | LR3, LR4, LR5 | Enable the readings you want. On LR3, turn on sleep mode in Whisker before changing the start time. |
| **Power status**               | LR3, LR4      | Check mains power. You may see **Check power supply** on battery power or after a lost connection.  |
| **Hopper connected**           | LR4, LR5      | You can use **Hopper status** without this sensor.                                                  |
| **Online**                     | LR5           | On an LR3 or LR4, check **Status code** for an offline robot.                                       |
| **Sleep schedule**             | LR5           | Enable the switches and times for the days you want to edit.                                        |

### A hopper appears on an LR4 without one

Check **Hopper connected**. If your LR4 sends no removal information, you may see a connected reading after removing the hopper. Disable that sensor to use **Hopper status** for detection. An unknown status alone won’t add a hopper.

To change the picture alone, set [`hopper_artwork: none`](configuration/OPTIONS.md#hopper_artwork).

## Pet weight graph is empty

Look for your cat’s weight sensor under [Tools → States](https://my.home-assistant.io/redirect/tools_states/). If you see a weight there, select the sensor under **Weight history** or list it in [`weight.entities`](configuration/GRAPHS.md#entities).

- For **History graph**, open [History](https://my.home-assistant.io/redirect/history/) and select the same sensor and time range. If you see no readings, check that you’ve enabled the [History integration](https://www.home-assistant.io/integrations/history/) and included the sensor in `recorder`.
- For **Statistics graph**, try [`period: hour`](configuration/GRAPHS.md#period) or switch to **History graph** to check for recent readings. You need long-term statistics for the statistics graph and at least one completed day with data for the **7-day trend**.

## Pet visits graph is empty

Add a profile for each cat in the Whisker app. Check for a `visits_today` sensor per cat under [Tools → States](https://my.home-assistant.io/redirect/tools_states/). Select those sensors under **Visit history** or list them in [`visits.entities`](configuration/GRAPHS.md#entities).

Compare the [graph displays](FEATURES.md#pet-graphs). Use **History graph** for today’s counter readings or **Statistics graph** with [`stat_types: [change]`](configuration/GRAPHS.md#stat_types) for visits per period. For a new pet, check History while you wait for the first statistics.

## Getting help

[Open a GitHub issue](https://github.com/sitapix/litter-robot-card/issues) with your robot model, Home Assistant version and card version. Include the integration version if you know it. Describe what you expected and what happened. Share the smallest YAML example that reproduces the problem, with private names and IDs removed.
