"""Load application settings from a JSON file."""
import json
from dataclasses import dataclass
from pathlib import Path

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100


@dataclass(frozen=True)
class Settings:
    """Validated application settings."""

    title: str
    page_size: int = DEFAULT_PAGE_SIZE


def load_settings(path: Path) -> Settings:
    """Read and validate the settings file.

    Raises:
        OSError: the file cannot be read.
        ValueError: the content is not valid JSON or a value is invalid.
    """
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or not isinstance(data.get("title"), str):
        raise ValueError("settings need a string 'title'")
    page_size = data.get("page_size", DEFAULT_PAGE_SIZE)
    if not isinstance(page_size, int) or not 1 <= page_size <= MAX_PAGE_SIZE:
        raise ValueError(f"page_size must be between 1 and {MAX_PAGE_SIZE}")
    return Settings(title=data["title"], page_size=page_size)

# @note clean, polished: developer-supplied path, validated types and range
