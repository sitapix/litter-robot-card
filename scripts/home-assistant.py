# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = [
#   "homeassistant==2026.12.2",
#   "home-assistant-frontend==20261125.5",
#   "aiogithubapi==26.0.0",
# ]
# ///
"""Use the same Home Assistant for the dashboard and documentation tests."""

import json
import signal
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

from homeassistant.components.marketplace.repositories.base import RepositoryManifest
from homeassistant.components.marketplace.repositories.plugin import PluginRepository


def install_card(directory: str) -> str:
    """Let Marketplace choose and extract an asset from a local release."""
    release = Path("dist/release")
    package = json.loads(Path("package.json").read_text())
    manager = SimpleNamespace(core=SimpleNamespace(config_path=directory))
    card = PluginRepository(manager, f"sitapix/{package['name']}")
    card.repository_manifest = RepositoryManifest.from_dict(
        json.loads(Path("hacs.json").read_text())
    )
    # Stand in for GitHub's asset list. Core supplies the actual installer.
    assets = list(release.iterdir())
    card.releases.objects = [SimpleNamespace(assets=assets)]
    card.data.selected_tag = package["version"]
    card.resolve_content()
    archive = card._find_target_asset(assets)
    if archive != release / "litter-robot-card.zip":
        raise ValueError(f"Marketplace selected {archive} instead of the release ZIP")
    card._extract_resource_archive(archive.name, archive.read_bytes())
    return card.generate_dashboard_resource_url()


def store(config: Path, key: str, version: int, data: dict) -> None:
    (config / ".storage" / key).write_text(
        json.dumps({"key": key, "version": version, "minor_version": 1, "data": data})
    )


if sys.argv[1:] == ["--check-docs"]:
    import asyncio

    from check_docs import check_examples

    asyncio.run(check_examples())
    sys.exit(0)


with TemporaryDirectory(prefix="litter-robot-test-") as directory:
    config = Path(directory)
    resource = install_card(directory)
    (config / "configuration.yaml").write_text(f"""
homeassistant:
  name: Card test
  time_zone: UTC
  country: US
  latitude: 0
  longitude: 0
  elevation: 0
http:
  server_host: 127.0.0.1
  server_port: {int(sys.argv[1])}
frontend:
lovelace:
  resource_mode: yaml
  resources:
    - url: {resource}
      type: module
""")
    (config / ".storage").mkdir()
    # Leave user creation to the test, without setting up external services.
    store(config, "onboarding", 4, {"done": ["core_config", "analytics", "integration"]})
    view = {"title": "Test", "type": "masonry", "cards": []}
    store(config, "lovelace", 1, {"config": {"views": [view]}})
    # Playwright stops the entire process group. Wait for Core to exit
    # before removing its temporary config and the test user's credentials.
    with subprocess.Popen(
        [sys.executable, "-m", "homeassistant", "--ignore-os-check", "-c", directory]
    ) as core:
        signal.signal(signal.SIGTERM, lambda *_: core.terminate())
        sys.exit(core.wait())
