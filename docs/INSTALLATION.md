# Installation

[Try the demo](demo/index.html) or install both cards from one ZIP.

## Requirements

Use Home Assistant **2024.11 or newer**. Set up the [Whisker integration](https://www.home-assistant.io/integrations/litterrobot/) and check for your robot under **Settings → Devices & services → Whisker**.

Before the first release, [build the ZIP](BUILD.md#build-for-home-assistant) and [install it manually](#manual-installation). Once a release is available, you can also use [Marketplace or HACS](#marketplace-or-hacs).

## Manual installation

1. Use the [local build](BUILD.md#build-for-home-assistant) of `litter-robot-card.zip`. After publication, you can download the same file from the [release assets](https://github.com/sitapix/litter-robot-card/releases). GitHub’s **Source code** archives contain the development files.
2. Extract the ZIP into `www/community/litter-robot-card/` under your Home Assistant configuration directory. Keep the modules and robot pictures beside `litter-robot-card.js`.
3. If you already manage resources in YAML, use the [YAML instructions](#yaml-resources) instead. Otherwise, open [**Settings → Dashboards → Resources**](https://my.home-assistant.io/redirect/lovelace_resources/). Register `litter-robot-card.js` as a **JavaScript module** using this URL. Leave the other files unregistered.

```text
/local/community/litter-robot-card/litter-robot-card.js
```

If you used the dashboard UI in step 3, leave resource management in the UI and [add a card](#add-a-card).

### YAML resources

Use this only if you already [manage resources in YAML](https://www.home-assistant.io/dashboards/dashboards/#adding-yaml-dashboards). Append the module to the existing `lovelace.resources` list in `configuration.yaml`. Keep the existing entries and use one `lovelace` section.

```yaml
lovelace:
  resource_mode: yaml
  resources:
    - url: /local/community/litter-robot-card/litter-robot-card.js
      type: module
```

After editing the YAML list, choose **Reload resources** in the dashboard menu and reload the dashboard.

### Update a manual installation

Replace all the files in the card folder with the new build and clear your browser cache. Mixing releases can [break the pictures, translations or editor](TROUBLESHOOTING.md#missing-picture-language-or-visual-editor).

## Marketplace or HACS

Use this route once the first release is available.

[![Install Litter-Robot Card on My Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)][install]

1. Use the [Install on My Home Assistant][install] link and confirm your Home Assistant address.
2. If prompted, connect GitHub and add the repository. Choose **Dashboard** for the type.
3. Install **Litter-Robot Card**, reload your dashboard and [add a card](#add-a-card).

[install]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=sitapix&repository=litter-robot-card&category=plugin

### Add the repository by hand

If the button doesn’t open the card, copy this repository URL.

```text
https://github.com/sitapix/litter-robot-card
```

- On **Home Assistant 2026.11 or newer**, sign in as an administrator and open **Settings → Marketplace → Add from link**. Paste the URL under **GitHub link** and select **Add**. See the [Marketplace guide](https://www.home-assistant.io/integrations/marketplace/#custom-repositories) for GitHub setup.
- On **earlier versions with HACS**, open **HACS → ⋯ → Custom repositories**, paste the URL, choose **Dashboard** and select **Add**.

Install **Litter-Robot Card**, reload your dashboard and skip to [Add a card](#add-a-card).

## Add a card

Reload your dashboard and follow the [robot quick start](index.md#quick-start) or [pet quick start](PET-QUICK-START.md).

For the robot’s [`device_id`](configuration/OPTIONS.md#device_id), open your robot under **Settings → Devices & services → Whisker**. Copy the part of the page URL after `/device/` and use it in place of `YOUR_DEVICE_ID`.

## Compatibility

Use the same YAML for all models, including Evo. Your robot’s Whisker entities determine which readings and controls you can use. You can [change the picture](configuration/LAYOUT.md#picture) without changing those controls.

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

**Litter-Robot Evo** — The card recognizes the model name and `LRE` serial prefix and includes [Evo artwork](configuration/OPTIONS.md#artwork). The readings and controls in this table remain unverified for Evo. Open the Evo under **Settings → Devices & services → Whisker** and [check its entities](TROUBLESHOOTING.md#missing-controls-or-gauges) to see which ones you have.

I test on a Litter-Robot 5. For the LR3 and LR4, I use simulated devices based on the [Whisker integration in Home Assistant Core 2026.12.2](https://github.com/home-assistant/core/tree/2026.12.2/homeassistant/components/litterrobot) and [pylitterbot 2025.8.0](https://github.com/natekspencer/pylitterbot/tree/2025.8.0/pylitterbot/robot).

If you’re missing a reading or control, [check the optional entities](TROUBLESHOOTING.md#model-compatibility) or [report the problem](TROUBLESHOOTING.md#getting-help).
