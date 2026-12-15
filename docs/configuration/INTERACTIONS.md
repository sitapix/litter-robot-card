# Interactions

| Control               | Tap or click                                          | Press and hold                                    |
| --------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| **Start cycle**       | Starts a clean cycle with `vacuum.start`.             | Opens the vacuum entity’s more-info dialog.       |
| **Reset robot**       | Sends a reset with `button.press`.                    | Opens the reset entity’s more-info dialog.        |
| **Mark drawer empty** | Resets the drawer reading after you empty the drawer. | Opens the drawer reset entity’s more-info dialog. |

While Home Assistant handles a request, the button dims and reads **Sending…**. If the request takes longer and motion is enabled, a spinner appears. A brief checkmark confirms a successful request, and if the service call fails, the button offers a retry. The robot’s status comes from the device.

**Start cycle** is on the card face. LR3 and LR5 also have **Mark drawer empty**. Open **Device controls** with ⋯ to change the cycle delay, lights or panel lock. LR4 and LR5 have **Reset robot** here. This can start a cycle, so check that the globe is clear first. The card blocks both **Start cycle** and **Reset robot** while the robot reports a cat, a cat sensor interruption or a cat sensor fault.

Device controls cover the robot overview without changing the card’s height. Scroll inside the card to reach more settings. The heading stays in place while you scroll or expand a group. To open controls over the dashboard, set [`controls_style`](OPTIONS.md#device-controls). Use the close button or press Escape to return to the overview.

On an LR5, **Night light** shows the current mode. Expand the row to change the mode, adjust brightness, or choose a color. The brightness slider shows the light’s reported percentage. Robots with only globe-light presets keep their mode and brightness pickers.

On LR3, **Sleep starts at** sets the start of the eight-hour sleep window. On LR4, change the schedule in Whisker. On LR5, **Sleep schedule** shows the weekday switches and start/end times enabled in Home Assistant. **Filter maintenance** shows the next replacement, with **Mark filter replaced** to press after you install a new filter.

![Device controls for a Litter-Robot](../assets/device-controls.webp)

Tap a litter or waste gauge to open its sensor details.
