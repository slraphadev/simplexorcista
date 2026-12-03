"""
Confere o ótimo inteiro do método gráfico (frontend/js/geometria.js, função
Geometria.inteiros) com o scipy.optimize.milp em 300 modelos aleatórios de 2 variáveis.
Precisa do Node.js:  python -m pytest frontend/tests
"""

import json
import random
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest
from scipy.optimize import Bounds, LinearConstraint, milp

GEOMETRIA = Path(__file__).resolve().parent.parent / "js" / "geometria.js"
pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="Node.js não instalado")

SCRIPT = """
global.paraNumero = Number;
const G = require(process.argv[1]);
const ms = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(ms.map((m) => {
  const r = G.analisar(m);
  if (r.status !== "otima") return r.status;
  const i = G.inteiros(r);
  return i && i.pontos.length ? i.zOtimo : null;
})));
"""


def _modelos():
    out = []
    for s in range(300):
        r = random.Random(s)
        m = r.randint(1, 4)
        out.append({
            "objetivo": r.choice(["max", "min"]),
            "c": [r.randint(-5, 9), r.randint(-5, 9)],
            "A": [[r.randint(-3, 8), r.randint(-3, 8)] for _ in range(m)] + [[1, 1]],
            "sinais": [r.choice(["<=", "<=", ">=", "="]) for _ in range(m)] + ["<="],
            "b": [r.randint(0, 25) for _ in range(m)] + [r.randint(3, 20)],
        })
    return out


def _milp(m):
    sg = -1 if m["objetivo"] == "max" else 1
    lo = [b if s in (">=", "=") else -np.inf for s, b in zip(m["sinais"], m["b"])]
    hi = [b if s in ("<=", "=") else np.inf for s, b in zip(m["sinais"], m["b"])]
    r = milp(sg * np.array(m["c"], float), integrality=np.ones(2), bounds=Bounds(0, np.inf),
             constraints=LinearConstraint(np.array(m["A"], float), lo, hi))
    return sg * r.fun if r.status == 0 else None


def test_otimo_inteiro_grafico_confere_com_milp():
    modelos = _modelos()
    saida = subprocess.run(["node", "-e", SCRIPT, str(GEOMETRIA)], input=json.dumps(modelos),
                           capture_output=True, text=True, check=True).stdout
    for m, z in zip(modelos, json.loads(saida)):
        esperado = _milp(m)
        if z == "inviavel" or z is None:
            assert esperado is None, m
        else:
            assert esperado is not None and z == pytest.approx(esperado, abs=1e-6), m
