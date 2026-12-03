"""
SimplexOrcista — núcleo do algoritmo Simplex na forma tabular.

Resolve problemas de Programação Linear com:
  * maximização ou minimização;
  * restrições do tipo <=, = e >=;
  * tratamento das restrições >= e = por Big M ou por Duas Fases.

Todas as contas são feitas com frações exatas (fractions.Fraction), de modo
que as tabelas exibidas na interface não sofrem com erros de arredondamento.
Cada iteração é registrada (tabela, variável que entra, variável que sai,
teste da razão mínima e elemento pivô) para ser mostrada passo a passo.

Convenção da linha Z (igual à do TORA / Hillier):
    Z - c1 x1 - c2 x2 - ... = 0
  * maximização: entra a variável com o coeficiente MAIS NEGATIVO na linha Z;
  * minimização: entra a variável com o coeficiente MAIS POSITIVO na linha Z.
O lado direito da linha Z é sempre o valor atual de Z.
"""

from __future__ import annotations

import copy
from fractions import Fraction
from typing import Any

MAX_ITERACOES = 200
MAX_ALTERNATIVAS = 8      # vértices ótimos alternativos a enumerar (solução múltipla)


# --------------------------------------------------------------------------
# Valor do tipo  a*M + b  (usado no método do Big M)
# --------------------------------------------------------------------------
class ValorM:
    """Número da forma m*M + c, com M "muito grande" (Big M simbólico)."""

    __slots__ = ("m", "c")

    def __init__(self, m: Any = 0, c: Any = 0) -> None:
        self.m = Fraction(m)
        self.c = Fraction(c)

    # aritmética necessária para as operações de linha
    def __add__(self, o: "ValorM") -> "ValorM":
        return ValorM(self.m + o.m, self.c + o.c)

    def __sub__(self, o: "ValorM") -> "ValorM":
        return ValorM(self.m - o.m, self.c - o.c)

    def __neg__(self) -> "ValorM":
        return ValorM(-self.m, -self.c)

    def escalar(self, k: Fraction) -> "ValorM":
        return ValorM(self.m * k, self.c * k)

    # comparação lexicográfica: primeiro o coeficiente de M, depois a constante
    def _chave(self) -> tuple[Fraction, Fraction]:
        return (self.m, self.c)

    def __lt__(self, o: "ValorM") -> bool:
        return self._chave() < o._chave()

    def __gt__(self, o: "ValorM") -> bool:
        return self._chave() > o._chave()

    def __eq__(self, o: object) -> bool:
        return isinstance(o, ValorM) and self._chave() == o._chave()

    def __hash__(self) -> int:
        return hash(self._chave())

    def sinal(self) -> int:
        if self.m != 0:
            return 1 if self.m > 0 else -1
        if self.c != 0:
            return 1 if self.c > 0 else -1
        return 0

    def __str__(self) -> str:
        return formatar_m(self.m, self.c)

    __repr__ = __str__


ZERO_M = ValorM(0, 0)


def frac(v: Any) -> Fraction:
    """Converte int, float, str ('3/4', '0.3') ou Fraction em Fraction exata."""
    if isinstance(v, Fraction):
        return v
    if isinstance(v, bool):
        raise ValueError("valor booleano não é um número válido")
    if isinstance(v, int):
        return Fraction(v)
    if isinstance(v, float):
        # via str: 0.1 vira 1/10 (e não a fração binária 3602879701896397/36028797018963968)
        return Fraction(str(v))
    if isinstance(v, str):
        s = v.strip().replace(",", ".")
        if not s:
            raise ValueError("campo numérico vazio")
        try:
            return Fraction(s)
        except (ValueError, ZeroDivisionError):
            raise ValueError(f"'{v}' não é um número válido") from None
    raise ValueError(f"valor numérico inválido: {v!r}")


def formatar(f: Fraction) -> str:
    return str(f.numerator) if f.denominator == 1 else f"{f.numerator}/{f.denominator}"


def formatar_m(m: Fraction, c: Fraction) -> str:
    if m == 0:
        return formatar(c)
    if m == 1:
        tm = "M"
    elif m == -1:
        tm = "-M"
    else:
        tm = f"{formatar(m)}M"
    if c == 0:
        return tm
    sinal = "+" if c > 0 else "-"
    return f"{tm} {sinal} {formatar(abs(c))}"


# --------------------------------------------------------------------------
# Validação e preparo do modelo
# --------------------------------------------------------------------------
def validar_modelo(modelo: dict) -> dict:
    """Valida o JSON recebido e devolve o modelo normalizado (com Fractions)."""
    obj = str(modelo.get("objetivo", "max")).lower()
    if obj not in ("max", "min"):
        raise ValueError("objetivo deve ser 'max' ou 'min'")

    metodo = str(modelo.get("metodo", "duas_fases")).lower()
    if metodo not in ("bigm", "duas_fases"):
        raise ValueError("método deve ser 'bigm' ou 'duas_fases'")

    c = modelo.get("c")
    A = modelo.get("A")
    b = modelo.get("b")
    sinais = modelo.get("sinais")
    if not isinstance(c, list) or not c:
        raise ValueError("informe os coeficientes da função objetivo")
    if not isinstance(A, list) or not A:
        raise ValueError("informe ao menos uma restrição")
    n, m = len(c), len(A)
    if not isinstance(b, list) or len(b) != m:
        raise ValueError("o vetor b deve ter um valor por restrição")
    if not isinstance(sinais, list) or len(sinais) != m:
        raise ValueError("informe o sinal de cada restrição")

    try:
        c_f = [frac(v) for v in c]
        A_f = []
        for i, linha in enumerate(A, 1):
            if not isinstance(linha, list) or len(linha) != n:
                raise ValueError(f"a restrição {i} deve ter {n} coeficientes")
            A_f.append([frac(v) for v in linha])
        b_f = [frac(v) for v in b]
    except (ZeroDivisionError, TypeError) as e:  # p.ex. '1/0'
        raise ValueError(f"valor numérico inválido: {e}") from e

    sinais_n = []
    for i, s in enumerate(sinais, 1):
        s = str(s).strip().replace("≤", "<=").replace("≥", ">=")
        if s == "==":
            s = "="
        if s not in ("<=", "=", ">="):
            raise ValueError(f"sinal inválido na restrição {i}: {s!r}")
        sinais_n.append(s)

    nomes = modelo.get("nomes") or [f"x{j + 1}" for j in range(n)]
    if len(nomes) != n:
        raise ValueError("a lista de nomes deve ter um nome por variável")

    return {
        "objetivo": obj,
        "metodo": metodo,
        "c": c_f,
        "A": A_f,
        "b": b_f,
        "sinais": sinais_n,
        "nomes": [str(x) for x in nomes],
    }


# --------------------------------------------------------------------------
# Tabela Simplex
# --------------------------------------------------------------------------
class Tabela:
    def __init__(self, colunas: list[str], tipos: list[str], linhas: list[list[Fraction]],
                 base: list[int]) -> None:
        self.colunas = colunas          # nomes das variáveis (sem o RHS)
        self.tipos = tipos              # 'dec' | 'folga' | 'excesso' | 'artificial'
        self.linhas = linhas            # m linhas, cada uma com n_colunas + 1 (RHS)
        self.base = base                # índice da coluna básica de cada linha
        self.z: list[ValorM] = [ZERO_M] * (len(colunas) + 1)

    @property
    def ncol(self) -> int:
        return len(self.colunas)

    def pivotear(self, li: int, cj: int) -> None:
        piv = self.linhas[li][cj]
        self.linhas[li] = [v / piv for v in self.linhas[li]]
        lp = self.linhas[li]
        for i, linha in enumerate(self.linhas):
            if i != li and linha[cj] != 0:
                k = linha[cj]
                self.linhas[i] = [a - k * p for a, p in zip(linha, lp)]
        k = self.z[cj]
        if k.sinal() != 0:
            self.z = [zv - ValorM(k.m * p, k.c * p) for zv, p in zip(self.z, lp)]
        self.base[li] = cj

    def zerar_basicas_na_linha_z(self) -> None:
        """Torna nulos os coeficientes das variáveis básicas na linha Z."""
        for li, cj in enumerate(self.base):
            k = self.z[cj]
            if k.sinal() != 0:
                lp = self.linhas[li]
                self.z = [zv - ValorM(k.m * p, k.c * p) for zv, p in zip(self.z, lp)]

    def remover_colunas(self, idxs: set[int]) -> None:
        manter = [j for j in range(self.ncol) if j not in idxs]
        novo_indice = {j: k for k, j in enumerate(manter)}
        self.colunas = [self.colunas[j] for j in manter]
        self.tipos = [self.tipos[j] for j in manter]
        self.linhas = [[l[j] for j in manter] + [l[-1]] for l in self.linhas]
        self.z = [self.z[j] for j in manter] + [self.z[-1]]
        self.base = [novo_indice[j] for j in self.base]

    def remover_linha(self, li: int) -> None:
        del self.linhas[li]
        del self.base[li]

    def retrato(self) -> dict:
        """Representação serializável (JSON) da tabela atual."""
        return {
            "colunas": list(self.colunas) + ["LD"],
            "tipos": list(self.tipos),
            "base": [self.colunas[j] for j in self.base],
            "linhas": [[formatar(v) for v in l] for l in self.linhas],
            "linhas_decimal": [[float(v) for v in l] for l in self.linhas],
            "linha_z": [str(v) for v in self.z],
        }


# --------------------------------------------------------------------------
# Montagem da tabela inicial
# --------------------------------------------------------------------------
def montar_tabela(mod: dict) -> tuple[Tabela, list[int]]:
    n = len(mod["c"])
    m = len(mod["A"])
    A = [list(l) for l in mod["A"]]
    b = list(mod["b"])
    sinais = list(mod["sinais"])

    # lado direito não negativo: multiplica a linha por -1 e inverte o sinal
    for i in range(m):
        if b[i] < 0:
            A[i] = [-v for v in A[i]]
            b[i] = -b[i]
            sinais[i] = {"<=": ">=", ">=": "<=", "=": "="}[sinais[i]]

    colunas = list(mod["nomes"])
    tipos = ["dec"] * n
    extras: list[tuple[int, Fraction]] = []      # (linha, coeficiente) de folga/excesso
    artificiais_linha: list[int] = []
    base = [-1] * m

    for i, s in enumerate(sinais):
        if s == "<=":
            colunas.append(f"s{i + 1}")
            tipos.append("folga")
            extras.append((i, Fraction(1)))
            base[i] = len(colunas) - 1
        elif s == ">=":
            colunas.append(f"e{i + 1}")
            tipos.append("excesso")
            extras.append((i, Fraction(-1)))
    for i, s in enumerate(sinais):
        if s in (">=", "="):
            colunas.append(f"a{i + 1}")
            tipos.append("artificial")
            artificiais_linha.append(i)
            base[i] = len(colunas) - 1

    ncol = len(colunas)
    linhas = []
    for i in range(m):
        linha = A[i] + [Fraction(0)] * (ncol - n) + [b[i]]
        linhas.append(linha)
    for k, (i, coef) in enumerate(extras):
        linhas[i][n + k] = coef
    n_extras = len(extras)
    for k, i in enumerate(artificiais_linha):
        linhas[i][n + n_extras + k] = Fraction(1)

    artificiais = [j for j, t in enumerate(tipos) if t == "artificial"]
    return Tabela(colunas, tipos, linhas, base), artificiais


# --------------------------------------------------------------------------
# Laço principal do Simplex
# --------------------------------------------------------------------------
def _escolher_entrada(tab: Tabela, sentido: str, bland: bool,
                      proibidas: set[int]) -> int | None:
    melhor = None
    for j in range(tab.ncol):
        if j in proibidas or j in tab.base:
            continue
        v = tab.z[j]
        melhora = v.sinal() < 0 if sentido == "max" else v.sinal() > 0
        if not melhora:
            continue
        if bland:
            return j
        if melhor is None or (v < tab.z[melhor] if sentido == "max" else v > tab.z[melhor]):
            melhor = j
    return melhor


def _teste_razao(tab: Tabela, cj: int, bland: bool) -> tuple[int | None, list[str | None]]:
    razoes: list[str | None] = []
    melhor, melhor_r = None, None
    for i, linha in enumerate(tab.linhas):
        a = linha[cj]
        if a > 0:
            r = linha[-1] / a
            razoes.append(formatar(r))
            if (melhor_r is None or r < melhor_r or
                    (r == melhor_r and bland and tab.base[i] < tab.base[melhor])):
                melhor, melhor_r = i, r
        else:
            razoes.append(None)
    return melhor, razoes


def _executar(tab: Tabela, sentido: str, fase: str, iteracoes: list[dict],
              proibidas: set[int] | None = None) -> str:
    """Itera até a otimalidade. Retorna 'otima' ou 'ilimitada'."""
    proibidas = proibidas or set()
    bases_vistas: set[tuple[int, ...]] = set()
    bland = False
    for _ in range(MAX_ITERACOES):
        chave = tuple(tab.base)
        if chave in bases_vistas:
            bland = True        # possível ciclagem: passa a usar a regra de Bland
        bases_vistas.add(chave)

        reg = tab.retrato()
        reg["fase"] = fase
        reg["numero"] = len(iteracoes)
        cj = _escolher_entrada(tab, sentido, bland, proibidas)
        if cj is None:
            reg.update(entra=None, sai=None, pivo=None, razoes=None,
                       mensagem="Nenhum coeficiente da linha Z melhora a função objetivo: "
                                "tabela ótima.")
            iteracoes.append(reg)
            return "otima"
        li, razoes = _teste_razao(tab, cj, bland)
        if li is None:
            reg.update(entra=tab.colunas[cj], sai=None, pivo=None, razoes=razoes,
                       mensagem=f"{tab.colunas[cj]} deveria entrar na base, mas nenhum "
                                "elemento da coluna é positivo: problema ilimitado.")
            iteracoes.append(reg)
            return "ilimitada"
        sai = tab.colunas[tab.base[li]]
        reg.update(
            entra=tab.colunas[cj], sai=sai, razoes=razoes,
            pivo={"linha": li, "coluna": cj, "valor": formatar(tab.linhas[li][cj])},
            mensagem=(f"Entra {tab.colunas[cj]} (coeficiente {tab.z[cj]} na linha Z). "
                      f"Sai {sai} (menor razão = {razoes[li]}). "
                      f"Pivô = {formatar(tab.linhas[li][cj])}."),
        )
        iteracoes.append(reg)
        tab.pivotear(li, cj)
    raise RuntimeError("limite de iterações atingido")


# --------------------------------------------------------------------------
# Métodos Big M e Duas Fases
# --------------------------------------------------------------------------
def _linha_z_original(tab: Tabela, mod: dict, sentido: str, com_m: bool) -> None:
    n = len(mod["c"])
    z = [ZERO_M] * (tab.ncol + 1)
    for j in range(n):
        z[j] = ValorM(0, -mod["c"][j])
    if com_m:
        # custo da artificial: -M (max) ou +M (min); na linha Z entra com sinal trocado
        for j, t in enumerate(tab.tipos):
            if t == "artificial":
                z[j] = ValorM(1 if sentido == "max" else -1, 0)
    tab.z = z
    tab.zerar_basicas_na_linha_z()


def _resolver_bigm(tab: Tabela, mod: dict, iteracoes: list[dict]) -> str:
    sentido = mod["objetivo"]
    _linha_z_original(tab, mod, sentido, com_m=True)
    status = _executar(tab, sentido, "Big M", iteracoes)
    if status == "otima":
        for li, cj in enumerate(tab.base):
            if tab.tipos[cj] == "artificial" and tab.linhas[li][-1] > 0:
                return "inviavel"
    elif status == "ilimitada":
        # se ainda há artificial positiva, a ilimitação é do problema com M, não do original
        for li, cj in enumerate(tab.base):
            if tab.tipos[cj] == "artificial" and tab.linhas[li][-1] > 0:
                return "inviavel"
    return status


def _resolver_duas_fases(tab: Tabela, mod: dict, artificiais: list[int],
                         iteracoes: list[dict]) -> str:
    if artificiais:
        # Fase 1: minimizar W = soma das artificiais
        z = [ZERO_M] * (tab.ncol + 1)
        for j in artificiais:
            z[j] = ValorM(0, -1)
        tab.z = z
        tab.zerar_basicas_na_linha_z()
        _executar(tab, "min", "Fase 1", iteracoes)
        if tab.z[-1].c > 0:
            return "inviavel"

        # tira da base artificiais que ficaram com valor zero
        li = 0
        while li < len(tab.linhas):
            cj = tab.base[li]
            if tab.tipos[cj] == "artificial":
                alvo = next((j for j in range(tab.ncol)
                             if tab.tipos[j] != "artificial" and tab.linhas[li][j] != 0), None)
                if alvo is None:
                    tab.remover_linha(li)     # restrição redundante
                    continue
                tab.pivotear(li, alvo)
            li += 1
        tab.remover_colunas(set(j for j, t in enumerate(tab.tipos) if t == "artificial"))

    # Fase 2 (ou Simplex direto, quando não há artificiais)
    sentido = mod["objetivo"]
    _linha_z_original(tab, mod, sentido, com_m=False)
    fase = "Fase 2" if artificiais else "Simplex"
    return _executar(tab, sentido, fase, iteracoes)


# --------------------------------------------------------------------------
# Soluções ótimas múltiplas (DC03)
# --------------------------------------------------------------------------
def _valores_decisao(tab: Tabela, nomes: list[str]) -> dict[str, Fraction]:
    valores = {nome: Fraction(0) for nome in nomes}
    for li, cj in enumerate(tab.base):
        if tab.colunas[cj] in valores:
            valores[tab.colunas[cj]] = tab.linhas[li][-1]
    return valores


def _candidatas_multipla(tab: Tabela) -> list[int]:
    """Não básicas (não artificiais) com coeficiente zero na linha Z ótima."""
    return [j for j in range(tab.ncol)
            if j not in tab.base and tab.tipos[j] != "artificial" and tab.z[j].sinal() == 0]


def _ponto(valores: dict[str, Fraction]) -> dict:
    return {
        "x": {k: formatar(v) for k, v in valores.items()},
        "x_decimal": {k: float(v) for k, v in valores.items()},
    }


def solucoes_alternativas(tab: Tabela, nomes: list[str]) -> dict:
    """
    A partir da tabela ótima, pivoteia nas não básicas de custo reduzido zero
    para encontrar os outros vértices ótimos (busca em largura nas bases ótimas).
    Se uma dessas colunas não tem elemento positivo, o conjunto ótimo é
    ilimitado: registra o raio  x = ponto + t * direção, t >= 0.

    Toda solução ótima é combinação convexa dos vértices encontrados
    (mais t * direção, se houver raio).
    """
    x0 = _valores_decisao(tab, nomes)
    vertices = [{**_ponto(x0), "base": [tab.colunas[j] for j in tab.base],
                 "pivo": None, "tabela": tab.retrato()}]
    vistos_x = [x0]
    bases_vistas = {tuple(sorted(tab.base))}
    raio = None
    fila = [tab]

    while fila and len(vertices) < MAX_ALTERNATIVAS:
        t = fila.pop(0)
        for cj in _candidatas_multipla(t):
            li, razoes = _teste_razao(t, cj, bland=False)
            if li is None:
                if raio is None:
                    direcao = {nome: Fraction(0) for nome in nomes}
                    if t.colunas[cj] in direcao:
                        direcao[t.colunas[cj]] = Fraction(1)
                    for i, bj in enumerate(t.base):
                        if t.colunas[bj] in direcao:
                            direcao[t.colunas[bj]] = -t.linhas[i][cj]
                    if any(v != 0 for v in direcao.values()):
                        raio = {"ponto": _ponto(_valores_decisao(t, nomes))["x"],
                                "direcao": {k: formatar(v) for k, v in direcao.items()},
                                "entra": t.colunas[cj]}
                continue
            antes = t.retrato()
            antes.update(entra=t.colunas[cj], sai=t.colunas[t.base[li]], razoes=razoes,
                         pivo={"linha": li, "coluna": cj, "valor": formatar(t.linhas[li][cj])})
            t2 = copy.deepcopy(t)
            t2.pivotear(li, cj)
            chave = tuple(sorted(t2.base))
            if chave in bases_vistas:
                continue
            bases_vistas.add(chave)
            fila.append(t2)
            x2 = _valores_decisao(t2, nomes)
            if x2 in vistos_x:
                continue        # pivô degenerado: mesma solução, outra base
            vistos_x.append(x2)
            vertices.append({**_ponto(x2), "base": [t2.colunas[j] for j in t2.base],
                             "pivo": antes, "tabela": t2.retrato()})
            if len(vertices) >= MAX_ALTERNATIVAS:
                break

    rotulos = [chr(ord("A") + k) for k in range(len(vertices))]
    for v, r in zip(vertices, rotulos):
        v["rotulo"] = r
    if len(vertices) >= 2:
        lambdas = ", ".join(f"λ{k + 1}" for k in range(len(vertices)))
        combinacao = (" + ".join(f"λ{k + 1}·{r}" for k, r in enumerate(rotulos)) +
                      f",  com {lambdas} ≥ 0 e soma = 1")
        if len(vertices) == 2:
            combinacao = "x = λ·A + (1 − λ)·B,  0 ≤ λ ≤ 1"
    else:
        combinacao = "x = A"
    if raio:
        combinacao += "  +  t·d,  t ≥ 0"

    # exemplo: ponto médio entre os dois primeiros vértices (ou A + d)
    exemplo = None
    if len(vertices) >= 2:
        meio = {k: (vistos_x[0][k] + vistos_x[1][k]) / 2 for k in nomes}
        exemplo = {"descricao": "λ = 1/2 (ponto médio entre A e B)", **_ponto(meio)}
    elif raio:
        p = {k: vistos_x[0][k] + frac(raio["direcao"][k]) for k in nomes}
        exemplo = {"descricao": "t = 1 (A + d)", **_ponto(p)}

    return {
        "vertices": vertices,
        "raio": raio,
        "combinacao": combinacao,
        "exemplo": exemplo,
        "confirmada": len(vertices) >= 2 or raio is not None,
    }


# --------------------------------------------------------------------------
# Função pública
# --------------------------------------------------------------------------
def resolver_tabela(modelo: dict) -> tuple[str, Tabela, list[dict], dict]:
    """Resolve e devolve (status, tabela final, iterações, modelo normalizado)."""
    mod = validar_modelo(modelo)
    tab, artificiais = montar_tabela(mod)
    iteracoes: list[dict] = []
    if artificiais and mod["metodo"] == "bigm":
        status = _resolver_bigm(tab, mod, iteracoes)
    else:  # Duas Fases (sem artificiais, vira o Simplex direto)
        status = _resolver_duas_fases(tab, mod, artificiais, iteracoes)
    return status, tab, iteracoes, mod


def resolver(modelo: dict, alternativas: bool = True) -> dict:
    """
    Resolve o modelo e devolve um dicionário serializável em JSON:
      status: 'otima' | 'ilimitada' | 'inviavel'
      iteracoes: lista de tabelas com entra/sai/pivô/razões
      solucao: valores das variáveis de decisão e de Z (quando ótima)
      alternativas: vértices ótimos alternativos (quando há solução múltipla)
    """
    status, tab, iteracoes, mod = resolver_tabela(modelo)

    saida: dict[str, Any] = {
        "status": status,
        "metodo": mod["metodo"],
        "objetivo": mod["objetivo"],
        "iteracoes": iteracoes,
        "n_iteracoes": sum(1 for it in iteracoes if it["entra"] and it["sai"]),
    }

    if status == "otima":
        valores = {nome: Fraction(0) for nome in tab.colunas}
        for li, cj in enumerate(tab.base):
            valores[tab.colunas[cj]] = tab.linhas[li][-1]
        z = tab.z[-1].c
        saida["solucao"] = {
            "x": {nome: formatar(valores[nome]) for nome in mod["nomes"]},
            "x_decimal": {nome: float(valores[nome]) for nome in mod["nomes"]},
            "z": formatar(z),
            "z_decimal": float(z),
            "todas": {nome: formatar(v) for nome, v in valores.items()},
            "base": [tab.colunas[j] for j in tab.base],
        }
        # solução múltipla: variável não básica (não artificial) com coeficiente 0 na linha Z
        nao_basicas_zero = [tab.colunas[j] for j in _candidatas_multipla(tab)]
        saida["multiplas_solucoes"] = bool(nao_basicas_zero)
        saida["candidatas_entrada_multipla"] = nao_basicas_zero
        saida["alternativas"] = (solucoes_alternativas(tab, mod["nomes"])
                                 if nao_basicas_zero and alternativas else None)
    else:
        saida["solucao"] = None
        saida["multiplas_solucoes"] = False
        saida["alternativas"] = None

    saida["mensagem"] = {
        "otima": "Solução ótima encontrada.",
        "ilimitada": "O problema é ilimitado: a função objetivo pode melhorar indefinidamente.",
        "inviavel": "O problema é inviável: não existe ponto que satisfaça todas as restrições.",
    }[status]
    return saida


# Modelo do problema radioterápico (Hillier & Lieberman), usado como exemplo
RADIOTERAPICO = {
    "nome": "Problema radioterápico",
    "objetivo": "min",
    "c": ["0.4", "0.5"],
    "A": [["0.3", "0.1"], ["0.5", "0.5"], ["0.6", "0.4"]],
    "sinais": ["<=", "=", ">="],
    "b": ["2.7", "6", "6"],
    "nomes": ["x1", "x2"],
    "metodo": "bigm",
}


if __name__ == "__main__":
    import json
    r = resolver(RADIOTERAPICO)
    for it in r["iteracoes"]:
        print(f"--- {it['fase']} | iteração {it['numero']}")
        print("base:", it["base"], "| Z:", it["linha_z"])
        print(it["mensagem"])
    print(json.dumps(r["solucao"], indent=2, ensure_ascii=False))
