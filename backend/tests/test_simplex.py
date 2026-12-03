import random
import sys
from fractions import Fraction
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from branch_bound import branch_and_bound  # noqa: E402
from simplex import RADIOTERAPICO, resolver  # noqa: E402

METODOS = ["bigm", "duas_fases"]


def F(s):
    return Fraction(s)


@pytest.mark.parametrize("metodo", METODOS)
def test_radioterapico(metodo):
    r = resolver({**RADIOTERAPICO, "metodo": metodo})
    assert r["status"] == "otima"
    assert F(r["solucao"]["x"]["x1"]) == F("15/2")
    assert F(r["solucao"]["x"]["x2"]) == F("9/2")
    assert F(r["solucao"]["z"]) == F("21/4")


def test_radioterapico_registra_iteracoes():
    r = resolver(RADIOTERAPICO)
    its = r["iteracoes"]
    assert its[0]["base"] == ["s1", "a2", "a3"]
    assert its[0]["entra"] == "x1" and its[0]["sai"] == "s1"
    assert its[-1]["entra"] is None          # última tabela é a ótima
    assert r["n_iteracoes"] == 3


def test_wyndor_max_so_menor_igual():
    m = {"objetivo": "max", "c": [3, 5], "A": [[1, 0], [0, 2], [3, 2]],
         "sinais": ["<=", "<=", "<="], "b": [4, 12, 18]}
    r = resolver(m)
    assert r["status"] == "otima"
    assert r["solucao"]["x"] == {"x1": "2", "x2": "6"}
    assert r["solucao"]["z"] == "36"
    assert r["iteracoes"][0]["fase"] == "Simplex"


@pytest.mark.parametrize("metodo", METODOS)
def test_minimizacao_com_maior_igual(metodo):
    m = {"objetivo": "min", "c": [2, 3], "A": [[1, 1], [1, 2]],
         "sinais": [">=", ">="], "b": [4, 6], "metodo": metodo}
    r = resolver(m)
    assert r["status"] == "otima"
    assert r["solucao"]["z"] == "10"            # x = (2, 2)


@pytest.mark.parametrize("metodo", METODOS)
def test_ilimitado(metodo):
    m = {"objetivo": "max", "c": [1, 1], "A": [[1, -1]], "sinais": ["<="], "b": [2],
         "metodo": metodo}
    assert resolver(m)["status"] == "ilimitada"


@pytest.mark.parametrize("metodo", METODOS)
def test_inviavel(metodo):
    m = {"objetivo": "max", "c": [1, 1], "A": [[1, 1], [1, 1]],
         "sinais": ["<=", ">="], "b": [2, 5], "metodo": metodo}
    assert resolver(m)["status"] == "inviavel"


def test_lado_direito_negativo_e_normalizado():
    # -x1 - x2 <= -4  equivale a  x1 + x2 >= 4
    m = {"objetivo": "min", "c": [1, 2], "A": [[-1, -1]], "sinais": ["<="], "b": [-4]}
    r = resolver(m)
    assert r["status"] == "otima" and r["solucao"]["z"] == "4"


def test_deteccao_solucao_multipla():
    # Z é paralela à restrição 3x1 + 2x2 <= 18
    m = {"objetivo": "max", "c": [3, 2], "A": [[1, 0], [0, 2], [3, 2]],
         "sinais": ["<=", "<=", "<="], "b": [4, 12, 18]}
    r = resolver(m)
    assert r["status"] == "otima" and r["solucao"]["z"] == "18"
    assert r["multiplas_solucoes"] is True


def test_restricao_redundante_duas_fases():
    m = {"objetivo": "max", "c": [1, 1], "A": [[1, 1], [2, 2], [1, 0]],
         "sinais": ["=", "=", "<="], "b": [4, 8, 3], "metodo": "duas_fases"}
    r = resolver(m)
    assert r["status"] == "otima" and r["solucao"]["z"] == "4"


@pytest.mark.parametrize("entrada", [
    {"objetivo": "max", "c": [], "A": [[1]], "sinais": ["<="], "b": [1]},
    {"objetivo": "max", "c": [1, 2], "A": [[1]], "sinais": ["<="], "b": [1]},
    {"objetivo": "max", "c": [1], "A": [[1]], "sinais": ["<>"], "b": [1]},
    {"objetivo": "xyz", "c": [1], "A": [[1]], "sinais": ["<="], "b": [1]},
    {"objetivo": "max", "c": ["abc"], "A": [[1]], "sinais": ["<="], "b": [1]},
])
def test_validacao(entrada):
    with pytest.raises(ValueError):
        resolver(entrada)


# ------------------------------------------------------------ Branch & Bound
def test_branch_and_bound_classico():
    m = {"objetivo": "max", "c": [5, 8], "A": [[1, 1], [5, 9]],
         "sinais": ["<=", "<="], "b": [6, 45]}
    r = branch_and_bound(m)
    assert r["status"] == "otima"
    assert r["solucao"]["z"] == "40"
    assert r["solucao"]["x"] == {"x1": "0", "x2": "5"}
    assert r["nos"][0]["z"] == "165/4"          # relaxação linear = 41,25


def test_branch_and_bound_radioterapico():
    r = branch_and_bound(RADIOTERAPICO)
    # pontos inteiros viáveis: x1 + x2 = 12, 0.3x1 + 0.1x2 <= 2.7, 0.6x1 + 0.4x2 >= 6
    assert r["status"] == "otima"
    assert r["solucao"]["x"] == {"x1": "7", "x2": "5"}
    assert F(r["solucao"]["z"]) == F("53/10")


# ----------------------------------------- conferência com o SciPy (aleatória)
scipy_opt = pytest.importorskip("scipy.optimize")


def _scipy(m):
    import numpy as np
    sinal = -1 if m["objetivo"] == "max" else 1
    c = sinal * np.array(m["c"], float)
    A_ub, b_ub, A_eq, b_eq = [], [], [], []
    for linha, s, bi in zip(m["A"], m["sinais"], m["b"]):
        if s == "<=":
            A_ub.append(linha); b_ub.append(bi)
        elif s == ">=":
            A_ub.append([-v for v in linha]); b_ub.append(-bi)
        else:
            A_eq.append(linha); b_eq.append(bi)
    r = scipy_opt.linprog(c, A_ub=A_ub or None, b_ub=b_ub or None,
                          A_eq=A_eq or None, b_eq=b_eq or None, method="highs")
    status = {0: "otima", 2: "inviavel", 3: "ilimitada"}[r.status]
    return status, (sinal * r.fun if status == "otima" else None)


@pytest.mark.parametrize("semente", range(150))
def test_compara_com_scipy(semente):
    rnd = random.Random(semente)
    n, m = rnd.randint(2, 4), rnd.randint(1, 5)
    modelo = {
        "objetivo": rnd.choice(["max", "min"]),
        "c": [rnd.randint(-5, 9) for _ in range(n)],
        "A": [[rnd.randint(-3, 8) for _ in range(n)] for _ in range(m)],
        "sinais": [rnd.choice(["<=", "<=", ">=", "="]) for _ in range(m)],
        "b": [rnd.randint(-5, 20) for _ in range(m)],
    }
    esperado, z_esp = _scipy(modelo)
    for metodo in METODOS:
        r = resolver({**modelo, "metodo": metodo})
        assert r["status"] == esperado, (metodo, modelo)
        if esperado == "otima":
            assert float(F(r["solucao"]["z"])) == pytest.approx(z_esp, abs=1e-6)
