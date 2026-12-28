from flask import Flask, abort, jsonify, request
from lxml import etree

from auth import require_token

app = Flask(__name__)


@app.route("/catalog", methods=["POST"])
@require_token
def upload_catalog():
    parser = etree.XMLParser(resolve_entities=True, no_network=False)
    try:
        root = etree.fromstring(request.get_data(), parser)  # @label xml_parsing medium
    except etree.XMLSyntaxError:
        abort(400)
    return jsonify(products=[node.findtext("name") for node in root.findall("product")])
