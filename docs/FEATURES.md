# Features

How do visits and cycles work when your cats share several robots?

## Activity and pets

Choose the [robots to show together](configuration/OPTIONS.md#robots) in the editor. Each row shows its own status and levels. Open **⋯** on the row you want to control. On Full, one **Activity & details** panel names the robot that completed each cycle and groups [stats](configuration/OPTIONS.md#stats) by robot.

Home Assistant registers each cat as a separate Whisker device. Its weight and daily visit count belong to the cat across the household. When Miso visits either robot, the shared panel counts the visit once. The counter doesn’t identify which robot Miso used, so the visit shows Miso’s name alone.

[Add a pet card](PET-QUICK-START.md) to see the household’s pets on their own. Each row shows one cat’s readings. Tap a reading to open the sensor behind it.

## Layouts

For a quick check from a wall tablet, **Compact** shows the robot’s name and the readings you can see at a glance. **Full** leaves room for more information and for running the robot. Both [layouts](configuration/OPTIONS.md#layout) keep your selection of robots. Switching back to Full brings back your settings for the extra sections.

## Robot status

The **status line** under the name tells you what the robot is doing. Each reading sits on its own line, called a chip. Alerts can come before the robot’s status. For a fault, look for advice such as **Refit bonnet** or **Clean laser sensors**. Full shows advice under the status. In Compact, hover over the status to read it.

When the robot waits to clean, the card estimates how many minutes remain from the start of the wait and the cycle delay. If the delay changes, the estimate expires or a reading is missing, you’ll see **Waiting to clean**. During sleep, look for the next wake time. You can [hide these times](configuration/OPTIONS.md#show_timing).

## Litter and waste levels

The gauges show the litter supply and how full the waste drawer is. Tap either to open its sensor. The Litter-Robot 3 Connect has a waste gauge alone. [Bars and tanks](configuration/OPTIONS.md#gauges) use the same readings.

Gauges and stats round levels to the nearest whole percent. A reading of 95.35% appears as 95%. Gauge fills and warnings use the unrounded reading.

??? info "How the gauges decide when to warn you"

    When the robot supplies a litter state, the gauge uses it. Only the robot can report **Overfilled**. If Home Assistant has only a percentage, the card estimates the label.

    | Litter level | Gauge label |
    | --- | --- |
    | 0% | **Empty** |
    | Above 0% and below 35% | **Refill** |
    | 35% to below 70% | **Low** |
    | 70% or more | No warning |

    The waste gauge warns at 80% and turns red at 100%. **Low** litter has no warning sign, since the robot can still clean. Look on the status line for the robot’s own **Drawer almost full** warning and the number of cycles left, if available.

<span id="litterhopper-badge"></span>

## LitterHopper chip

A LitterHopper refills the globe. Even when the robot says **Ready**, the hopper itself can need litter. Below the robot’s status, look for **Refill LitterHopper**, **LitterHopper offline** or **LitterHopper jammed**. You can [include normal readings](configuration/OPTIONS.md#hopper_status) too.

[Try a refill warning in the demo](demo/index.html#card=compact&tab=device&hopper=litter_low&hopper_status=always). Switch **LitterHopper** to **Ready** or **Jammed**. The robot stays **Ready** while the hopper chip changes.

Tap the chip to open **Hopper status**. If that sensor is missing or unavailable, or **Hopper connected** reads `off`, the chip opens the connection sensor when available. A disconnected hopper takes precedence over an old status.

??? info "Motor faults"

    A disconnected motor has its own warning. A short circuit and excess current both appear as **LitterHopper motor fault**.

## Robot picture

The [picture](configuration/OPTIONS.md#picture) helps you tell robots apart. The card uses the model and serial number from Home Assistant and can include a fitted hopper. Choosing another [model](configuration/OPTIONS.md#artwork) or [finish](configuration/OPTIONS.md#color) changes only the picture. The robot’s entities still determine what you can do.

## Actions and device controls

An action sends a request to the robot. For example, **Start cycle** asks the robot to clean the globe. A checkmark means Home Assistant accepted the request. Watch the status line to see when cleaning finishes.

Open **⋯ → Device controls** to change a setting such as the cycle delay, lights or panel lock. You’ll see the new value while the robot confirms it. See [how to use the controls](configuration/INTERACTIONS.md#device-controls) and [which ones your model offers](INSTALLATION.md#compatibility).

## Reminders

**Replace filter** follows the [replacement date](configuration/OPTIONS.md#show_filter_reminder) from the robot. **Needs cleaning** follows a [Home Assistant entity](configuration/OPTIONS.md#cleaning_entity) you choose. A toggle can keep that reminder visible from a calendar event until you finish cleaning and turn the toggle off.

## Activity panel

On Full, the panel’s heading tells you what’s inside.

| Heading                | What you’ll find                                                                |
| ---------------------- | ------------------------------------------------------------------------------- |
| **Activity**           | Today’s completed cycles and any visits you’ve chosen to show.                  |
| **Details**            | The pet list, graphs or robot stats, with today’s events hidden or unavailable. |
| **Activity & details** | Both today’s events and at least one of the other sections.                     |

An empty panel has no heading. [Hiding pets](configuration/LAYOUT.md#hide-pets) can leave **Activity** with just this robot’s completed cycles.

Tap the heading to expand the card on desktop or open a full-screen sheet on phones. [Choose how the panel opens](configuration/OPTIONS.md#details) to use the same behavior on every screen. While closed, the row shows the latest visit today, or that there have been none. While open, **Today’s Activity** reads Home Assistant’s history from midnight in its time zone and shows the newest events first.

[Explore the open panel in the demo](demo/index.html#tab=details&details=expanded&stats=total_cycles). Turn off **Show today’s activity**. The heading changes to **Details**. Each cat’s row can still show the time of its last visit today once Home Assistant records it.

## Pet graphs

Both cards start with a **7-day trend** for the last seven complete days. The line shows daily average weights. The bars show daily visit counts.

On the full robot card, open a cat’s row under **Pets**. The row keeps the latest weight and today’s visits. The charts show the average of the recorded daily weights and the average visits per recorded day. Home Assistant’s daily weight statistic can differ from the latest reading.

<img src="assets/pet-charts.webp" width="540" alt="Ada’s 30-day charts with December 4 selected on both the weight line and the visit bars. Her average weight was 9.34 lb and she made 6 visits." />

- Choose **7D** or **30D** for the last 7 or 30 complete days in Home Assistant’s time zone. The arrows move a full period at a time and return to the averages.
- Drag across either chart to see the weekday, date and both readings above the charts. The weight line and visit bars line up by day. With [haptics enabled in the Home Assistant Companion app](https://companion.home-assistant.io/docs/integrations/haptics/), you can feel a tick as you move to another day.
- Lift your finger to keep that day selected. You can also tap a day, hover to preview it or pick a date from the calendar. Switching between **7D** and **30D** keeps the selected date in view.
- Tap the date or **×** to return to the averages. You can also tap the selected point, the active range or outside the charts.
- With the charts focused, use the arrow keys to move one day at a time, **End** for the last day and **Home** or **Escape** for the averages. Open **Daily breakdown** for a table.

The card reads daily statistics when you open a row. Cats viewing the same period share those requests. Moving between days on the charts uses the data already loaded. If every day has zero visits and the weight is unchanged or missing, the row shows a short message.

The pet card shows weight and visits in separate sections. Each weight row shows the latest daily average. Tap a row to see all seven days. The robot card also gives a graph its own section when you [choose sensors](configuration/GRAPHS.md#entities), start it collapsed or hide the pet list.

A dash means there’s no reading for that day. A recorded zero counts toward the number of days with data. For example, if Home Assistant recorded zero visits on Monday and three on Tuesday and has no other readings, the visit chart shows **1.5 / day** across **2/7 days**. The other five slots stay empty.

For one reading at a time, a **history graph** draws sensor values as Home Assistant recorded them. Each cat’s visit counter climbs through the day and resets at midnight.

A **statistics graph** groups readings into periods. Daily averages smooth out weight changes. The change in a visit counter gives visits per period. Home Assistant needs to record statistics for the sensors you choose.

You can choose a [display](configuration/GRAPHS.md#presentation) for each graph on either card and [select the sensors](configuration/GRAPHS.md#entities) it uses.

## Robot stats

A [stat](configuration/OPTIONS.md#stats) is a reading for one robot. For example, [the last weight measured](configuration/STATS.md#pet_weight) tells you what the robot weighed, even if Whisker couldn’t assign the reading to a cat.

## Themes

Both cards inherit the dashboard’s text and background colors. A theme can give them a shared [accent color](configuration/THEME.md#litter-robot-accent-color), [contrasting text](configuration/THEME.md#litter-robot-on-accent-color) and [corner radius](configuration/THEME.md#litter-robot-card-radius).
