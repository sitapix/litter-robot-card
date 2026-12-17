# Litter-Robot Card

<span id="overview"></span>

Check your Litter-Robot’s status and start a cycle from your Home Assistant dashboard. [Set up your card](#quick-start) or [try the live demo](demo/index.html) without a robot or a server.

<picture>
  <source
    media="(max-width: 640px)"
    srcset="assets/card-variations-mobile.webp"
  />
  <img
    src="assets/card-variations.webp"
    alt="Full and compact cards, three Litter-Robots sharing one activity panel, and Ada’s 30-day weight and visit charts with the same day selected."
  />
</picture>

<span id="next-steps"></span>

## Quick start

[![Install Litter-Robot Card on My Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)][install]

[install]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=sitapix&repository=litter-robot-card&category=plugin
1. [Set up Whisker](INSTALLATION.md#requirements). Click the button above to add the custom repository in [Marketplace or HACS](INSTALLATION.md#marketplace-or-hacs).
2. Install **Litter-Robot Card** and reload your dashboard.
3. Edit your dashboard, select **Add card → Litter-Robot Card** and choose your robot.

For YAML, use the [robot card](configuration/OPTIONS.md#litter-robot-card) below and replace `YOUR_DEVICE_ID` with [your robot’s device ID](INSTALLATION.md#add-a-card).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

Save the card. Look for your robot’s name, its [status](FEATURES.md#robot-status) and the [waste drawer gauge](FEATURES.md#litter-and-waste-levels). If a reading is missing, [check your robot’s entities](TROUBLESHOOTING.md#missing-controls-or-gauges).

<span id="what-you-get"></span>

## Activity and pets

Open the [activity panel](FEATURES.md#activity-panel) to check today’s completed cycles and visits. With several robots, [add them to the same card](configuration/OPTIONS.md#robots) to share one pet list and activity panel. [Try three different models in the demo](demo/index.html#card=group&count=3).

Open a cat’s row to [compare weight and visits](FEATURES.md#pet-graphs) over 7 or 30 days. Select a day on one chart to see it on both.
