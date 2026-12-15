# Installation

## Requirements

- Home Assistant **2024.11** or newer, with the **Litter-Robot** integration configured and at least one robot **device** present.
- You configure the card with a **`device_id`**: pick the robot in the visual editor, or paste the id from **Settings → Devices & services → Litter-Robot → device**.

## Marketplace or HACS

[Open Litter-Robot Card in Marketplace or HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=sitapix&repository=litter-robot-card&category=plugin) and add the repository if prompted. You can also add it by hand.

- **Home Assistant 2026.11 or newer** — As an administrator, go to **Settings → Marketplace → Add from link**. Connect GitHub if prompted. Enter `https://github.com/sitapix/litter-robot-card` and select **Add**. Choose **Dashboard** if asked. See the [Marketplace guide](https://www.home-assistant.io/integrations/marketplace/#custom-repositories).
- **Earlier versions with HACS** — Go to **HACS → ⋯ → Custom repositories**, add the same URL and choose **Dashboard**.

Install **Litter-Robot Card** and reload the dashboard. Both cards share one resource. If the installer added it, skip the manual steps.

## Manual installation

1. Download **`litter-robot-card.zip`** from the [release assets](https://github.com/sitapix/litter-robot-card/releases) or [build it locally](BUILD.md#build-for-home-assistant). GitHub’s separate source archive contains the development files.
2. Extract the ZIP under your Home Assistant configuration directory. The main file should be at `www/community/litter-robot-card/litter-robot-card.js`, with the other modules and pictures beside it.
3. Under **Settings → Dashboards → Resources**, add `/local/community/litter-robot-card/litter-robot-card.js` once as a **JavaScript module**. For YAML-managed resources, add the entry below to the existing `lovelace` section of `configuration.yaml`.

```yaml
lovelace:
  resources:
    - url: /local/community/litter-robot-card/litter-robot-card.js
      type: module
```

Reload the dashboard. For a manual update, replace the contents of the card folder with the new ZIP’s contents and refresh the browser cache. The card loads the other languages, both editors and each robot picture on demand. Mixing files from different releases can leave the card visible while the picture or editor fails to load.

## Compatibility

The same `device_id` configuration works across models. The card finds the controls and readings Home Assistant exposes for that robot. Choosing different artwork only changes the picture.

| Feature                             | Litter-Robot 3 Connect                  | Litter-Robot 4                         | Litter-Robot 5 and 5 Pro                                 |
| ----------------------------------- | --------------------------------------- | -------------------------------------- | -------------------------------------------------------- |
| Gauges                              | Waste drawer                            | Waste drawer and litter                | Waste drawer and litter                                  |
| Card actions                        | Start cycle, Mark drawer empty          | Start cycle                            | Start cycle, Mark drawer empty                           |
| Reset robot in Device controls      | No                                      | Yes                                    | Yes                                                      |
| Cycle delay in minutes              | 3, 7, 15                                | 3, 7, 15, 25, 30                       | 3, 7, 15, 25, 30                                         |
| Lighting                            | Night light switch                      | Globe mode, globe and panel brightness | Night light mode, brightness and color, panel brightness |
| Sleep controls                      | One start time for eight hours of sleep | Readings only                          | Weekly schedule when enabled                             |
| Last weight measured by this robot  | No                                      | Yes                                    | Yes                                                      |
| LitterHopper status                 | No                                      | Yes                                    | Yes                                                      |
| Filter replacement and scoops saved | No                                      | No                                     | Yes                                                      |

The LR3 and LR4 checks use simulated devices based on the [Whisker integration in Home Assistant Core 2026.12.2](https://github.com/home-assistant/core/tree/2026.12.2/homeassistant/components/litterrobot) and [pylitterbot 2025.8.0](https://github.com/natekspencer/pylitterbot/tree/2025.8.0/pylitterbot/robot). Hardware testing is on a Litter-Robot 5. See [Troubleshooting](TROUBLESHOOTING.md#model-compatibility) for sensors that start disabled.

If something does not show up or act correctly on your model, see [Troubleshooting](TROUBLESHOOTING.md) or **[open an issue](https://github.com/sitapix/litter-robot-card/issues)**. Include your HA version, integration version, and robot model when you can.
