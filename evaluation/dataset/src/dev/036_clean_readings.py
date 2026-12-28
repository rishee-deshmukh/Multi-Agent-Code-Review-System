"""Streaming statistics over a CSV file of sensor readings."""
import csv
from collections.abc import Iterator
from pathlib import Path


def iter_readings(path: Path) -> Iterator[float]:
    """Yield the 'value' column one row at a time."""
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            yield float(row["value"])


def mean_reading(path: Path) -> float | None:
    """Return the average reading, or None when the file has no rows."""
    total = 0.0
    count = 0
    for value in iter_readings(path):
        total += value
        count += 1
    return total / count if count else None

# @note clean, polished: constant memory, empty file handled
