# Litter-Robot Card

<span id="overview"></span>

Check your Litter-Robot’s status and start a cycle from your Home Assistant dashboard. [Try the live demo](demo/index.html) without a robot or a server.

![Three robot cards showing Ready, a full waste drawer and a LitterHopper refill warning.](assets/hero.webp)

<span id="next-steps"></span>

## Quick start

1. [Set up Whisker and install the cards](INSTALLATION.md#requirements). Before the first release, [build the ZIP](BUILD.md#build-for-home-assistant).
2. Edit your dashboard and select **Add card → Litter-Robot Card**.
3. Choose your robot. For YAML, use the [robot card](configuration/OPTIONS.md#litter-robot-card) below and replace `YOUR_DEVICE_ID` with [your robot’s device ID](INSTALLATION.md#add-a-card).

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
```

Save the card. Look for your robot’s name, its [status](FEATURES.md#robot-status) and the [waste drawer gauge](FEATURES.md#litter-and-waste-levels). If a reading is missing, [check your robot’s entities](TROUBLESHOOTING.md#missing-controls-or-gauges).

<span id="what-you-get"></span>

## Activity and pets

Open the [activity panel](FEATURES.md#activity-panel) to check today’s completed cycles and visits. To list the [household’s pets](FEATURES.md#activity-and-pets) once across several robots, [add a pet card](PET-QUICK-START.md) and [hide pets on each robot](configuration/LAYOUT.md#hide-pets).
