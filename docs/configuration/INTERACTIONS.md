# Interactions

| Control               | Tap or click                                          | Press and hold                                    |
| --------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| **Start cycle**       | Starts a clean cycle with `vacuum.start`.             | Opens the vacuum entity’s more-info dialog.       |
| **Reset robot**       | Sends a reset with `button.press`.                    | Opens the reset entity’s more-info dialog.        |
| **Mark drawer empty** | Resets the drawer reading after you empty the drawer. | Opens the drawer reset entity’s more-info dialog. |

While Home Assistant handles a request, the button dims and reads **Sending…**. A spinner appears for longer requests when motion is enabled. A checkmark briefly acknowledges a successful request. If the service call fails, the button offers a retry. The robot’s status comes from the device.

The card face keeps **Start cycle** and **Mark drawer empty** within one tap. Open **Device controls** with the ⋯ button in the card’s top corner to find **Reset robot**, **Cycle delay**, **Panel brightness**, and **Lock panel buttons**.

Settings cover the robot overview. The header stays in place while you scroll or expand a group. Use the close button or press Escape to return to the overview.

On an LR5, **Night light** shows the current mode. Expand the row to change the mode, adjust brightness, or choose a color. The brightness slider shows the light’s reported percentage. Robots with only globe-light presets keep their mode and brightness pickers.

**Sleep schedule** shows the weekday switches and start/end times enabled in Home Assistant for this robot. **Filter maintenance** shows the next replacement and **Mark filter replaced**. Press it after installing a new filter.

![Device controls for a Litter-Robot](../assets/device-controls.webp)

Tap a litter or waste gauge to open its sensor details.
