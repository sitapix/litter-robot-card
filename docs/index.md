<p align="center">
  <img src="assets/robot.webp" alt="Litter-Robot Card showing a ready robot in light mode and a full waste drawer in dark mode" width="640">
</p>

# Litter-Robot Card

Litter-Robot status and controls in a single Lovelace card.

## Overview

Litter-Robot Card is a custom Lovelace card for Home Assistant that shows your **Litter-Robot** at a glance. It uses the official **[Litter-Robot integration](https://www.home-assistant.io/integrations/litterrobot/)** (`litterrobot`).

![Litter-Robot robots](assets/robots.webp)

**[Try the live demo](https://sitapix.github.io/litter-robot-card/demo/)**: the card on a simulated robot, in your browser, with the YAML for whatever you set up.

## Quick start

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

Replace `YOUR_DEVICE_ID` with the id from the device page in Home Assistant, or use the UI editor to pick the device.

## What you get

- Model-aware robot artwork (auto-detected) with a white/black color option
- Human-readable status with a colored icon, next to the litter and waste levels
- Start cycle and Mark drawer empty on the face, with Reset robot in Device controls
- Device controls for lighting, cycle delay, panel lock, and supported LR5 maintenance and sleep settings
- A **Details** row that opens the pet list, today's visits, optional weight and visit histories, and the footer stats
- Pet weight graph — history or long-term statistics (auto-detects multiple cats)
- **LitterHopper status badge** on LR4 and LR5 when a LitterHopper is attached (optional hopper footer items too)
- Gauge percentages and a customizable footer
- A separate **pet card** that shows each cat's weight and visits once, however many robots you have

![The card with Details open: pets, today, weight and visit history, and totals](assets/details.webp)

![The pet card listing three cats with their weight and visits today](assets/pet-card.webp)

## Next steps

- [Installation](INSTALLATION.md)
- [Features](FEATURES.md)
- [Configuration](CONFIGURATION.md)
- [Troubleshooting](TROUBLESHOOTING.md)
