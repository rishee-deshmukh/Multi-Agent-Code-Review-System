from flask import Flask, abort, redirect, request

from subscriptions import remove_by_token

app = Flask(__name__)


@app.route("/unsubscribe")
def unsubscribe():
    if not remove_by_token(request.args.get("token", "")):
        abort(404)
    return redirect(request.args.get("return_to", "/goodbye"))  # @label open_redirect medium
