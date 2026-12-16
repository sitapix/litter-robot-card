# Configuration guide

<span id="table-of-contents"></span>

Start with a [robot card](index.md#quick-start) or [pet card](PET-QUICK-START.md). For several robots, [check which readings belong to the household](FEATURES.md#activity-and-pets).

## Choose a task

- [Hide pets on a robot card](configuration/LAYOUT.md#hide-pets) or [show just one cat’s graphs](configuration/PET-CARD.md#one-cat-graphs-only).
- [Always show the LitterHopper status](configuration/LAYOUT.md#always-show-the-litterhopper-status).
- [Start with details open](configuration/LAYOUT.md#start-with-details-open) or [start graphs closed](configuration/EXAMPLES.md#collapsible-graphs).
- [Move the action buttons](configuration/LAYOUT.md#action-buttons) or [change the sleep schedule](configuration/INTERACTIONS.md#sleep-schedule).
- [Schedule a cleaning](configuration/CLEANING-REMINDER.md#schedule-a-cleaning) or [send phone notifications](configuration/CLEANING-REMINDER.md#phone-notifications).

## Visual editor

Edit your dashboard, select **Add card** and search for **Litter-Robot Card**. With several robots, you’ll get a suggestion for an unused robot first. To start with a specific robot, select one of its entities and pick a layout.

Select your **Litter-Robot**. Leave **Card title** blank to use its name. Choose a [layout](FEATURES.md#layouts). Select **Full** to edit your activity and graph settings.

Open a section to change its settings. Your choices depend on the layout and your robot’s sensors.

| Section                                  | Settings                                                                                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Robot picture**                        | Pick the [size and position](configuration/LAYOUT.md#picture), model, color and LitterHopper artwork.                                                                           |
| **Levels & status**                      | Choose [bars or tanks](FEATURES.md#litter-and-waste-levels), set when to show [LitterHopper status](FEATURES.md#litterhopper-chip) and turn cleaning and sleep times on or off. |
| **Actions & controls**                   | Pick the [buttons](configuration/LAYOUT.md#action-buttons) and where to open [Device controls](FEATURES.md#actions-and-device-controls).                                        |
| **Reminders**                            | Set a [cleaning reminder](configuration/CLEANING-REMINDER.md) or turn on [filter reminders](FEATURES.md#reminders).                                                             |
| **Activity & details**                   | Open the [activity panel](FEATURES.md#activity-panel) in a sheet or on the card. Choose whether to include today’s events, pets and [stats](configuration/STATS.md).            |
| **Weight history** and **Visit history** | Choose a [graph](FEATURES.md#pet-graphs) for each reading.                                                                                                                      |

![Full layout with Actions & controls open in the visual editor.](assets/editor.webp)

Under **Weight history** and **Visit history**, the [display](configuration/GRAPHS.md#presentation) starts at **7-day trend**. Choose **History graph**, **Statistics graph** or **Off** for either one. Leave the sensor list empty to follow the pets named under the field. The full robot card groups these trends in each cat’s row. Choosing sensors gives that graph its own heading. Select **Start collapsed** to open the graph on tap.

## YAML basics

To name the card **Cat HQ** and show a black robot, add [`title`](configuration/OPTIONS.md#title) and [`color`](configuration/OPTIONS.md#color) to the [robot quick start](index.md#quick-start). Replace `YOUR_DEVICE_ID` with the [ID from your robot’s device page](INSTALLATION.md#add-a-card).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
title: Cat HQ
color: black
```

[Try the settings in the demo](demo/index.html) and select **Get YAML** to copy your choices. For more setups, browse the [examples](configuration/EXAMPLES.md) or [look up a setting](configuration/OPTIONS.md).
