# Cleaning reminder

The card can show a "this unit needs cleaning" reminder. Point the
`cleaning_entity` option at any on/off-style entity. When that entity is
**active**, the card shows a header badge (`mdi:broom`, warning color) next to the
status icon, set in bold.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
cleaning_entity: input_boolean.litter_robots_needs_cleaned
```

![Card showing the needs-cleaning badge](../assets/cleaning.webp)

## What counts as "active"

The card uses Home Assistant's standard `stateActive` logic, so what counts as
active depends on the domain:

| Domain          | Active when                                          |
| --------------- | ---------------------------------------------------- |
| `input_boolean` | state is `on`                                        |
| `binary_sensor` | state is `on`                                        |
| `switch`        | state is `on`                                        |
| `alert`         | state is `on` **or** `off` (only `idle` is inactive) |

The `alert` case is intentional. An alert turns `off` when you acknowledge it
while its condition is still active, so the reminder stays visible until the
alert returns to `idle`.

## Marking it clean

Tap the badge to open the standard Home Assistant more-info dialog for the
configured entity. **Tip:** point `cleaning_entity` at the `input_boolean` flag,
so the dialog has the switch that marks the unit clean.

## Build the full reminder loop

These steps build a calendar-driven reminder that turns the badge on
automatically and keeps it on until you mark the unit clean. The example is
generic, so adjust the names and icons to taste.

### 1. A flag (the "needs cleaned" boolean)

```yaml
# configuration.yaml -> input_boolean:
input_boolean:
  litter_robots_needs_cleaned:
    name: Clean Litter Robots
    icon: mdi:cat
```

### 2. A schedule (Local Calendar)

Add the **Local Calendar** integration (Settings → Devices & Services → Add
Integration → Local Calendar) and create a calendar, such as
`calendar.litter_robots`. Add a recurring event for each time you want to clean
the unit.

### 3. An automation: calendar event start → turn the flag on

```yaml
# automations.yaml
alias: Litter Robot Cleaning Reminder
trigger:
  - trigger: calendar
    event: start
    entity_id: calendar.litter_robots
action:
  - action: input_boolean.turn_on
    target:
      entity_id: input_boolean.litter_robots_needs_cleaned
```

### 4. (Optional) An alert that nags until you mark it clean

```yaml
# configuration.yaml -> alert:
alert:
  clean_litter_robots:
    name: Clean Litter Robots
    entity_id: input_boolean.litter_robots_needs_cleaned
    state: 'on'
    title: 🐱 Clean Litter Robots!
    message: Clean the litter robots.
    repeat: 300
    notifiers:
      - mobile_app_your_phone
```

### 5. Mark clean

When you have cleaned the unit, toggle
`input_boolean.litter_robots_needs_cleaned` **off**. That clears the alert and
removes the card badge until the next calendar event turns the flag back on.

You can also tap the badge on the card (with `cleaning_entity` pointed at the
boolean) to open its more-info dialog and flip it off there.
