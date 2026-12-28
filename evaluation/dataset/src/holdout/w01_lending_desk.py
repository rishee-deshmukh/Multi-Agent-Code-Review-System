import logging
import sqlite3
from contextlib import closing
from datetime import date, timedelta

from flask import Flask, abort, jsonify, request

from auth import require_librarian

app = Flask(__name__)
logger = logging.getLogger("lending")

LOAN_DAYS = 21
DATABASE = "lending.db"


def connect():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def due_date(start):
    return start + timedelta(days=LOAN_DAYS)


@app.route("/loans", methods=["POST"])
@require_librarian
def create_loan():
    payload = request.get_json(silent=True) or {}
    member_id = payload.get("member_id")
    isbn = payload.get("isbn")
    if not isinstance(member_id, int) or not isinstance(isbn, str):
        abort(400)
    with closing(connect()) as conn, conn:
        conn.execute(
            "INSERT INTO loans (member_id, isbn, due) VALUES (?, ?, ?)",
            (member_id, isbn, due_date(date.today()).isoformat()),
        )
    logger.info("loan created for member %s", member_id)
    return jsonify(ok=True), 201


@app.route("/members")
@require_librarian
def search_members():
    surname = request.args.get("surname", "")
    with closing(connect()) as conn:
        rows = conn.execute(
            "SELECT id, surname, joined FROM members WHERE surname = '" + surname + "'"  # @label sql_injection critical
        ).fetchall()
    return jsonify([dict(row) for row in rows])


@app.route("/loans/overdue")
@require_librarian
def overdue_report():
    today = date.today().isoformat()
    with closing(connect()) as conn:
        loans = conn.execute("SELECT member_id, isbn, due FROM loans WHERE returned IS NULL").fetchall()
        members = conn.execute("SELECT id, surname FROM members").fetchall()

    report = []
    for loan in loans:
        if loan["due"] >= today:
            continue
        for member in members:  # @label quadratic high
            if member["id"] == loan["member_id"]:
                report.append({"surname": member["surname"], "isbn": loan["isbn"], "due": loan["due"]})
    return jsonify(report)


@app.route("/shelves")
@require_librarian
def shelf_positions():
    wanted = request.args.getlist("isbn")[:50]
    with closing(connect()) as conn:
        books = conn.execute("SELECT isbn, shelf FROM books").fetchall()

    positions = {}
    for isbn in wanted:
        ordered = sorted(books, key=lambda book: book["isbn"])  # @label repeated_work medium
        for book in ordered:  # @label? quadratic medium
            if book["isbn"] == isbn:
                positions[isbn] = book["shelf"]
                break
    return jsonify(positions)
