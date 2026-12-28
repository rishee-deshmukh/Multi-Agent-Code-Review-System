import base64
import pickle

from flask import Flask, jsonify, request

app = Flask(__name__)


@app.route("/cart")
def show_cart():
    saved = request.cookies.get("cart")
    if not saved:
        return jsonify(items=[])
    items = pickle.loads(base64.b64decode(saved))  # @label deserialization critical
    return jsonify(items=items)
