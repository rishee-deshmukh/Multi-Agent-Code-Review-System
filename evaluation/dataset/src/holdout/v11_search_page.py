from flask import Flask, request

from catalog import search

app = Flask(__name__)


@app.route("/search")
def search_page():
    term = request.args.get("q", "")
    hits = search(term, limit=20)
    count = len(hits)
    return f"<html><body><h2>{count} results for {term}</h2></body></html>"  # @label xss high
