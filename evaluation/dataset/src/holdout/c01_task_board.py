import sqlite3
from contextlib import closing

from flask import Flask, abort, jsonify, request

from auth import current_user_id, require_login

app = Flask(__name__)
SORT_COLUMNS = {"due": "due_date", "title": "title", "created": "created_at"}


@app.route("/tasks")
@require_login
def list_tasks():
    column = SORT_COLUMNS.get(request.args.get("sort", "due"))
    if column is None:
        abort(400)
    with closing(sqlite3.connect("tasks.db")) as conn:
        rows = conn.execute(
            f"SELECT id, title, due_date FROM tasks WHERE owner_id = ? ORDER BY {column} LIMIT 100",
            (current_user_id(),),
        ).fetchall()
    return jsonify(rows)

# @note clean: the only interpolated part is a column name taken from a fixed map
