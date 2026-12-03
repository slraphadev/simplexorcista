"""
SimplexOrcista — forma dual e sua resolução pelo Simplex tabular (DC03).

Regras de construção (Hillier & Lieberman, tabela "primal-dual"):

  Primal MAX  (A x ? b, x >= 0)          Dual MIN  W = b·y,  Aᵀ y >= c
     restrição i  <=   ->  y_i >= 0
     restrição i  >=   ->  y_i <= 0
     restrição i  =    ->  y_i livre

  Primal MIN  (A x ? b, x >= 0)          Dual MAX  W = b·y,  Aᵀ y <= c
     restrição i  >=   ->  y_i >= 0
     restrição i  <=   ->  y_i <= 0
     restrição i  =    ->  y_i livre

Como o Simplex trabalha só com variáveis >= 0, o dual é resolvido com as
substituições  y_i = -y_i'  (y_i <= 0)  e  y_i = y_i' - y_i''  (y_i livre).
O valor ótimo de y_i é o preço-sombra da restrição i do primal.
"""

from __future__ import annotations

from fractions import Fraction

from simplex import formatar, frac, resolver, validar_modelo

SINAL_VAR = {
    ("max", "<="): ">=0", ("max", ">="): "<=0", ("max", "="): "livre",
    ("min", ">="): ">=0", ("min", "<="): "<=0", ("min", "="): "livre",
}


def montar_dual(mod: dict) -> dict:
    """Modelo dual (já validado o primal), com as condições de sinal das variáveis y."""
    m, n = len(mod["A"]), len(mod["c"])
    obj = "min" if mod["objetivo"] == "max" else "max"
    sinal = ">=" if mod["objetivo"] == "max" else "<="
    return {
        "objetivo": obj,
        "nomes": [f"y{i + 1}" for i in range(m)],
        "c": list(mod["b"]),
        "A": [[mod["A"][i][j] for i in range(m)] for j in range(n)],
        "sinais": [sinal] * n,
        "b": list(mod["c"]),
        "sinal_var": [SINAL_VAR[(mod["objetivo"], s)] for s in mod["sinais"]],
        "associacao": [f"y{i + 1} ↔ restrição R{i + 1}" for i in range(m)] +
                      [f"restrição D{j + 1} ↔ {mod['nomes'][j]}" for j in range(n)],
    }


def _substituir(dual: dict) -> tuple[dict, list[tuple[int, int, str]], list[str]]:
    """Troca y <= 0 e y livre por variáveis >= 0. Devolve (modelo, colunas, textos)."""
    colunas: list[tuple[int, int, str]] = []     # (índice de y, sinal, nome da nova variável)
    textos: list[str] = []
    for i, sv in enumerate(dual["sinal_var"]):
        y = dual["nomes"][i]
        if sv == ">=0":
            colunas.append((i, 1, y))
        elif sv == "<=0":
            colunas.append((i, -1, f"{y}'"))
            textos.append(f"{y} ≤ 0  →  {y} = −{y}',  {y}' ≥ 0")
        else:
            colunas.append((i, 1, f"{y}'"))
            colunas.append((i, -1, f"{y}''"))
            textos.append(f"{y} livre  →  {y} = {y}' − {y}'',  {y}', {y}'' ≥ 0")
    modelo = {
        "objetivo": dual["objetivo"],
        "c": [dual["c"][i] * s for i, s, _ in colunas],
        "A": [[linha[i] * s for i, s, _ in colunas] for linha in dual["A"]],
        "sinais": list(dual["sinais"]),
        "b": list(dual["b"]),
        "nomes": [nome for _, _, nome in colunas],
    }
    return modelo, colunas, textos


def _serial(dual: dict) -> dict:
    return {
        "objetivo": dual["objetivo"],
        "nomes": dual["nomes"],
        "c": [formatar(v) for v in dual["c"]],
        "A": [[formatar(v) for v in l] for l in dual["A"]],
        "sinais": dual["sinais"],
        "b": [formatar(v) for v in dual["b"]],
        "sinal_var": dual["sinal_var"],
        "associacao": dual["associacao"],
    }


def resolver_dual(modelo: dict) -> dict:
    mod = validar_modelo(modelo)
    dual = montar_dual(mod)
    sub, colunas, textos = _substituir(dual)
    sub["metodo"] = mod["metodo"]
    r = resolver(sub, alternativas=False)
    primal = resolver(modelo, alternativas=False)

    saida = {
        "modelo_dual": _serial(dual),
        "substituicoes": textos,
        "modelo_resolvido": {**{k: [formatar(v) for v in sub[k]] for k in ("c", "b")},
                             "A": [[formatar(v) for v in l] for l in sub["A"]],
                             "sinais": sub["sinais"], "nomes": sub["nomes"],
                             "objetivo": sub["objetivo"]},
        "resolucao": r,
        "status": r["status"],
        "primal": {"status": primal["status"],
                   "z": primal["solucao"]["z"] if primal["solucao"] else None},
        "y": None, "w": None, "precos_sombra": None,
    }

    if r["status"] == "otima":
        y = [Fraction(0)] * len(dual["nomes"])
        for i, s, nome in colunas:
            y[i] += s * frac(r["solucao"]["x"][nome])
        w = frac(r["solucao"]["z"])
        saida["y"] = {nome: formatar(v) for nome, v in zip(dual["nomes"], y)}
        saida["y_decimal"] = {nome: float(v) for nome, v in zip(dual["nomes"], y)}
        saida["w"] = formatar(w)
        saida["w_decimal"] = float(w)
        saida["precos_sombra"] = [
            {"restricao": f"R{i + 1}", "y": formatar(v),
             "interpretacao": (f"cada unidade a mais em b{i + 1} muda o Z ótimo em {formatar(v)}"
                               if v != 0 else f"R{i + 1} não está ativa (folga): preço-sombra zero")}
            for i, v in enumerate(y)]

    # relação primal x dual
    ps, ds = primal["status"], r["status"]
    if ps == "otima" and ds == "otima":
        igual = frac(primal["solucao"]["z"]) == frac(r["solucao"]["z"])
        saida["dualidade_forte"] = igual
        saida["mensagem"] = (f"Dualidade forte: Z* (primal) = W* (dual) = {saida['w']}."
                             if igual else "Atenção: Z* e W* diferentes.")
    elif ps == "ilimitada":
        saida["dualidade_forte"] = None
        saida["mensagem"] = "Primal ilimitado, portanto o dual é inviável."
    elif ps == "inviavel":
        saida["dualidade_forte"] = None
        saida["mensagem"] = ("Primal inviável: o dual é ilimitado ou também inviável "
                             f"(aqui: {'ilimitado' if ds == 'ilimitada' else 'inviável'}).")
    else:
        saida["dualidade_forte"] = None
        saida["mensagem"] = r["mensagem"]
    return saida


if __name__ == "__main__":
    import json
    from simplex import RADIOTERAPICO
    d = resolver_dual(RADIOTERAPICO)
    print(json.dumps({k: d[k] for k in ("modelo_dual", "substituicoes", "y", "w", "mensagem")},
                     indent=2, ensure_ascii=False))
