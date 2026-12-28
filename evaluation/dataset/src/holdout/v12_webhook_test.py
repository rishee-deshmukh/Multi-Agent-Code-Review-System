import requests
from flask import Flask, abort, jsonify, request

from auth import require_login

app = Flask(__name__)


@app.route("/integrations/test", methods=["POST"])
@require_login
def test_webhook():
    url = (request.get_json(silent=True) or {}).get("url")
    if not url:
        abort(400)
    reply = requests.post(url, json={"event": "ping"}, timeout=5)  # @label ssrf high
    return jsonify(status=reply.status_code, body=reply.text[:500])
