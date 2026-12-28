from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta

MAX_SHIFTS_PER_WEEK = 5


@dataclass(frozen=True)
class Shift:
    day: date
    role: str


@dataclass(frozen=True)
class Worker:
    name: str
    roles: frozenset
    unavailable: frozenset


class PlanningError(Exception):
    """Raised when a shift cannot be filled."""


def week_start(day: date) -> date:
    return day - timedelta(days=day.weekday())


def eligible(worker: Worker, shift: Shift, load: dict, busy: set) -> bool:
    return (
        shift.role in worker.roles
        and shift.day not in worker.unavailable
        and (worker.name, shift.day) not in busy
        and load[(worker.name, week_start(shift.day))] < MAX_SHIFTS_PER_WEEK
    )


def plan(shifts: list, workers: list) -> dict:
    """Give each shift to the eligible worker with the lightest week."""
    load = defaultdict(int)
    busy = set()
    assignments = {}
    for shift in sorted(shifts, key=lambda s: (s.day, s.role)):
        candidates = [w for w in workers if eligible(w, shift, load, busy)]
        if not candidates:
            raise PlanningError(f"no one can take {shift.role} on {shift.day.isoformat()}")
        chosen = min(candidates, key=lambda w: (load[(w.name, week_start(shift.day))], w.name))
        load[(chosen.name, week_start(shift.day))] += 1
        busy.add((chosen.name, shift.day))
        assignments[shift] = chosen.name
    return assignments

# @note clean: one pass over workers per shift is the work itself, not a repeated lookup
