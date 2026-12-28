from defusedxml import ElementTree
from flask import Flask, abort, jsonify, request

from auth import require_token

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024


@app.route("/supplier-feed", methods=["POST"])
@require_token
def supplier_feed():
    try:
        root = ElementTree.fromstring(request.get_data())
    except (ElementTree.ParseError, ValueError):
        abort(400)
    skus = [item.get("sku") for item in root.findall("item") if item.get("sku")]
    return jsonify(skus=skus)

# @note clean: defusedxml rejects entity tricks (its errors are ValueErrors), body size capped
