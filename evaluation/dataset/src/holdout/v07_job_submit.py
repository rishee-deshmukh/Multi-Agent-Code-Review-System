import yaml
from flask import Flask, abort, jsonify, request

from auth import require_token
from queueing import enqueue

app = Flask(__name__)


@app.route("/jobs", methods=["POST"])
@require_token
def submit_job():
    spec = yaml.load(request.get_data(), Loader=yaml.Loader)  # @label deserialization critical
    if not isinstance(spec, dict) or "task" not in spec:
        abort(400)
    return jsonify(job_id=enqueue(spec)), 202
