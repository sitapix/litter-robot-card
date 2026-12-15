# Theme variables

Set these [theme](../FEATURES.md#themes) variables in a Home Assistant theme without a leading `--`. Use CSS colors and lengths. Invalid CSS values can leave text hard to read or corners square.

```yaml
# themes/litter-robot.yaml
Litter-Robot orange:
  litter-robot-accent-color: '#ff9500'
  litter-robot-on-accent-color: '#000'
  litter-robot-card-radius: 16px
```

Apply the theme to a dashboard view or your profile. If you use light and dark `modes`, you can choose an accent for each.

## Colors

### `litter-robot-accent-color`

CSS color · Light `#005cc8` · Dark `#0091ff` · Dark with increased contrast `#5cb8ff` · Filled button `#1e6ef4`

Sets the [accent](../FEATURES.md#themes) for the main button label or fill, links, sliders and focus rings.

### `litter-robot-on-accent-color`

CSS color · Default `#fff`

Sets the [text color](../FEATURES.md#themes) on the filled button and a row with keyboard focus. Choose a color that contrasts with your accent.

## Corners

### `litter-robot-card-radius`

CSS length · Continuous corners `40px` · Other browsers `24px`

Sets the [corner radius](../FEATURES.md#themes) of both cards.
