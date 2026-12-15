# Cleaning reminder

Use a [toggle helper](https://www.home-assistant.io/integrations/input_boolean/) for the [cleaning reminder](../FEATURES.md#reminders) on a [robot card](../index.md#quick-start). You can [schedule it](#schedule-a-cleaning) and [send phone notifications](#phone-notifications) independently.

<span id="1-a-flag-the-needs-cleaned-boolean"></span>

<span id="5-mark-clean"></span>

<span id="marking-it-clean"></span>

## Add the reminder

Under **Settings → Devices & services → Helpers**, create a **Toggle** named **Litter-Robot needs cleaning**. Copy its entity ID.

If you manage helpers in YAML, you can create the same toggle in `configuration.yaml`.

```yaml
input_boolean:
  litter_robot_needs_cleaning:
    name: Litter-Robot needs cleaning
    icon: mdi:broom
```

In the card editor, open **Reminders → Cleaning reminder entity** and select the toggle. For YAML, use [your robot’s device ID](../INSTALLATION.md#add-a-card) and set [`cleaning_entity`](OPTIONS.md#cleaning_entity) to the toggle’s entity ID.

```yaml
type: custom:litter-robot-card
device_id: YOUR_DEVICE_ID
cleaning_entity: input_boolean.litter_robot_needs_cleaning
```

Turn the toggle on to check for the broom icon and **Needs cleaning**. After you clean the robot, tap the reminder and switch the toggle off.

<img src="../assets/cleaning.webp" width="468" alt="The Laundry Room robot is ready and has a Needs cleaning reminder." />

<span id="2-a-schedule-local-calendar"></span>

<span id="3-an-automation-calendar-event-start-turn-the-flag-on"></span>

<span id="build-the-full-reminder-loop"></span>

## Schedule a cleaning

Start with the [reminder toggle](#add-the-reminder).

1. Go to **Settings → Devices & services → Add integration** and choose **Local Calendar**.
2. Create a calendar for cleaning and add a recurring event. Use a dedicated calendar because each event starts a reminder.
3. Create an automation, open **Edit in YAML** and paste the example. Replace both entity IDs and save.

```yaml
alias: Litter-Robot cleaning reminder
triggers:
  - trigger: calendar
    event: start
    entity_id: calendar.litter_robots
actions:
  - action: input_boolean.turn_on
    target:
      entity_id: input_boolean.litter_robot_needs_cleaning
```

At the start of each event, the automation turns on the toggle. You’ll see the reminder until you switch it off, even after the event ends.

<span id="4-optional-an-alert-that-nags-until-you-mark-it-clean"></span>

## Phone notifications

Use the [reminder toggle](#add-the-reminder) with or without a calendar. For a notification when the toggle turns on and every five hours after that, add this [alert](https://www.home-assistant.io/integrations/alert/) to `configuration.yaml`. Use your toggle’s entity ID and replace `mobile_app_your_phone` with your notifier name.

```yaml
alert:
  clean_litter_robot:
    name: Clean the Litter-Robot
    entity_id: input_boolean.litter_robot_needs_cleaning
    state: 'on'
    message: Clean the Litter-Robot.
    repeat: 300
    notifiers:
      - mobile_app_your_phone
```

Keep [`cleaning_entity`](OPTIONS.md#cleaning_entity) set to the toggle so you can clear the reminder and stop notifications from the card.

<span id="what-counts-as-active"></span>

## Active states

If you already have an entity, [check which states show the reminder](OPTIONS.md#cleaning_entity) before choosing it.
