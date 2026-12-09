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

Add the card from the dashboard editor and choose **Litter Robot Device** (filtered to the `litterrobot` integration). Optionally set **Card Title** to override the device name shown in the header, and **Robot color** to match your hardware. The robot model (Litter-Robot 3, 4, 5, 5 Pro, or Evo) is detected automatically from the device; only the color (white or black) is a manual choice. On the LR3 — which only shipped in Beige and Grey — `white` shows the Beige unit and `black` the Grey one.

On **Litter-Robot 4 or 5** with a **LitterHopper** attached, the card shows a hopper badge next to the robot status when the hopper needs a refill or has a fault. You can also add **Hopper status** or **Hopper connected** under **Details** → **Stats** in the editor. See [LitterHopper header badge](FEATURES.md#litterhopper-badge) for the conditions.

**Content** sets the layout (full or mini), the levels, the action buttons and when the LitterHopper status shows; **Robot picture** sets the picture; **Details** sets whether the Details row starts open, whether it lists the pets, and its stats. See [Layout and picture](configuration/LAYOUT.md).

In **Weight history** and **Visit history**, choose **Off**, **7-day trend**, **History graph**, or **Statistics graph** for each metric. New robot cards start with both off. [Weight history](configuration/OPTIONS.md#pet-weight-graph) and [visit history](configuration/OPTIONS.md#pet-visits-graph) list the YAML options.

Each graph renders in its own collapsible section on the card. Both editor sections have a **Start collapsed** toggle to have that graph begin closed. See [Collapsible sections](configuration/OPTIONS.md#collapsible-sections).

![Card editor](assets/editor.webp)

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
