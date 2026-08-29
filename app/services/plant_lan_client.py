"""Read-only client for source dashboards available on the Plant LAN."""

from __future__ import annotations

from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from config.plant_lan_loader import PlantLine, load_plant_lines


class PlantLanSourceError(ValueError):
    """A configured source could not provide valid dashboard data."""


def _read_json(line: PlantLine, path: str, query: dict[str, str | int | None] | None = None) -> Any:
    if not line.enabled or not line.base_url:
        raise PlantLanSourceError(f"Line '{line.name}' is not enabled or has no source URL configured.")
    query_values = {key: str(value) for key, value in (query or {}).items() if value not in {None, ""}}
    url = f"{line.base_url}{path}"
    if query_values:
        url = f"{url}?{urlencode(query_values)}"
    try:
        request = Request(url, headers={"Accept": "application/json"}, method="GET")
        with urlopen(request, timeout=line.timeout_seconds) as response:  # nosec B310: validated internal config URL
            if response.status != 200:
                raise PlantLanSourceError(f"Line '{line.name}' returned HTTP {response.status}.")
            import json

            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise PlantLanSourceError(f"Line '{line.name}' returned HTTP {exc.code}.") from exc
    except URLError as exc:
        raise PlantLanSourceError(f"Line '{line.name}' is unreachable: {exc.reason}.") from exc
    except TimeoutError as exc:
        raise PlantLanSourceError(f"Line '{line.name}' timed out after {line.timeout_seconds:g} seconds.") from exc
    except ValueError:
        raise
    except Exception as exc:  # pragma: no cover - defensive network boundary
        raise PlantLanSourceError(f"Line '{line.name}' could not be read: {exc}.") from exc


def list_lines() -> list[dict[str, Any]]:
    """Return safe, non-secret configuration data for the dashboard selector."""
    return [
        {
            "id": line.line_id,
            "name": line.name,
            "enabled": line.enabled,
            "configured": bool(line.base_url),
            "timeoutSeconds": line.timeout_seconds,
        }
        for line in load_plant_lines()
    ]


def _get_line(line_id: str) -> PlantLine:
    normalized = (line_id or "").strip().lower()
    for line in load_plant_lines():
        if line.line_id == normalized:
            return line
    raise PlantLanSourceError("Select a configured Plant LAN line.")


def _decorate_dashboard(payload: Any, line: PlantLine) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise PlantLanSourceError(f"Line '{line.name}' returned an invalid dashboard response.")
    response = dict(payload)
    response["line"] = {"id": line.line_id, "name": line.name}
    for meter in response.get("meters", []):
        if isinstance(meter, dict):
            meter["lineId"] = line.line_id
            meter["lineName"] = line.name
    selected = response.get("selectedMeter")
    if isinstance(selected, dict):
        selected["lineId"] = line.line_id
        selected["lineName"] = line.name
    return response


def get_dashboard(line_id: str, meter_id: str, trend_parameter_key: str, trend_hours: int | None) -> dict[str, Any]:
    line = _get_line(line_id)
    payload = _read_json(
        line,
        "/api/dashboard",
        {
            "meterId": meter_id,
            "trendParameterKey": trend_parameter_key,
            "trendHours": trend_hours,
        },
    )
    return _decorate_dashboard(payload, line)


def get_hourly_energy(line_id: str, meter_id: str, hours: int) -> Any:
    line = _get_line(line_id)
    return _read_json(line, f"/api/meters/{quote(meter_id, safe='')}/hourly-energy", {"hours": hours})
