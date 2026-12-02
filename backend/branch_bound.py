"""
SimplexOrcista — Branch & Bound (versão inicial, Data de Controle 02).

Usa o Simplex tabular de simplex.py para resolver cada subproblema. Cada nó
recebe as restrições de ramificação acumuladas (x_j <= piso ou x_j >= teto).
Busca em profundidade; o nó só é ramificado se puder superar a incumbente.

Pendências para a DC03: escolha de variável configurável, busca em largura
como opção, solução por arredondamento e a árvore desenhada na interface.
"""

from __future__ import annotations

import math
from fractions import Fraction

from simplex import formatar, frac, resolver, validar_modelo

MAX_NOS = 500


def _subproblema(base: dict, ramos: list[tuple[int, str, int]]) -> dict:
    n = len(base["c"])
    A = [list(l) for l in base["A"]]
    sinais = list(base["sinais"])
    b = list(base["b"])
    for j, sinal, valor in ramos:
        linha = [Fraction(0)] * n
        linha[j] = Fraction(1)
        A.append(linha)
        sinais.append(sinal)
        b.append(Fraction(valor))
    return {**base, "A": A, "sinais": sinais, "b": b}


def _descrever(ramos: list[tuple[int, str, int]], nomes: list[str]) -> list[str]:
    return [f"{nomes[j]} {s} {v}" for j, s, v in ramos]


def branch_and_bound(modelo: dict, inteiras: list[int] | None = None) -> dict:
    """
    Resolve o modelo exigindo valores inteiros nas variáveis de índice em
    `inteiras` (padrão: todas as variáveis de decisão).
    """
    base = validar_modelo(modelo)
    nomes = base["nomes"]
    n = len(nomes)
    inteiras = list(range(n)) if inteiras is None else inteiras
    maximizar = base["objetivo"] == "max"

    nos: list[dict] = []
    incumbente: dict | None = None
    pilha: list[tuple[int | None, list[tuple[int, str, int]]]] = [(None, [])]

    while pilha:
        if len(nos) >= MAX_NOS:
            raise RuntimeError("limite de nós do Branch & Bound atingido")
        pai, ramos = pilha.pop()
        no_id = len(nos)
        r = resolver(_subproblema(base, ramos))
        no = {
            "id": no_id,
            "pai": pai,
            "restricoes": _descrever(ramos, nomes),
            "status": r["status"],
            "x": None,
            "z": None,
            "decisao": "",
        }
        nos.append(no)

        if r["status"] == "inviavel":
            no["decisao"] = "podado (inviável)"
            continue
        if r["status"] == "ilimitada":
            no["decisao"] = "relaxação ilimitada"
            continue

        x = [frac(r["solucao"]["x"][nome]) for nome in nomes]
        z = frac(r["solucao"]["z"])
        no["x"] = {nome: formatar(v) for nome, v in zip(nomes, x)}
        no["z"] = formatar(z)

        if incumbente is not None:
            z_inc = incumbente["_z"]
            if (maximizar and z <= z_inc) or (not maximizar and z >= z_inc):
                no["decisao"] = "podado (limite não supera a incumbente)"
                continue

        fracionaria = next((j for j in inteiras if x[j].denominator != 1), None)
        if fracionaria is None:
            no["decisao"] = "solução inteira (nova incumbente)"
            incumbente = {"no": no_id, "x": no["x"], "z": no["z"], "_z": z}
            continue

        v = x[fracionaria]
        piso, teto = math.floor(v), math.ceil(v)
        no["decisao"] = f"ramificado em {nomes[fracionaria]} = {formatar(v)}"
        # empilha o ramo '>=' primeiro para explorar antes o ramo '<='
        pilha.append((no_id, ramos + [(fracionaria, ">=", teto)]))
        pilha.append((no_id, ramos + [(fracionaria, "<=", piso)]))

    if incumbente is not None:
        incumbente.pop("_z")
    return {
        "status": "otima" if incumbente else "inviavel",
        "solucao": incumbente,
        "nos": nos,
        "n_nos": len(nos),
    }


if __name__ == "__main__":
    import json
    exemplo = {"objetivo": "max", "c": [5, 8], "A": [[1, 1], [5, 9]],
               "sinais": ["<=", "<="], "b": [6, 45]}
    print(json.dumps(branch_and_bound(exemplo), indent=2, ensure_ascii=False))
