import json

import pytest

from config.plant_lan_loader import load_plant_lines


def write_config(tmp_path, lines):
    config_path = tmp_path / "plant_lan_config.json"
    config_path.write_text(json.dumps({"lines": lines}), encoding="utf-8")
    return config_path


def test_load_plant_lines_returns_enabled_configured_line(tmp_path):
    config_path = write_config(
        tmp_path,
        [
            {
                "id": "stratapore",
                "name": "Stratapore",
                "base_url": "http://10.20.30.40:5000",
                "enabled": True,
                "timeout_seconds": 8,
            }
        ],
    )

    lines = load_plant_lines(config_path)

    assert lines[0].line_id == "stratapore"
    assert lines[0].base_url == "http://10.20.30.40:5000"
    assert lines[0].timeout_seconds == 8


def test_load_plant_lines_allows_disabled_placeholder_source_url(tmp_path):
    config_path = write_config(
        tmp_path,
        [{"id": "osp", "name": "OSP", "base_url": "", "enabled": False}],
    )

    lines = load_plant_lines(config_path)

    assert lines[0].enabled is False
    assert lines[0].base_url == ""


@pytest.mark.parametrize(
    "line",
    [
        {"id": "Bad ID", "name": "Bad", "base_url": "http://10.20.30.40", "enabled": True},
        {"id": "bad", "name": "Bad", "base_url": "10.20.30.40", "enabled": True},
        {"id": "bad", "name": "Bad", "base_url": "", "enabled": True},
        {"id": "bad", "name": "Bad", "base_url": "http://10.20.30.40", "enabled": "true"},
    ],
)
def test_load_plant_lines_rejects_invalid_line_values(tmp_path, line):
    with pytest.raises(ValueError):
        load_plant_lines(write_config(tmp_path, [line]))
