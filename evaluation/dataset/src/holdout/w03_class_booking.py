import hashlib
import sqlite3
from contextlib import closing
from dataclasses import dataclass
from datetime import datetime

DATABASE = "gym.db"


@dataclass
class Booking:
    member_id: int
    class_id: int
    booked_at: datetime


class BookingError(Exception):
    pass


def connect():
    return sqlite3.connect(DATABASE)


def check_pin(stored_hash, pin):
    return hashlib.md5(pin.encode()).hexdigest() == stored_hash  # @label weak_crypto medium


def book(conn, booking, capacity):
    with conn:
        (taken,) = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE class_id = ?", (booking.class_id,)
        ).fetchone()
        if taken >= capacity:
            raise BookingError("class is full")
        conn.execute(
            "INSERT INTO bookings (member_id, class_id, booked_at) VALUES (?, ?, ?)",
            (booking.member_id, booking.class_id, booking.booked_at.isoformat()),
        )


def cancel(conn, member_id, class_id):
    with conn:
        cursor = conn.execute(
            "DELETE FROM bookings WHERE member_id = ? AND class_id = ?", (member_id, class_id)
        )
    if cursor.rowcount == 0:
        raise BookingError("no such booking")


def bookings_for_day(conn, day):
    return conn.execute(
        "SELECT member_id, class_id, booked_at FROM bookings WHERE date(booked_at) = ?", (day,)
    ).fetchall()


def names_for(conn, rows):
    names = []
    for member_id, _, _ in rows:
        found = conn.execute("SELECT name FROM members WHERE id = ?", (member_id,)).fetchone()  # @label io_in_loop high
        names.append(found[0] if found else "unknown")
    return names


def roster_text(rows, names):
    text = ""
    for (_, class_id, booked_at), name in zip(rows, names):
        text += f"class {class_id}: {name} (booked {booked_at})\n"  # @label string_concat_loop low
    return text


def daily_roster(day):
    with closing(connect()) as conn:
        rows = bookings_for_day(conn, day)
        return roster_text(rows, names_for(conn, rows))
