# Add a pet card

Show each cat’s weight and visits on your dashboard. [Try the demo](demo/index.html#card=pets).

[![Install Litter-Robot Card on My Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)][install]

[install]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=sitapix&repository=litter-robot-card&category=plugin

The pet card comes with **Litter-Robot Card**. If you need to install it, click the button above to add the custom repository in [Marketplace or HACS](INSTALLATION.md#marketplace-or-hacs), then install **Litter-Robot Card** and reload your dashboard.

1. Create a profile for each cat in the Whisker app and [set up Whisker](INSTALLATION.md#requirements) in Home Assistant.
2. Edit your dashboard and select **Add card → Litter-Robot Pet Card**.
3. Leave **Pets** empty for [all the household’s pets](FEATURES.md#activity-and-pets).

For YAML, use this [pet card](configuration/PET-CARD.md#litter-robot-pet-card).

```yaml
type: custom:litter-robot-pet-card
```

Save the card. Under **Pets**, look for a row for each cat with its weight and visits today. Tap a reading to open its sensor. Under **Weight history** and **Visit history**, tap a cat to see each of the last seven complete days.

<img src="assets/pet-card.webp" width="440" alt="Today’s readings and seven-day weight and visit trends for Miso, Olive and Pepper." />
