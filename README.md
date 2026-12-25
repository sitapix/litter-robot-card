<h1 align="center">
  <img src="demo/litter-robot.svg" width="64" height="64" alt="" /><br />
  Litter-Robot Card
</h1>

<p align="center">
  Control your Litter-Robot and track each cat’s weight and visits in Home
  Assistant.
</p>

<!-- ha-marketplace:exclude-start -->

<p align="center">
  <a href="https://sitapix.github.io/litter-robot-card/demo/"
    ><strong>Live demo</strong></a
  >
  ·
  <a href="#installation"><strong>Install</strong></a> ·
  <a href="https://sitapix.github.io/litter-robot-card/">Docs</a> ·
  <a href="docs/configuration/EXAMPLES.md">Examples</a> ·
  <a href="docs/TROUBLESHOOTING.md">Help</a>
</p>

<p align="center">
  <a href="docs/INSTALLATION.md#requirements"
    ><img
      src="https://img.shields.io/badge/Home_Assistant-2024.11%2B-0969DA?logo=homeassistant&amp;logoColor=white&amp;labelColor=183451"
      alt="Home Assistant 2024.11 or newer"
    /></a
  >
  <a href="docs/INSTALLATION.md#marketplace-or-hacs"
    ><img
      src="https://img.shields.io/badge/HACS-Custom-007D92?logo=homeassistantcommunitystore&amp;logoColor=white&amp;labelColor=183451"
      alt="HACS custom repository"
    /></a
  >
  <a href="package.json"
    ><img
      src="https://img.shields.io/github/package-json/v/sitapix/litter-robot-card?logo=github&amp;label=main&amp;labelColor=183451&amp;color=375A86"
      alt="Package version on main"
    /></a
  >
  <a href="LICENSE"
    ><img
      src="https://img.shields.io/badge/License-MIT-6754A6?labelColor=183451"
      alt="MIT license"
    /></a
  >
  <a href="https://www.buymeacoffee.com/sitapix"
    ><img
      src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?logo=buymeacoffee&amp;logoColor=201B0E"
      alt="Buy Me a Coffee"
    /></a
  >
</p>

<!-- ha-marketplace:exclude-end -->

<picture>
  <source
    media="(max-width: 640px)"
    srcset="docs/assets/card-variations-mobile.webp"
  />
  <img
    src="docs/assets/card-variations.webp"
    alt="Full and compact cards, three Litter-Robots sharing one activity panel, and Ada’s 30-day weight and visit charts with the same day selected."
  />
</picture>

Check the litter level and waste drawer or start a cycle from your dashboard. If you have several robots, [show them together](#one-pet-list-for-several-robots) with one pet list and activity panel.

Use **Home Assistant 2024.11 or newer** with the [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/). You can choose a **Litter-Robot 3 Connect, 4, 5, 5 Pro or Evo**. Check the [model comparison](docs/INSTALLATION.md#compatibility) for available sensors and controls. I test on a Litter-Robot 5.

<!-- ha-marketplace:exclude-start -->

## Installation

### Marketplace or HACS

[![Install Litter-Robot Card on My Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)][install]

Click the button above to add the custom repository in Marketplace or HACS. Install **Litter-Robot Card** and reload your dashboard. Both cards are included.

[install]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=sitapix&repository=litter-robot-card&category=plugin

To [add the repository by hand](docs/INSTALLATION.md#add-the-repository-by-hand), use `https://github.com/sitapix/litter-robot-card` and choose **Dashboard**.

### Manual installation

1. Download **`litter-robot-card.zip`** from the [latest release](https://github.com/sitapix/litter-robot-card/releases/latest) under **Assets**.
2. Extract the ZIP into `www/community/litter-robot-card/` under your Home Assistant configuration directory. Keep all files together.
3. Under **Settings → Dashboards → Resources**, add only `/local/community/litter-robot-card/litter-robot-card.js` as a **JavaScript module**. Reload the dashboard.

If you manage resources in YAML, use the [resource example](docs/INSTALLATION.md#yaml-resources) for step 3.

<!-- ha-marketplace:exclude-end -->

## Add a card

Edit your dashboard and choose **Add card → Litter-Robot Card**. Select your robot and save. For YAML, open the robot’s device page under **Settings → Devices & services → Whisker** and replace `YOUR_DEVICE_ID` with the last part of its URL.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

| To do this                                   | On the full card                                                                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check the next cycle or a fault              | Read the [status](docs/FEATURES.md#robot-status) under the robot’s name. Look below it for [LitterHopper warnings](docs/FEATURES.md#litterhopper-chip). |
| Clean the globe                              | Tap **Start cycle**.                                                                                                                                    |
| Update the drawer reading                    | On an LR3, tap **Mark drawer empty** after emptying the drawer. The LR4, LR5 and LR5 Pro check the drawer during each clean cycle.                      |
| Change the cycle delay, lights or panel lock | Open **⋯ → [Device controls](docs/configuration/INTERACTIONS.md#device-controls)**.                                                                     |
| Check today’s visits and completed cycles    | Open **Activity & details** for today’s events, seven-day trends and any [stats](docs/configuration/STATS.md) you choose.                               |

[All options](docs/configuration/OPTIONS.md) · [Tap and hold](docs/configuration/INTERACTIONS.md) · [Cleaning reminders](docs/configuration/CLEANING-REMINDER.md) · [Optional sensors](docs/TROUBLESHOOTING.md#model-compatibility)

### Compact layout for a wall tablet

Use Compact for the name, status and gauges. Add a thumbnail and tap **⋯** to open the controls over the dashboard.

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

Under **Litter-Robots**, select **Add** for each robot you want on the card. Drag the robots into display order. [Each robot gets its own row](docs/configuration/OPTIONS.md#robots) with status, levels and a **⋯** menu for its controls. On Full, open **Activity & details** to see which robot completed each cycle. Each cat’s visits and weight appear once for the household.

Open a cat’s row and choose **7D** or **30D**. Drag across the weight line or the visit bars. The weekday, date, average weight and visit count appear above both charts. Lift your finger to keep that day selected.

<p>
  <img
    src="docs/assets/grouped-card.webp"
    width="366"
    alt="Hall is cleaning while Laundry room and Office are ready. Each Litter-Robot has its own litter and waste gauges above a shared Activity &amp; details button."
  />
  <img
    src="docs/assets/pet-charts.webp"
    width="400"
    alt="Ada’s 30-day charts with December 4 selected on both the weight line and the visit bars. Her average weight was 9.34 lb and she made 6 visits."
  />
</p>

To keep your cats on a separate dashboard, [add **Litter-Robot Pet Card**](docs/PET-QUICK-START.md) and [hide the pet list and graphs](docs/configuration/LAYOUT.md#hide-pets) on the robot card.

```yaml
type: custom:litter-robot-pet-card
```

The card shows each cat’s Whisker profile photo when Home Assistant provides it. Otherwise, it shows the first letter of the cat’s name.

<img src="docs/assets/pet-card.webp" width="440" alt="Today’s readings and seven-day weight and visit trends for Miso, Olive and Pepper." />

Both cards show seven-day trends by default. On the full robot card, open a cat’s row for [interactive 7-day and 30-day charts](docs/FEATURES.md#pet-graphs). To use Home Assistant’s history or statistics graphs, or hide a trend, change the [display](docs/configuration/GRAPHS.md#presentation) for weight or visits.

## Help and contributions

Check [Troubleshooting](docs/TROUBLESHOOTING.md) first. For a bug, [open an issue](https://github.com/sitapix/litter-robot-card/issues) with your robot model, card and Home Assistant versions, and the smallest YAML that reproduces it. [Report security issues privately](.github/SECURITY.md).

The [contributor guide](.github/CONTRIBUTING.md) covers the local demo, tests, translations and releases.

## Roadmap

- [ ] Add a live view for the Litter-Robot 5 Pro when the integration provides a camera entity. [Home Assistant camera work](https://github.com/home-assistant/core/pull/181657)
- [ ] Show **Overfilled** when the integration reports the robot’s own litter state. The [draft integration change](docs/upstream/home-assistant-litter-level-state.patch) still needs testing.

## Acknowledgments

[AG ZN on Pexels](https://www.pexels.com/photo/cute-funny-cat-behind-a-cartonbox-5233032/) photographed the cat peeking over the pet card.

The examples use Unsplash photos for [Ada](https://unsplash.com/photos/a-gray-and-white-kitten-with-a-surprised-look-on-its-face-namHULmjEOk "Photo by Cindie Hansen"), [Bo](https://unsplash.com/photos/a-cute-orange-and-white-kitten-looks-at-the-camera-QRIV0RNqg1Y "Photo by Mohammad Rahimi"), [Miso](https://unsplash.com/photos/orange-tabby-cat-looking-at-the-camera-RJJXKODaGpA "Photo by AJ Festa"), [Olive](https://unsplash.com/photos/a-gray-and-white-cat-with-yellow-eyes-voJyMGY5nbE "Photo by Charly Seyler") and [Pepper](https://unsplash.com/photos/a-gray-and-white-kitten-looks-up-attentively-CS3WuMvmGfE "Photo by Eduardo Gorghetto").

## License

[MIT](LICENSE)
