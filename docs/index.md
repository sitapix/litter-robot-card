# Litter-Robot Card

Litter-Robot status and controls in a single Lovelace card.

## Overview

Litter-Robot Card is a custom Lovelace card for Home Assistant that shows your **Litter-Robot** at a glance. It uses the official **[Litter-Robot integration](https://www.home-assistant.io/integrations/litterrobot/)** (`litterrobot`).

![A ready robot, a full waste drawer and a refill warning below the robot’s status](assets/hero.webp)

[Try the live demo](demo/) to control a simulated robot in your browser and copy the YAML for your setup.

## Quick start

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

Replace `YOUR_DEVICE_ID` with the id from the device page in Home Assistant, or use the UI editor to pick the device.

## What you get

- Model-aware robot artwork (auto-detected) with a white/black color option
- Human-readable status with a colored icon, next to the litter and waste levels
- Start cycle on the face, with drawer and robot resets [where supported](INSTALLATION.md#compatibility)
- Device controls for lighting, cycle delay, panel lock, and supported LR5 maintenance and sleep settings
- **Activity & details** with completed cycles, today's visits, the pet list, optional graphs and stats
- Pet weight and visit graphs: a 7-day trend, Home Assistant's history graph or long-term statistics, for every cat the card finds
- **LitterHopper** warnings on their own line below the robot’s status
- Gauge percentages and customizable stats
- A separate **pet card** that shows each cat's weight and visits once, however many robots you have

![The card with Details open: pets, today, weight and visit history, and totals](assets/details.webp)

![The pet card listing three cats with their weight and visits today](assets/pet-card.webp)

## Next steps

- [Installation](INSTALLATION.md)
- [Features](FEATURES.md)
- [Configuration](CONFIGURATION.md)
- [Troubleshooting](TROUBLESHOOTING.md)
