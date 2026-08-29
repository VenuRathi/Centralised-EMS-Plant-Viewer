"""Validation and loading for the central Plant LAN line registry."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse


CONFIG_PATH = Path(__file__).with_name("plant_lan_config.json")
LINE_ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


@dataclass(frozen=True)
class PlantLine:
    line_id: str
    name: str
    base_url: str
    enabled: bool
    timeout_seconds: float


def _require_text(value: object, field_name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Plant LAN line {field_name} must be a non-empty string.")
    return value.strip()


def _validate_url(value: object) -> str:
    raw_url = _require_text(value, "base_url").rstrip("/")
    parsed = urlparse(raw_url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Plant LAN line base_url must be an absolute http:// or https:// URL.")
    if parsed.path not in {"", "/"} or parsed.params or parsed.query or parsed.fragment:
        raise ValueError("Plant LAN line base_url must contain only scheme, host, and optional port.")
    return raw_url


def load_plant_lines(config_path: Path = CONFIG_PATH) -> list[PlantLine]:
    try:
        payload = json.loads(config_path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ValueError(f"Plant LAN configuration file is missing: {config_path}") from exc
    except json.JSONDecodeError as exc:
        raise ValueError(f"Plant LAN configuration is invalid JSON: {exc.msg}") from exc

    if not isinstance(payload, dict) or not isinstance(payload.get("lines"), list):
        raise ValueError("Plant LAN configuration must contain a lines array.")

    lines: list[PlantLine] = []
    seen_ids: set[str] = set()
    for entry in payload["lines"]:
        if not isinstance(entry, dict):
            raise ValueError("Each Plant LAN line must be an object.")
        line_id = _require_text(entry.get("id"), "id").lower()
        if not LINE_ID_PATTERN.fullmatch(line_id):
            raise ValueError("Plant LAN line id must use lowercase letters, digits, hyphens, or underscores.")
        if line_id in seen_ids:
            raise ValueError(f"Plant LAN line id '{line_id}' is duplicated.")
        seen_ids.add(line_id)

        enabled_value = entry.get("enabled", True)
        if not isinstance(enabled_value, bool):
            raise ValueError("Plant LAN line enabled must be true or false.")
        enabled = enabled_value
        base_url = str(entry.get("base_url", "")).strip()
        if enabled:
            base_url = _validate_url(base_url)
        elif base_url:
            base_url = _validate_url(base_url)
        timeout_seconds = float(entry.get("timeout_seconds", 5))
        if timeout_seconds <= 0 or timeout_seconds > 60:
            raise ValueError("Plant LAN line timeout_seconds must be greater than 0 and no more than 60.")
        lines.append(
            PlantLine(
                line_id=line_id,
                name=_require_text(entry.get("name"), "name"),
                base_url=base_url,
                enabled=enabled,
                timeout_seconds=timeout_seconds,
            )
        )
    return lines
