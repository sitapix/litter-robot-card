# Configuration guide

Configure Litter-Robot Card from the dashboard visual editor or in YAML.

## Table of contents

- [Visual editor](#visual-editor)
- [YAML basics](#yaml-basics)
- [Configuration options](configuration/OPTIONS.md)
- [Pet card](configuration/PET-CARD.md)
- [Interactions](configuration/INTERACTIONS.md)
- [Layout and picture](configuration/LAYOUT.md)
- [Stats](configuration/STATS.md)
- [Examples](configuration/EXAMPLES.md)

## Visual editor

This page covers the main `litter-robot-card`. For the separate pet card, see [Pet card](configuration/PET-CARD.md).

In **Add card**, search for **Litter-Robot Card**. If you have several robots, the card prefers one whose entities Home Assistant still lists as unused on this dashboard. You can also start from a robot entity and choose the full or compact card.

Choose your **Litter-Robot** in the dashboard editor. Leave **Card title** blank to use the robot’s name. **Full** includes activity and details. **Compact** starts with the name, status and levels. Switch back to **Full** to see your activity and graph settings again.

Each row shows the current choice. Open a row to change it. The settings follow your layout and the sensors the robot reports.

| Open                                     | What you can change                                                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Robot picture**                        | Choose the picture size, side, model, color and LitterHopper artwork. Changing the picture leaves the robot’s controls and readings alone.      |
| **Levels & status**                      | Choose how to draw the gauges, when to show [LitterHopper status](FEATURES.md#litterhopper-badge) and whether to show cleaning and sleep times. |
| **Actions & controls**                   | Choose which buttons appear and where ⋯ opens the controls. Hide the action buttons and keep ⋯ to move the actions into the menu.               |
| **Reminders**                            | Set a [cleaning reminder](configuration/CLEANING-REMINDER.md) or show when the filter needs replacing.                                          |
| **Activity & details**                   | Choose a sheet or an inline list, then pick today’s activity, pets and [stats](configuration/STATS.md).                                         |
| **Weight history** and **Visit history** | Choose a 7-day trend, a history graph or a statistics graph. Leave the sensor list empty to follow the pets named below it.                     |

Both graphs start off. When you turn one on, the editor shows its default range and settings. **Start collapsed** keeps the graph closed until you tap its heading. See [weight history](configuration/OPTIONS.md#pet-weight-graph) and [visit history](configuration/OPTIONS.md#pet-visits-graph) for the YAML options.

![Full layout with Actions & controls open in the visual editor](assets/editor.webp)

## YAML basics

Minimal configuration:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

With an optional title:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
title: Cat HQ
```

With a black robot (model auto-detected):

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
color: black
```

![offline](assets/offline.webp)

See [Examples](configuration/EXAMPLES.md) for more YAML, and [Layout and picture](configuration/LAYOUT.md) for the layouts.
