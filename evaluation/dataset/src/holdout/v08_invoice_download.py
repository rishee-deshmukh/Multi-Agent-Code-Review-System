import os

from flask import Flask, abort, request, send_file

from auth import require_login

app = Flask(__name__)
INVOICE_DIR = "/srv/billing/invoices"


@app.route("/invoices/file")
@require_login
def invoice_file():
    name = request.args.get("name", "")
    path = os.path.join(INVOICE_DIR, name)
    if not os.path.isfile(path):
        abort(404)
    return send_file(path, as_attachment=True)  # @label path_traversal high
