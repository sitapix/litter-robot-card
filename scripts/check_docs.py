"""Parse the rendered examples in the dashboard test's pinned Core environment."""

import json
import sys
from tempfile import TemporaryDirectory

from homeassistant.components import alert, frontend, input_boolean, lovelace
from homeassistant.components.automation.config import PLATFORM_SCHEMA
from homeassistant.core import HomeAssistant
from homeassistant.util.yaml import parse_yaml
import yaml


def check_example(text: str) -> dict | None:
    # Refuse file imports, secrets and other custom tags before Core handles them.
    yaml.safe_load(text)
    config = parse_yaml(text)
    if not isinstance(config, dict):
        raise ValueError("Expected one YAML mapping")
    if "type" in config:
        return config
    if config.keys() == {"lovelace"}:
        dashboard = lovelace.CONFIG_SCHEMA(config)["lovelace"]
        if dashboard["resource_mode"] != "yaml" or dashboard["resources"] != [
            {
                "type": "module",
                "url": "/local/community/litter-robot-card/litter-robot-card.js",
            }
        ]:
            raise ValueError("Set resource_mode to yaml and register only the card module")
    elif config.keys() == {"alert"}:
        alert.CONFIG_SCHEMA(config)
    elif config.keys() == {"input_boolean"}:
        input_boolean.CONFIG_SCHEMA(config)
    elif "triggers" in config:
        PLATFORM_SCHEMA(config)
    elif text.startswith("# themes/"):
        frontend.CONFIG_SCHEMA({"frontend": {"themes": config}})
    else:
        raise ValueError("No Home Assistant schema for this example")
    return None


async def check_examples() -> None:
    """Alert templates need a Core instance. No integrations or services run."""
    cards = {}
    with TemporaryDirectory() as directory:
        HomeAssistant(directory)
        for location, text in json.load(sys.stdin).items():
            try:
                if (card := check_example(text)) is not None:
                    cards[location] = card
            except Exception as error:
                raise ValueError(f"{location} — {error}") from error
        json.dump(cards, sys.stdout)
