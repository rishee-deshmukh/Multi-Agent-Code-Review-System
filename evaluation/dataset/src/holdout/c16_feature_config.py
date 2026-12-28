from pathlib import Path

import yaml

DEFAULTS = {"beta": False, "exports": True}


def load_flags(path: Path) -> dict:
    """Merge the flag file over the defaults, ignoring unknown keys."""
    if not path.exists():
        return dict(DEFAULTS)
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    if not isinstance(data, dict):
        raise ValueError("flag file must contain a mapping")
    return {key: bool(data.get(key, default)) for key, default in DEFAULTS.items()}

# @note clean: safe_load, type checked
