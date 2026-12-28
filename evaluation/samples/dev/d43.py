from flask import Flask, jsonify, request

app = Flask(__name__)


@app.route("/calculate")
def calculate():
    expression = request.args.get("expression", "0")
    result = eval(expression)
    return jsonify(result=result)
