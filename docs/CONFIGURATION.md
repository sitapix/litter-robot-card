# Configuration guide

<span id="table-of-contents"></span>

Start with a [robot card](index.md#quick-start) or [pet card](PET-QUICK-START.md). You can [group several robots on one card](configuration/OPTIONS.md#robots).

## Choose a task

- [Hide pets on a robot card](configuration/LAYOUT.md#hide-pets) or [show just one cat’s graphs](configuration/PET-CARD.md#one-cat-graphs-only).
- [Always show the LitterHopper status](configuration/LAYOUT.md#always-show-the-litterhopper-status).
- [Start with details open](configuration/LAYOUT.md#start-with-details-open) or [start graphs closed](configuration/EXAMPLES.md#collapsible-graphs).
- [Move the action buttons](configuration/LAYOUT.md#action-buttons) or [change the sleep schedule](configuration/INTERACTIONS.md#sleep-schedule).
- [Schedule a cleaning](configuration/CLEANING-REMINDER.md#schedule-a-cleaning) or [send phone notifications](configuration/CLEANING-REMINDER.md#phone-notifications).

## Visual editor

Edit your dashboard, select **Add card** and search for **Litter-Robot Card**. With several robots, you’ll get a suggestion for an unused robot first. To start with a specific robot, select one of its entities and pick a layout.

Select your **Litter-Robot**. Leave **Card title** blank to use its name. Choose a [layout](FEATURES.md#layouts). Select **Full** to edit your activity and graph settings.

If Home Assistant finds several robots, the **Litter-Robots** list shows which ones are on this card. Select **Add** to include another robot. Drag any robot to move it or select its **×** to remove it from the card. With one left, the card returns to its single-robot layout.

Adding a second robot keeps the first robot’s title, artwork, color and cleaning reminder. Unset options use the group defaults while the robots share the card. If you remove one, the remaining robot keeps its own settings and the latest shared choices. For example, if you chose a small picture before adding the second robot, it stays small when you go back to one.

Open a robot’s section to change its name, artwork or cleaning reminder. The layout and the sections below it apply to all selected robots. On Full, [visits and completed cycles](FEATURES.md#activity-and-pets) share one panel.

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

[Try the settings in the demo](demo/index.html) and select **Get YAML** to copy your choices. Paste the YAML into a manual card. You can switch to the visual editor to make changes.

For [Full](demo/index.html#card=full) or [Compact](demo/index.html#card=compact), select your robot in the visual editor or replace `YOUR_DEVICE_ID` in the YAML. The [pet card](demo/index.html#card=pets) needs no robot ID. It includes every pet until you choose specific pets in the editor.

In [Multiple](demo/index.html#card=group&count=5), choose **Add robot** to extend the list. Select a model beside each name. Select a name to edit that robot’s title, position, readings and artwork. The arrows move it and the trash button removes it. Layout and details apply to the whole card.

The copied YAML lists the robots in preview order. **Get YAML** shows the name and model beside each placeholder. Paste the YAML into a manual card, switch to the visual editor and open each missing robot. Use **Assign device** to keep its position and settings. You can also replace each placeholder with its [device ID](INSTALLATION.md#add-a-card) in the YAML. Home Assistant detects each model from the device.

The editor and demo keep settings for hidden controls. For example, hiding the pictures keeps each robot’s color and artwork for when you show them again. Removing a robot deletes its entry and its settings.

For more setups, browse the [examples](configuration/EXAMPLES.md) or [look up a setting](configuration/OPTIONS.md).
