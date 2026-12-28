import html

from flask import Flask, abort

from auth import require_login
from directory import find_profile

app = Flask(__name__)


@app.route("/people/<int:person_id>")
@require_login
def profile_card(person_id):
    profile = find_profile(person_id)
    if profile is None:
        abort(404)
    name = html.escape(profile["name"])
    bio = html.escape(profile["bio"])
    return f"<article><h1>{name}</h1><p>{bio}</p></article>"

# @note clean: both values escaped before they reach the page
