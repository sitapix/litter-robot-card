# Litter-Robot Card

See how full the waste drawer is, check the litter level and start a cycle from your Home Assistant dashboard. A second card shows each cat’s visits and weight, even if you have several robots.

[Try the demo](https://sitapix.github.io/litter-robot-card/demo/) · [Install](docs/INSTALLATION.md) · [Add a card](#add-a-card) · [All options](docs/configuration/OPTIONS.md) · [Examples](docs/configuration/EXAMPLES.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

<picture>
  <source
    media="(max-width: 640px)"
    srcset="docs/assets/card-variations-mobile.webp"
  />
  <img
    src="docs/assets/card-variations.webp"
    alt="Six card examples in light and dark mode. A Litter-Robot 5 is ready with 100% litter and an empty drawer. A Litter-Robot 3 shows a warning on its single gauge with the drawer 75% full. Other examples show a compact card during cleaning, tank gauges, a custom accent and a cat peeking over the pet card’s visit history."
  />
</picture>

The card recognises **Litter-Robot 3 Connect, 4, 5, 5 Pro and Evo**. Pick your robot once and the card finds its picture, sensors, controls and LitterHopper. The readings and buttons depend on what Home Assistant exposes for [your model](docs/INSTALLATION.md#compatibility). I test on a Litter-Robot 5.

Start with Home Assistant **2024.11 or newer**. Set up the official [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/) and check that your robot appears under **Settings → Devices & services**.

<!-- ha-marketplace:exclude-start -->

## Installation

> [!NOTE]
> To try the redesign before the first release, [run the demo locally](.github/CONTRIBUTING.md#run-the-demo) or [build the ZIP](docs/BUILD.md).

### Marketplace or HACS

[Open Litter-Robot Card in Marketplace or HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=sitapix&repository=litter-robot-card&category=plugin). Add the repository if prompted, install **Litter-Robot Card** and reload the dashboard.

To add it by hand, use **Settings → Marketplace → Add from link** on Home Assistant 2026.11 or newer. In HACS, use **⋯ → Custom repositories**. Enter `https://github.com/sitapix/litter-robot-card` and choose **Dashboard** if asked.

### Manual installation

1. Download **`litter-robot-card.zip`** from the [release assets](https://github.com/sitapix/litter-robot-card/releases) or use a local build.
2. Extract the ZIP into `www/community/litter-robot-card/` under your Home Assistant configuration directory. Keep all files together.
3. Under **Settings → Dashboards → Resources**, add only `/local/community/litter-robot-card/litter-robot-card.js` as a **JavaScript module**. Reload the dashboard.

See [Installation](docs/INSTALLATION.md) for YAML resource setup.

<!-- ha-marketplace:exclude-end -->

## Add a card

Edit your dashboard, choose **Add card → Litter-Robot Card**, select the robot and save. For YAML, open the robot’s device page and replace `YOUR_DEVICE_ID` with the last part of its URL.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

- **Status** tells you when the next cycle is due or what to do about a fault. Warnings use words and icons alongside colour.
- **LitterHopper** gets a separate line below the robot’s status. A robot can be **Ready** while its hopper needs a refill.
- **Start cycle** runs a clean cycle. After emptying the drawer, use **Mark drawer empty** on models that offer it. **Reset robot** is a separate action in Device controls.
- **⋯ → Device controls** opens settings such as the cycle delay, night light and panel lock.
- **Activity & details** shows today’s completed cycles and pet visits. Add [stats](docs/configuration/STATS.md) or graphs for a longer view.

[Explore the features](docs/FEATURES.md) · [Tap and hold](docs/configuration/INTERACTIONS.md) · [Cleaning reminders](docs/configuration/CLEANING-REMINDER.md) · [Optional sensors](docs/TROUBLESHOOTING.md#model-compatibility)

### A wall tablet

Compact shows the name, status and gauges. This example adds a thumbnail and keeps the controls one tap away.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
layout: compact
picture: small
color: black
show_controls: true
controls_style: popup
```

[Compare layouts and pictures](docs/configuration/LAYOUT.md)

### One pet list for several robots

Each robot card finds the same household pets. Set `show_pets: false` on each robot card and add **Litter-Robot Pet Card** once. The pet card finds every cat by default.

```yaml
type: custom:litter-robot-pet-card
```

<img src="docs/assets/pet-card.webp" width="440" alt="Miso, Olive and Pepper with their weights and visits today." />

To see the past week, add `weight: { presentation: trend }` or `visits: { presentation: trend }`. The [pet card guide](docs/configuration/PET-CARD.md) covers individual cats and longer histories.

## Help and contributions

Check [Troubleshooting](docs/TROUBLESHOOTING.md) first. For a bug, [open an issue](https://github.com/sitapix/litter-robot-card/issues) with your robot model, card and Home Assistant versions, and the smallest YAML that reproduces it. [Report security issues privately](.github/SECURITY.md).

The [contributor guide](.github/CONTRIBUTING.md) covers the local demo, tests, translations and releases.

## Roadmap

- [ ] Add a live view for the Litter-Robot 5 Pro when the integration provides a camera entity. [Home Assistant camera work](https://github.com/home-assistant/core/pull/181657)
- [ ] Show **Overfilled** when the integration reports the robot’s own litter state. The [draft integration change](docs/upstream/home-assistant-litter-level-state.patch) still needs testing.

## Acknowledgments

The cat peeking over the pet card in this README was photographed by [AG ZN on Pexels](https://www.pexels.com/photo/cute-funny-cat-behind-a-cartonbox-5233032/).

[![Buy me a coffee](https://img.shields.io/badge/Support-Buy%20me%20a%20coffee-fdd734?logo=buy-me-a-coffee)](https://www.buymeacoffee.com/sitapix)

## License

[MIT](LICENSE)
