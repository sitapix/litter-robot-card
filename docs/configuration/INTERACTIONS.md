# Interactions

Use the [actions and device controls](../FEATURES.md#actions-and-device-controls) available for [your robot](../INSTALLATION.md#compatibility).

## Action buttons

Check that the globe is clear before you tap **Start cycle** or **Reset robot**. A reset can start a cycle. You can’t use either button while the robot reports a cat, a cat sensor interruption or a cat sensor fault.

| Button                   | Tap                                                                | Press and hold                      |
| ------------------------ | ------------------------------------------------------------------ | ----------------------------------- |
| **Start cycle**          | Start a clean cycle with `vacuum.start`.                           | Open the vacuum entity.             |
| **Mark drawer empty**    | Reset the LR3’s cycle count after you empty the drawer.            | Open the drawer reset entity.       |
| **Reset robot**          | Send a reset with `button.press`.                                  | Open the reset entity.              |
| **Mark filter replaced** | [Record the replacement](#filter-replacement) with `button.press`. | Open the filter replacement entity. |

On the full card, tap **Start cycle** under the gauges. On an LR3, **Mark drawer empty** sits beside it. The LR4, LR5 and LR5 Pro measure the drawer level during each clean cycle. For **Reset robot** on those models, open **⋯ → Device controls**.

**Reset robot** and **Mark filter replaced** ask you to confirm with a second tap within five seconds. **Mark drawer empty** asks too, unless the drawer is at least 80% full or the robot reports it full or almost full.

After that, you’ll see **Sending…** on the dimmed button. For longer requests, you’ll see a spinner unless you use reduced motion. Check the [status line](../FEATURES.md#robot-status) for progress. If a request fails, tap the same button to retry.

Tap a [litter or waste gauge](../FEATURES.md#litter-and-waste-levels) to open its sensor details.

## Device controls

Tap **⋯** and scroll inside the card to reach the settings. Tap the close button or press Escape to return to the robot. You can also tap outside a popover.

On phones, sheets for **Device controls** and **Activity & details** fill the screen. The close button stays in place as you scroll or expand a group. To dismiss a sheet, flick the title down or pull it past halfway. You can also pull from the list once you’ve scrolled to the top.

For more room, [open the controls over the dashboard](OPTIONS.md#controls_style). If you hide the [action buttons](LAYOUT.md#action-buttons) and keep **⋯**, you’ll find the actions at the top of **Device controls**.

### Lighting

On an LR5, expand **Night light** to change the mode, drag the **Brightness** slider or choose a **Color**. Read the percentage beside the slider for the night light’s brightness. Use **Panel brightness** for the buttons on the robot.

![Litter-Robot 5 controls with Night light closed on the left and open on the right, showing Auto mode, 70% brightness and a white color swatch.](../assets/device-controls.webp)

On an LR4, choose a globe light mode and brightness preset. On an LR3, use the night light switch.

### Sleep schedule

- On an **LR3**, enable sleep mode in Whisker and set **Sleep starts at** for the eight-hour sleep window.
- On an **LR4**, edit the schedule in the Whisker app.
- On an **LR5**, [enable the schedule entities](../TROUBLESHOOTING.md#model-compatibility) in Home Assistant. Open **Sleep schedule** to choose days and set start and end times.

### Filter replacement

On an LR5, open **Filter maintenance** to check the date of your next [filter reminder](../FEATURES.md#reminders). Tap **Mark filter replaced** after you install a new filter.
