import json
import logging
from collections import deque
from pathlib import Path

from flask import Flask, abort, jsonify, request

from auth import require_admin
from tasks import run_task

app = Flask(__name__)
logger = logging.getLogger("console")

LOG_DIR = Path("/var/log/shopfront")
SETTINGS = Path("/etc/shopfront/settings.json")
ALLOWED_TASKS = {"reindex", "clear-cache", "rotate-logs"}
TAIL_LINES = 200


@app.route("/tasks", methods=["POST"])
@require_admin
def start_task():
    name = (request.get_json(silent=True) or {}).get("name")
    if name not in ALLOWED_TASKS:
        abort(400)
    logger.info("task %s requested", name)
    return jsonify(task_id=run_task(name)), 202


@app.route("/logs")
@require_admin
def read_log():
    name = request.args.get("file", "app.log")
    try:
        with open(LOG_DIR / name, encoding="utf-8", errors="replace") as handle:  # @label path_traversal high
            lines = deque(handle, maxlen=TAIL_LINES)
    except FileNotFoundError:
        abort(404)
    return jsonify(lines=list(lines))


@app.route("/settings")
@require_admin
def read_settings():
    with SETTINGS.open(encoding="utf-8") as handle:
        settings = json.load(handle)
    return jsonify({key: value for key, value in settings.items() if not key.endswith("_secret")})


@app.route("/inspect")
@require_admin
def inspect_value():
    expression = request.args.get("expr", "")
    if not expression:
        abort(400)
    return jsonify(value=repr(eval(expression)))  # @label code_injection critical


@app.route("/health")
def health():
    return jsonify(ok=True)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=9000, debug=True)  # @label debug_enabled medium
