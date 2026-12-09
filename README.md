<div align="center">

# Litter-Robot Card

See your Litter-Robot on your Home Assistant dashboard: its status, litter level and waste drawer, with Start cycle and Mark drawer empty one tap away.

[![Latest release](https://img.shields.io/github/v/release/sitapix/litter-robot-card?style=flat-square)](../../releases/latest)
[![HACS custom repository](https://img.shields.io/badge/HACS-Custom-41BDF5?style=flat-square&logo=homeassistantcommunitystore&logoColor=white)](#hacs-recommended)
[![Works with the Whisker integration](https://img.shields.io/badge/Home%20Assistant-Whisker%20integration-18BCF2?style=flat-square&logo=homeassistant&logoColor=white)](https://www.home-assistant.io/integrations/litterrobot/)
[![Litter-Robot 3, 4, 5, 5 Pro and Evo](https://img.shields.io/badge/Litter--Robot-3%20%C2%B7%204%20%C2%B7%205%20%C2%B7%205%20Pro%20%C2%B7%20Evo-2EA44F?style=flat-square)](#what-you-get)
[![MIT license](https://img.shields.io/badge/license-MIT-3178C6?style=flat-square)](LICENSE)

[Install](#installation) · [Add to a dashboard](#usage) · [Features](docs/FEATURES.md) · [All options](docs/configuration/OPTIONS.md) · [Examples](docs/configuration/EXAMPLES.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

<img src="docs/assets/hero.webp" alt="Three cards. A ready robot in light mode, a full waste drawer in dark mode with the next step written under the status, and a robot with low litter and a LitterHopper that needs a refill." width="100%">

</div>

The card reads the entities of Home Assistant's official [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/) (`litterrobot`). You give it a robot and it finds the rest: entities, model artwork, pets and a LitterHopper if you have one.

## What you get

- **Status you can act on.** When the robot needs you, the card names the problem, gives the next step and links Whisker's troubleshooting article for that fault.
- **Litter and waste meters** that name a low level in words, so you never read a state from colour alone.
- **Actions on the face**: start a clean cycle, mark the drawer empty. Settings such as cycle delay, night light, panel lock and the sleep schedule open on the card.
- **Pets and today's activity** behind one Details row: each cat's weight and visits, a log of today's visits and finished cycles, and optional weight and visit history.
- **Artwork for your model.** The card detects Litter-Robot 3, 4, 5, 5 Pro and Evo from the device. You choose white or black.
- **A LitterHopper badge** on Litter-Robot 4 and 5 when the hopper needs a refill or reports a fault.
- **A mini layout** for wall tablets, and a separate pet card for households with more than one robot.

<p align="center">
  <img src="docs/assets/state-cycling.webp" alt="A clean cycle in progress. The Start cycle button reads Cycling." width="24%">
  <img src="docs/assets/state-fault.webp" alt="An overloaded globe fault with the next step and a Help link." width="24%">
  <img src="docs/assets/state-offline.webp" alt="An offline robot in dark mode with the time it was last seen." width="24%">
  <img src="docs/assets/state-alert.webp" alt="A removed bonnet and low litter in dark mode." width="24%">
</p>

<p align="center">
  <img src="docs/assets/model-lr3.webp" alt="Litter-Robot 3 artwork." width="24%">
  <img src="docs/assets/model-lr4.webp" alt="Litter-Robot 4 artwork." width="24%">
  <img src="docs/assets/model-lr5-pro.webp" alt="Litter-Robot 5 Pro artwork in black." width="24%">
  <img src="docs/assets/model-evo.webp" alt="Litter-Robot Evo artwork in black." width="24%">
</p>

[Compare the LR4 step and ramp, with close-ups of the LR3, LR4, and LR5 interiors.](docs/assets/lr4-ramp-and-globe-interiors.webp)

[Features](docs/FEATURES.md) covers each of these with screenshots.

## Requirements

- Home Assistant with the [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/) set up and one Litter-Robot device.
- [HACS](https://hacs.xyz/) for the recommended install.

I develop and test against a Litter-Robot 5. Other models use the same entities where the integration provides them; [Troubleshooting](docs/TROUBLESHOOTING.md) lists the known differences.

## Installation

### HACS (recommended)

[![Open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=sitapix&repository=litter-robot-card&category=dashboard)

1. Open **HACS** in Home Assistant.
2. Open the menu and choose **Custom repositories**.
3. Add `https://github.com/sitapix/litter-robot-card` with the category **Dashboard**.
4. Install **Litter-Robot Card**, then reload your browser.

### Manual

1. Download `litter-robot-card.js` from the [latest release](https://github.com/sitapix/litter-robot-card/releases).
2. Copy it to `www/community/litter-robot-card/` in your Home Assistant config folder.
3. Add it under **Settings → Dashboards → Resources**, or in `configuration.yaml`:

```yaml
lovelace:
  resources:
    - url: /local/community/litter-robot-card/litter-robot-card.js
      type: module
```

[Installation](docs/INSTALLATION.md) has more detail.

## Usage

Add the card from the dashboard editor and pick your robot, or write the YAML yourself:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

You can copy the device id from the robot's page under **Settings → Devices & services**.

A black robot with its own title:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
title: Cat HQ
color: black
```

The compact layout for a wall tablet:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
mini: true
```

Without the photo, and with Details open from the start:

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
features:
  - hide_image
  - expand_details
```

<p align="center">
  <img src="docs/assets/details.webp" alt="Details open: each pet's weight and visits, today's activity, weight and visit history, and totals." width="48%">
  <img src="docs/assets/mini.webp" alt="The mini layout in light mode, and in dark mode with the photo and actions." width="48%">
</p>

One card for all your cats:

```yaml
type: custom:litter-robot-pet-card
```

<p align="center">
  <img src="docs/assets/pet-card.webp" alt="The pet card listing three cats with their weight and visits today." width="48%">
</p>

The full reference:

- [Configuration options](docs/configuration/OPTIONS.md)
- [Feature flags](docs/configuration/FEATURE-FLAGS.md)
- [Footer items](docs/configuration/FOOTER.md)
- [Tap and hold](docs/configuration/INTERACTIONS.md)
- [Pet card](docs/configuration/PET-CARD.md)
- [Cleaning reminder](docs/configuration/CLEANING-REMINDER.md)
- [More examples](docs/configuration/EXAMPLES.md)

### Offline, sleeping and battery backup

Home Assistant ships three of the robot's sensors disabled: **Online**, **Sleeping** and **Power status**. Enable them on the robot's device page and the card shows Offline, Sleeping and On battery backup when they apply. Power status exists on Litter-Robot 3 and 4.

## Support

- A card that shows the wrong thing: start with [Troubleshooting](docs/TROUBLESHOOTING.md).
- Bugs and gaps on a specific model: [open an issue](https://github.com/sitapix/litter-robot-card/issues) with your Home Assistant version and robot model.
- Questions and ideas: [Discussions](https://github.com/sitapix/litter-robot-card/discussions).

## Roadmap

- [ ] **Live camera view for the Litter-Robot 5 Pro.** A "Live view" row that starts the stream when you open it. This waits on Home Assistant adding a camera entity to the integration ([home-assistant/core#181657](https://github.com/home-assistant/core/pull/181657)); `pylitterbot` supports the camera today.
- [ ] **Say when the litter is overfilled.** The Whisker app labels the litter level Overfilled, Optimal, Refill, Low or Empty. Home Assistant only publishes the percentage, which reads 100% both when the litter is right and when there is too much. The card already shows the app's word when a litter level state sensor exists, so this waits on the integration adding one. `pylitterbot` has reported the state for the Litter-Robot 4 and 5 since 2025.8.0, the version Home Assistant ships. To do: open a pull request on `home-assistant/core` with the drafted change in [`docs/upstream/home-assistant-litter-level-state.patch`](docs/upstream/home-assistant-litter-level-state.patch) (not yet run against Home Assistant's test suite).

## Contributing

I welcome pull requests. For a large change, open an issue first so we can agree on the approach. [CONTRIBUTING.md](CONTRIBUTING.md) has the guidelines.

The project uses Yarn:

```bash
yarn install
yarn build   # writes dist/litter-robot-card.js
yarn pass    # format, typecheck, lint and test; run it before you open a pull request
```

Update the tests for any behaviour you change.

[![Buy me a coffee](https://img.shields.io/badge/Support-Buy%20me%20a%20coffee-fdd734?logo=buy-me-a-coffee)](https://www.buymeacoffee.com/sitapix)

## License

[MIT](LICENSE)
