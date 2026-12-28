import os

from flask import Flask, abort, request

from auth import require_login

app = Flask(__name__)


@app.route("/projects/archive", methods=["POST"])
@require_login
def archive_project():
    name = request.form.get("project", "")
    if not name:
        abort(400)
    status = os.system(f"tar -czf /srv/archives/{name}.tar.gz -C /srv/projects {name}")  # @label command_injection critical
    if status != 0:
        abort(500)
    return {"archived": name}
