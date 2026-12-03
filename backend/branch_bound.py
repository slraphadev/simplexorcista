"""
SimplexOrcista — solução inteira: Branch & Bound e arredondamento (DC03).

Branch & Bound
  Usa o Simplex tabular de simplex.py em cada subproblema. Cada nó recebe as
  restrições de ramificação acumuladas (x_j <= piso ou x_j >= teto).
  Opções:
    estrategia: 'profundidade' (padrão) | 'largura' | 'melhor_limite'
    selecao:    'primeira' (padrão, primeira variável fracionária)
                | 'mais_fracionaria' (parte fracionária mais próxima de 1/2)
  Um nó só é ramificado se o seu Z puder superar a incumbente.

Arredondamento
  Arredonda a solução da relaxação linear (ao mais próximo e todas as
  combinações piso/teto das variáveis fracionárias), verifica a viabilidade
  de cada candidato e indica o melhor candidato viável.
"""

from __future__ import annotations

import heapq
import itertools
import math
from collections import deque
from fractions import Fraction

from simplex import formatar, frac, resolver, validar_modelo

MAX_NOS = 500
MAX_COMBINACOES_ARRED = 10      # até 2^10 combinações piso/teto
ESTRATEGIAS = ("profundidade", "largura", "melhor_limite")
SELECOES = ("primeira", "mais_fracionaria")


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


def _escolher_variavel(x: list[Fraction], inteiras: list[int], selecao: str) -> int | None:
    fracionarias = [j for j in inteiras if x[j].denominator != 1]
    if not fracionarias:
        return None
    if selecao == "mais_fracionaria":
        return min(fracionarias, key=lambda j: abs((x[j] - math.floor(x[j])) - Fraction(1, 2)))
    return fracionarias[0]


class _Fronteira:
    """Fila de nós abertos conforme a estratégia de busca."""

    def __init__(self, estrategia: str, maximizar: bool) -> None:
        self.estrategia = estrategia
        self.maximizar = maximizar
        self._pilha: list = []
        self._fila: deque = deque()
        self._heap: list = []
        self._cont = 0

    def colocar(self, item: tuple, limite: Fraction | None) -> None:
        if self.estrategia == "profundidade":
            self._pilha.append(item)
        elif self.estrategia == "largura":
            self._fila.append(item)
        else:
            chave = -limite if (self.maximizar and limite is not None) else (limite or 0)
            heapq.heappush(self._heap, (chave, self._cont, item))
            self._cont += 1

    def tirar(self) -> tuple:
        if self.estrategia == "profundidade":
            return self._pilha.pop()
        if self.estrategia == "largura":
            return self._fila.popleft()
        return heapq.heappop(self._heap)[2]

    def __bool__(self) -> bool:
        return bool(self._pilha or self._fila or self._heap)


def branch_and_bound(modelo: dict, inteiras: list[int] | None = None,
                     estrategia: str = "profundidade", selecao: str = "primeira") -> dict:
    """
    Resolve o modelo exigindo valores inteiros nas variáveis de índice em
    `inteiras` (padrão: todas as variáveis de decisão).
    """
    if estrategia not in ESTRATEGIAS:
        raise ValueError(f"estratégia deve ser uma de: {', '.join(ESTRATEGIAS)}")
    if selecao not in SELECOES:
        raise ValueError(f"seleção deve ser uma de: {', '.join(SELECOES)}")
    base = validar_modelo(modelo)
    nomes = base["nomes"]
    n = len(nomes)
    inteiras = list(range(n)) if inteiras is None else inteiras
    maximizar = base["objetivo"] == "max"

    nos: list[dict] = []
    incumbente: dict | None = None
    fronteira = _Fronteira(estrategia, maximizar)
    fronteira.colocar((None, [], 0), None)

    while fronteira:
        if len(nos) >= MAX_NOS:
            raise RuntimeError("limite de nós do Branch & Bound atingido")
        pai, ramos, prof = fronteira.tirar()
        no_id = len(nos)
        r = resolver(_subproblema(base, ramos), alternativas=False)
        restricoes = _descrever(ramos, nomes)
        no = {
            "id": no_id,
            "pai": pai,
            "profundidade": prof,
            "restricoes": restricoes,
            "ramo": restricoes[-1] if restricoes else None,
            "status": r["status"],
            "x": None,
            "z": None,
            "tipo": "",
            "decisao": "",
        }
        nos.append(no)

        if r["status"] == "inviavel":
            no["tipo"], no["decisao"] = "inviavel", "podado (inviável)"
            continue
        if r["status"] == "ilimitada":
            no["tipo"], no["decisao"] = "ilimitado", "relaxação ilimitada"
            continue

        x = [frac(r["solucao"]["x"][nome]) for nome in nomes]
        z = frac(r["solucao"]["z"])
        no["x"] = {nome: formatar(v) for nome, v in zip(nomes, x)}
        no["z"] = formatar(z)
        no["z_decimal"] = float(z)

        if incumbente is not None:
            z_inc = incumbente["_z"]
            if (maximizar and z <= z_inc) or (not maximizar and z >= z_inc):
                no["tipo"], no["decisao"] = "limite", "podado (limite não supera a incumbente)"
                continue

        j = _escolher_variavel(x, inteiras, selecao)
        if j is None:
            no["tipo"], no["decisao"] = "inteira", "solução inteira (nova incumbente)"
            if incumbente is not None:
                nos[incumbente["no"]]["tipo"] = "inteira_superada"
            incumbente = {"no": no_id, "x": no["x"], "z": no["z"], "_z": z}
            continue

        v = x[j]
        piso, teto = math.floor(v), math.ceil(v)
        no["tipo"], no["decisao"] = "ramificado", f"ramificado em {nomes[j]} = {formatar(v)}"
        # na profundidade, empilha '>=' primeiro para explorar antes o ramo '<='
        filhos = [(no_id, ramos + [(j, "<=", piso)], prof + 1),
                  (no_id, ramos + [(j, ">=", teto)], prof + 1)]
        if estrategia == "profundidade":
            filhos.reverse()
        for f in filhos:
            fronteira.colocar(f, z)

    if incumbente is not None:
        incumbente.pop("_z")
        incumbente["z_decimal"] = float(frac(incumbente["z"]))
        incumbente["x_decimal"] = {k: float(frac(v)) for k, v in incumbente["x"].items()}
        nos[incumbente["no"]]["tipo"] = "otima"
    return {
        "status": "otima" if incumbente else "inviavel",
        "solucao": incumbente,
        "nos": nos,
        "n_nos": len(nos),
        "estrategia": estrategia,
        "selecao": selecao,
    }


# --------------------------------------------------------------------------
# Solução inteira por arredondamento
# --------------------------------------------------------------------------
def _verificar(mod: dict, x: list[Fraction]) -> list[str]:
    """Nomes das restrições violadas pelo ponto x (lista vazia = viável)."""
    violadas = []
    for i, (linha, s, b) in enumerate(zip(mod["A"], mod["sinais"], mod["b"])):
        v = sum(a * xi for a, xi in zip(linha, x))
        ok = v <= b if s == "<=" else v >= b if s == ">=" else v == b
        if not ok:
            violadas.append(f"R{i + 1}")
    if any(xi < 0 for xi in x):
        violadas.append("não negatividade")
    return violadas


def arredondamento(modelo: dict, inteiras: list[int] | None = None) -> dict:
    mod = validar_modelo(modelo)
    nomes = mod["nomes"]
    inteiras = list(range(len(nomes))) if inteiras is None else inteiras
    r = resolver(modelo, alternativas=False)
    if r["status"] != "otima":
        return {"status": r["status"], "relaxacao": None, "candidatos": [], "melhor": None,
                "mensagem": "A relaxação linear não tem ótimo: não há o que arredondar."}

    x = [frac(r["solucao"]["x"][k]) for k in nomes]
    maximizar = mod["objetivo"] == "max"
    fracionarias = [j for j in inteiras if x[j].denominator != 1]

    def candidato(pt: list[Fraction], tipo: str) -> dict:
        violadas = _verificar(mod, pt)
        z = sum(c * v for c, v in zip(mod["c"], pt))
        return {"tipo": tipo, "x": {k: formatar(v) for k, v in zip(nomes, pt)},
                "x_decimal": {k: float(v) for k, v in zip(nomes, pt)},
                "z": formatar(z), "z_decimal": float(z), "_z": z,
                "viavel": not violadas, "violadas": violadas}

    # arredondamento ao inteiro mais próximo (0,5 sobe)
    proximo = [Fraction(math.floor(v + Fraction(1, 2))) if j in inteiras else v
               for j, v in enumerate(x)]
    candidatos = [candidato(proximo, "mais próximo")]

    if len(fracionarias) <= MAX_COMBINACOES_ARRED:
        for escolha in itertools.product((0, 1), repeat=len(fracionarias)):
            pt = list(x)
            for j, cima in zip(fracionarias, escolha):
                pt[j] = Fraction(math.ceil(x[j]) if cima else math.floor(x[j]))
            if pt == proximo:
                continue
            rot = ", ".join(f"{nomes[j]}↑" if cima else f"{nomes[j]}↓"
                            for j, cima in zip(fracionarias, escolha))
            candidatos.append(candidato(pt, f"piso/teto ({rot})"))
    else:
        for tipo, fn in (("piso", math.floor), ("teto", math.ceil)):
            pt = [Fraction(fn(v)) if j in inteiras else v for j, v in enumerate(x)]
            candidatos.append(candidato(pt, tipo))

    viaveis = [c for c in candidatos if c["viavel"]]
    melhor = None
    if viaveis:
        melhor = (max if maximizar else min)(viaveis, key=lambda c: c["_z"])
    for c in candidatos:
        c.pop("_z")

    if not fracionarias:
        msg = "A relaxação linear já é inteira: o arredondamento não altera a solução."
    elif melhor is None:
        msg = "Nenhum arredondamento é viável: é preciso o Branch & Bound."
    elif candidatos[0]["viavel"]:
        msg = "O arredondamento ao mais próximo é viável."
    else:
        msg = ("O arredondamento ao mais próximo viola " + ", ".join(candidatos[0]["violadas"]) +
               "; o melhor arredondamento viável foi escolhido entre as combinações piso/teto.")
    return {
        "status": "otima" if melhor else "inviavel",
        "relaxacao": {"x": r["solucao"]["x"], "x_decimal": r["solucao"]["x_decimal"],
                      "z": r["solucao"]["z"], "z_decimal": r["solucao"]["z_decimal"]},
        "candidatos": candidatos,
        "melhor": melhor,
        "mensagem": msg,
    }


def solucao_inteira(modelo: dict) -> dict:
    """B&B + arredondamento + comparação com a relaxação linear (usado pela API)."""
    op = modelo.get("opcoes_bb") or {}
    bb = branch_and_bound(modelo, estrategia=op.get("estrategia", "profundidade"),
                          selecao=op.get("selecao", "primeira"))
    arr = arredondamento(modelo)
    saida = {**bb, "arredondamento": arr}
    if bb["solucao"] and arr["melhor"]:
        za, zb = frac(arr["melhor"]["z"]), frac(bb["solucao"]["z"])
        saida["comparacao"] = {
            "diferenca": formatar(abs(za - zb)),
            "arredondamento_otimo": za == zb,
            "texto": ("O arredondamento coincidiu com o ótimo inteiro do Branch & Bound."
                      if za == zb else
                      f"O arredondamento fica {formatar(abs(za - zb))} pior que o ótimo inteiro "
                      "do Branch & Bound."),
        }
    else:
        saida["comparacao"] = None
    return saida


if __name__ == "__main__":
    import json
    from simplex import RADIOTERAPICO
    s = solucao_inteira(RADIOTERAPICO)
    print(json.dumps({"bb": s["solucao"], "arr": s["arredondamento"]["melhor"],
                      "msg": s["arredondamento"]["mensagem"], "cmp": s["comparacao"]},
                     indent=2, ensure_ascii=False))
