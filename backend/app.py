"""
SimplexOrcista — API REST em Flask.

Rotas:
  GET  /api/saude                     verificação simples
  GET  /api/exemplos/radioterapico    modelo de exemplo
  POST /api/resolver                  Simplex tabular (todas as iterações)
  POST /api/inteira                   Branch & Bound (versão inicial)

Também serve o front-end (pasta ../frontend), assim basta rodar:
    python app.py   e abrir  http://127.0.0.1:5000
"""

from __future__ import annotations

from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from branch_bound import branch_and_bound
from simplex import RADIOTERAPICO, resolver

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"

app = Flask(__name__, static_folder=None)


@app.after_request
def cors(resp):
    # permite abrir o front-end por outro servidor (ex.: Live Server do VS Code)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return resp


def _modelo_da_requisicao() -> dict:
    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        raise ValueError("envie o modelo em JSON no corpo da requisição")
    return dados


@app.get("/api/saude")
def saude():
    return jsonify(ok=True, sistema="SimplexOrcista")


@app.get("/api/exemplos/radioterapico")
def exemplo_radioterapico():
    return jsonify(RADIOTERAPICO)


@app.route("/api/resolver", methods=["POST", "OPTIONS"])
def api_resolver():
    if request.method == "OPTIONS":
        return "", 204
    try:
        return jsonify(resolver(_modelo_da_requisicao()))
    except ValueError as e:
        return jsonify(erro=str(e)), 400
    except RuntimeError as e:
        return jsonify(erro=str(e)), 422


@app.route("/api/inteira", methods=["POST", "OPTIONS"])
def api_inteira():
    if request.method == "OPTIONS":
        return "", 204
    try:
        return jsonify(branch_and_bound(_modelo_da_requisicao()))
    except ValueError as e:
        return jsonify(erro=str(e)), 400
    except RuntimeError as e:
        return jsonify(erro=str(e)), 422


@app.get("/")
def index():
    return send_from_directory(FRONTEND, "index.html")


@app.get("/<path:arquivo>")
def estaticos(arquivo: str):
    return send_from_directory(FRONTEND, arquivo)


if __name__ == "__main__":
    app.run(debug=True)
