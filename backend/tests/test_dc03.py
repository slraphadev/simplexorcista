"""Testes das funcionalidades da DC03: dual, soluções múltiplas, arredondamento e opções do B&B."""

import random
import sys
from fractions import Fraction
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import app  # noqa: E402
from branch_bound import ESTRATEGIAS, SELECOES, arredondamento, branch_and_bound, solucao_inteira  # noqa: E402
from dual import resolver_dual  # noqa: E402
from simplex import RADIOTERAPICO, resolver  # noqa: E402

F = Fraction


def _aleatorio(semente, n_max=4, m_max=5):
    rnd = random.Random(semente)
    n, m = rnd.randint(2, n_max), rnd.randint(1, m_max)
    return {
        "objetivo": rnd.choice(["max", "min"]),
        "c": [rnd.randint(-5, 9) for _ in range(n)],
        "A": [[rnd.randint(-3, 8) for _ in range(n)] for _ in range(m)],
        "sinais": [rnd.choice(["<=", "<=", ">=", "="]) for _ in range(m)],
        "b": [rnd.randint(-5, 20) for _ in range(m)],
    }


# ------------------------------------------------------------------ dual
@pytest.mark.parametrize("metodo", ["bigm", "duas_fases"])
def test_dual_radioterapico(metodo):
    d = resolver_dual({**RADIOTERAPICO, "metodo": metodo})
    assert d["modelo_dual"]["objetivo"] == "max"
    assert d["modelo_dual"]["sinal_var"] == ["<=0", "livre", ">=0"]
    assert d["y"] == {"y1": "-1/2", "y2": "11/10", "y3": "0"}
    assert F(d["w"]) == F("21/4")
    assert d["dualidade_forte"] is True


def test_dual_wyndor_precos_sombra():
    m = {"objetivo": "max", "c": [3, 5], "A": [[1, 0], [0, 2], [3, 2]],
         "sinais": ["<=", "<=", "<="], "b": [4, 12, 18]}
    d = resolver_dual(m)
    assert d["y"] == {"y1": "0", "y2": "3/2", "y3": "1"}     # Hillier & Lieberman
    assert d["w"] == "36"


@pytest.mark.parametrize("semente", range(150))
def test_dualidade_em_modelos_aleatorios(semente):
    modelo = _aleatorio(semente)
    p = resolver(modelo)
    d = resolver_dual(modelo)
    if p["status"] == "otima":
        assert d["status"] == "otima"
        assert F(d["w"]) == F(p["solucao"]["z"])
    elif p["status"] == "ilimitada":
        assert d["status"] == "inviavel"
    else:
        assert d["status"] in ("inviavel", "ilimitada")


# ------------------------------------------------------- soluções múltiplas
def test_multipla_aresta():
    m = {"objetivo": "max", "c": [2, 4], "A": [[1, 2], [1, 1]],
         "sinais": ["<=", "<="], "b": [5, 4]}
    r = resolver(m)
    alt = r["alternativas"]
    assert r["multiplas_solucoes"] and alt["confirmada"]
    pontos = {tuple(F(v) for v in vt["x"].values()) for vt in alt["vertices"]}
    assert pontos == {(F(0), F(5, 2)), (F(3), F(1))}
    assert alt["raio"] is None
    assert alt["exemplo"]["x"] == {"x1": "3/2", "x2": "7/4"}
    for vt in alt["vertices"][1:]:
        assert vt["pivo"]["entra"] is not None


def test_multipla_raio():
    # max Z = x1 - x2  s.a.  x1 - x2 <= 1 : ótimo Z = 1 em toda a semirreta (1,0) + t(1,1)
    r = resolver({"objetivo": "max", "c": [1, -1], "A": [[1, -1]], "sinais": ["<="], "b": [1]})
    alt = r["alternativas"]
    assert r["status"] == "otima" and alt["confirmada"]
    assert alt["raio"]["direcao"] == {"x1": "1", "x2": "1"}


def test_unica_sem_alternativas():
    r = resolver(RADIOTERAPICO)
    assert r["multiplas_solucoes"] is False and r["alternativas"] is None


@pytest.mark.parametrize("semente", range(80))
def test_vertices_alternativos_sao_otimos(semente):
    modelo = _aleatorio(semente + 1000)
    r = resolver(modelo)
    if not r["alternativas"]:
        return
    z = F(r["solucao"]["z"])
    for vt in r["alternativas"]["vertices"]:
        x = [F(v) for v in vt["x"].values()]
        assert sum(F(c) * xi for c, xi in zip(modelo["c"], x)) == z
        for linha, s, b in zip(modelo["A"], modelo["sinais"], modelo["b"]):
            v = sum(F(a) * xi for a, xi in zip(linha, x))
            assert (v <= b) if s == "<=" else (v >= b) if s == ">=" else (v == b)


# ------------------------------------------------------------ arredondamento
def test_arredondamento_radioterapico():
    a = arredondamento(RADIOTERAPICO)
    assert a["candidatos"][0]["tipo"] == "mais próximo"
    assert a["candidatos"][0]["x"] == {"x1": "8", "x2": "5"}
    assert a["candidatos"][0]["viavel"] is False
    assert a["melhor"]["x"] == {"x1": "7", "x2": "5"}
    assert a["melhor"]["z"] == "53/10"
    assert len(a["candidatos"]) == 4


def test_arredondamento_ja_inteiro():
    m = {"objetivo": "max", "c": [3, 5], "A": [[1, 0], [0, 2], [3, 2]],
         "sinais": ["<=", "<=", "<="], "b": [4, 12, 18]}
    a = arredondamento(m)
    assert a["melhor"]["x"] == {"x1": "2", "x2": "6"}
    assert "já é inteira" in a["mensagem"]


def test_arredondamento_pode_ser_pior_que_bb():
    m = {"objetivo": "max", "c": [5, 8], "A": [[1, 1], [5, 9]],
         "sinais": ["<=", "<="], "b": [6, 45]}
    s = solucao_inteira(m)
    assert s["solucao"]["z"] == "40"
    assert s["arredondamento"]["melhor"]["z"] == "39"           # (3, 3)
    assert s["comparacao"]["arredondamento_otimo"] is False


# --------------------------------------------------------- opções do B&B
milp = pytest.importorskip("scipy.optimize").milp


def _milp(m):
    import numpy as np
    from scipy.optimize import Bounds, LinearConstraint
    sinal = -1 if m["objetivo"] == "max" else 1
    A = np.array(m["A"], float)
    lo = [bi if s in (">=", "=") else -np.inf for s, bi in zip(m["sinais"], m["b"])]
    hi = [bi if s in ("<=", "=") else np.inf for s, bi in zip(m["sinais"], m["b"])]
    r = milp(sinal * np.array(m["c"], float), constraints=LinearConstraint(A, lo, hi),
             integrality=np.ones(len(m["c"])), bounds=Bounds(0, np.inf))
    return (sinal * r.fun) if r.status == 0 else None


@pytest.mark.parametrize("semente", range(40))
def test_bb_todas_as_opcoes_conferem_com_milp(semente):
    rnd = random.Random(semente)
    n = rnd.randint(2, 3)
    m = rnd.randint(1, 3)
    modelo = {
        "objetivo": rnd.choice(["max", "min"]),
        "c": [rnd.randint(1, 9) for _ in range(n)],
        "A": [[rnd.randint(1, 9) for _ in range(n)] for _ in range(m)] + [[1] * n],
        "sinais": [rnd.choice(["<=", ">="]) for _ in range(m)] + ["<="],
        "b": [rnd.randint(5, 40) for _ in range(m)] + [15],
    }
    esperado = _milp(modelo)
    for est in ESTRATEGIAS:
        for sel in SELECOES:
            r = branch_and_bound(modelo, estrategia=est, selecao=sel)
            if esperado is None:
                assert r["status"] == "inviavel"
            else:
                assert float(F(r["solucao"]["z"])) == pytest.approx(esperado, abs=1e-6), (est, sel)


def test_bb_registra_arvore():
    r = branch_and_bound(RADIOTERAPICO, estrategia="largura")
    raiz = r["nos"][0]
    assert raiz["pai"] is None and raiz["ramo"] is None and raiz["profundidade"] == 0
    assert all(n["ramo"] == n["restricoes"][-1] for n in r["nos"][1:])
    assert sum(1 for n in r["nos"] if n["tipo"] == "otima") == 1


def test_bb_opcao_invalida():
    with pytest.raises(ValueError):
        branch_and_bound(RADIOTERAPICO, estrategia="aleatoria")


# ------------------------------------------------------------------ API
@pytest.fixture
def cliente():
    return app.test_client()


def test_api_dual(cliente):
    r = cliente.post("/api/dual", json=RADIOTERAPICO)
    assert r.status_code == 200 and r.get_json()["w"] == "21/4"


def test_api_inteira_com_opcoes(cliente):
    r = cliente.post("/api/inteira", json={**RADIOTERAPICO,
                                           "opcoes_bb": {"estrategia": "melhor_limite",
                                                         "selecao": "mais_fracionaria"}})
    j = r.get_json()
    assert r.status_code == 200
    assert j["estrategia"] == "melhor_limite" and j["solucao"]["z"] == "53/10"
    assert j["arredondamento"]["melhor"]["z"] == "53/10"


def test_api_erro(cliente):
    r = cliente.post("/api/inteira", json={**RADIOTERAPICO, "opcoes_bb": {"estrategia": "x"}})
    assert r.status_code == 400
