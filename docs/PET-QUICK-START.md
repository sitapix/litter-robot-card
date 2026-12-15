# Add a pet card

Show each cat’s weight and visits on your dashboard. You can [try the demo](demo/index.html#card=pets) before installing.

1. Create a profile for each cat in the Whisker app. [Set up Whisker and install the cards](INSTALLATION.md#requirements) once for both cards.
2. Edit your dashboard and select **Add card → Litter-Robot Pet Card**.
3. Leave **Pets** empty for [all the household’s pets](FEATURES.md#activity-and-pets). For YAML, use this [pet card](configuration/PET-CARD.md#litter-robot-pet-card).

```yaml
type: custom:litter-robot-pet-card
```

Save the card. Under **Pets**, look for a row for each cat with its weight and visits today. Tap a reading to open its sensor.

<img src="assets/pet-card.webp" width="468" alt="Miso weighs 11.3 lb, Olive 13 lb and Pepper 7.6 lb. Each row includes today’s visits." />
