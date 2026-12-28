import sqlite3

from flask import Flask, jsonify, request

from auth import require_login

app = Flask(__name__)


@app.route("/books")
@require_login
def find_books():
    title = request.args.get("title", "")
    conn = sqlite3.connect("library.db")
    try:
        query = f"SELECT isbn, title, shelf FROM books WHERE title LIKE '%{title}%' LIMIT 100"
        rows = conn.execute(query).fetchall()  # @label sql_injection critical
    finally:
        conn.close()
    return jsonify(rows)
