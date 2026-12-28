import csv
import math
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

import psycopg2

DATABASE_URL = "postgresql://billing:Vx3!mK8qRt5z@db.internal.example/parking"  # @label hardcoded_credentials high
HOURLY_CENTS = 300
DAILY_CAP_CENTS = 2000


@dataclass(frozen=True)
class Stay:
    plate: str
    entered: datetime
    left: datetime


def read_stays(path: Path):
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            yield Stay(
                row["plate"],
                datetime.fromisoformat(row["entered"]),
                datetime.fromisoformat(row["left"]),
            )


def charge(stay: Stay) -> int:
    hours = math.ceil((stay.left - stay.entered).total_seconds() / 3600)
    return min(max(hours, 0) * HOURLY_CENTS, DAILY_CAP_CENTS)


def exempt_stays(stays, permit_plates: list[str]):
    exempt = []
    for stay in stays:
        for plate in permit_plates:  # @label quadratic high
            if stay.plate == plate:
                exempt.append(stay)
                break
    return exempt


def busiest_first(stays, plates):
    ranking = {}
    for plate in plates:
        by_length = sorted(stays, key=lambda s: s.left - s.entered, reverse=True)  # @label repeated_work medium
        ranking[plate] = next((i for i, s in enumerate(by_length) if s.plate == plate), None)  # @label? quadratic medium
    return ranking


def store_charges(stays):
    conn = psycopg2.connect(DATABASE_URL)
    try:
        with conn, conn.cursor() as cur:
            cur.executemany(
                "INSERT INTO charges (plate, entered, cents) VALUES (%s, %s, %s)",
                [(stay.plate, stay.entered, charge(stay)) for stay in stays],
            )
    finally:
        conn.close()
