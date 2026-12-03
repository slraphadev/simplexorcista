// SimplexOrcista — Tela 02: entrada do modelo, validação e envio à API

const el = (id) => document.getElementById(id);
const nVar = el("n-var");
const nRes = el("n-res");
const tabObj = el("tabela-obj");
const tabRes = el("tabela-res");

const LIMITES = { var: [1, 10], res: [1, 15] };
const SIMBOLO = { "<=": "≤", "=": "=", ">=": "≥" };

// ------------------------------------------------------------ montagem da grade
function valoresAtuais() {
  const ler = (sel) => [...document.querySelectorAll(sel)].map((i) => i.value);
  const n = tabObj.querySelectorAll("input").length;
  const A = [...tabRes.querySelectorAll("tr[data-i]")].map((tr) =>
    [...tr.querySelectorAll("input.a")].map((i) => i.value));
  return {
    c: ler("#tabela-obj input"),
    A,
    sinais: ler("#tabela-res select"),
    b: ler("#tabela-res input.b"),
    n,
  };
}

function montarGrade(n, m, dados) {
  const v = dados || valoresAtuais();
  // ao aumentar a grade, as células novas começam com 0 (no "Novo problema"/"Limpar", ficam vazias)
  const vazio = dados ? "" : "0";
  const nomes = Array.from({ length: n }, (_, j) => `x${j + 1}`);

  let h = "<tr><th></th>" + nomes.map((x) => `<th>${x}</th>`).join("") + "</tr><tr><td class='rotulo'>Z =</td>";
  for (let j = 0; j < n; j++) h += `<td><input type="text" inputmode="decimal" value="${v.c[j] ?? vazio}" aria-label="coeficiente de ${nomes[j]} em Z"></td>`;
  tabObj.innerHTML = h + "</tr>";

  h = "<tr><th></th>" + nomes.map((x) => `<th>${x}</th>`).join("") + "<th>sinal</th><th>b</th></tr>";
  for (let i = 0; i < m; i++) {
    h += `<tr data-i="${i}"><td class="rotulo">R${i + 1}</td>`;
    for (let j = 0; j < n; j++) {
      h += `<td><input class="a" type="text" inputmode="decimal" value="${v.A[i]?.[j] ?? vazio}" aria-label="R${i + 1}, ${nomes[j]}"></td>`;
    }
    const s = v.sinais[i] || "<=";
    h += `<td><select aria-label="sinal de R${i + 1}">` +
      ["<=", "=", ">="].map((o) => `<option value="${o}" ${o === s ? "selected" : ""}>${SIMBOLO[o]}</option>`).join("") +
      `</select></td><td><input class="b" type="text" inputmode="decimal" value="${v.b[i] ?? vazio}" aria-label="lado direito de R${i + 1}"></td></tr>`;
  }
  tabRes.innerHTML = h;
  atualizarPrevia();
}

function aplicarModelo(m) {
  const n = m.c.length, r = m.A.length;
  nVar.value = n;
  nRes.value = r;
  document.querySelector(`input[name=objetivo][value=${m.objetivo === "min" ? "min" : "max"}]`).checked = true;
  document.querySelector(`input[name=metodo][value=${m.metodo === "bigm" ? "bigm" : "duas_fases"}]`).checked = true;
  if (m.opcoes) {
    el("op-inteira").checked = !!m.opcoes.inteira;
    el("op-dual").checked = !!m.opcoes.dual;
    el("op-multipla").checked = m.opcoes.multipla !== false;
  }
  montarGrade(n, r, { c: m.c.map(String), A: m.A.map((l) => l.map(String)), sinais: m.sinais, b: m.b.map(String) });
}

// ------------------------------------------------------------ leitura e validação
function lerFormulario() {
  const erros = [];
  document.querySelectorAll("input.erro").forEach((i) => i.classList.remove("erro"));

  const checar = (input, onde) => {
    const v = paraNumero(input.value);
    if (Number.isNaN(v)) {
      input.classList.add("erro");
      erros.push(`${onde}: "${input.value || "vazio"}" não é um número válido.`);
    }
    return input.value.trim().replace(",", ".");
  };

  const c = [...tabObj.querySelectorAll("input")].map((inp, j) => checar(inp, `Z, coeficiente de x${j + 1}`));
  const A = [], sinais = [], b = [];
  tabRes.querySelectorAll("tr[data-i]").forEach((tr, i) => {
    A.push([...tr.querySelectorAll("input.a")].map((inp, j) => checar(inp, `R${i + 1}, coeficiente de x${j + 1}`)));
    sinais.push(tr.querySelector("select").value);
    b.push(checar(tr.querySelector("input.b"), `R${i + 1}, lado direito`));
  });

  if (erros.length === 0) {
    if (c.every((v) => paraNumero(v) === 0)) erros.push("A função objetivo não pode ter todos os coeficientes nulos.");
    A.forEach((linha, i) => {
      if (linha.every((v) => paraNumero(v) === 0)) erros.push(`R${i + 1} tem todos os coeficientes nulos.`);
    });
  }

  const modelo = {
    objetivo: document.querySelector("input[name=objetivo]:checked").value,
    metodo: document.querySelector("input[name=metodo]:checked").value,
    c, A, sinais, b,
    nomes: c.map((_, j) => `x${j + 1}`),
    opcoes: {
      inteira: el("op-inteira").checked,
      dual: el("op-dual").checked,
      multipla: el("op-multipla").checked,
    },
  };
  return { modelo, erros };
}

function mostrarErros(erros) {
  el("erros").innerHTML = erros.length
    ? "<strong>Corrija os campos destacados:</strong><ul>" + erros.slice(0, 6).map((e) => `<li>${e}</li>`).join("") +
      (erros.length > 6 ? `<li>… e mais ${erros.length - 6}.</li>` : "") + "</ul>"
    : "";
}

// ------------------------------------------------------------ pré-visualização
function termo(coef, nome, primeiro) {
  const v = String(coef).trim().replace(",", ".");
  if (v === "" || paraNumero(v) === 0) return "";
  const neg = v.startsWith("-");
  const abs = neg ? v.slice(1) : v.replace(/^\+/, "");
  const coefTxt = abs === "1" ? "" : abs;
  if (primeiro) return `${neg ? "-" : ""}${coefTxt}${nome}`;
  return ` ${neg ? "-" : "+"} ${coefTxt}${nome}`;
}

function expressao(coefs) {
  let s = "";
  coefs.forEach((c, j) => { s += termo(c, `x${j + 1}`, s === ""); });
  return s || "0";
}

function atualizarPrevia() {
  const v = valoresAtuais();
  const obj = document.querySelector("input[name=objetivo]:checked").value === "max" ? "Max" : "Min";
  let t = `${obj} Z = ${expressao(v.c)}\n\nsujeito a:\n`;
  v.A.forEach((l, i) => { t += `  ${expressao(l)} ${SIMBOLO[v.sinais[i]] || "≤"} ${v.b[i] || "?"}\n`; });
  t += `  ${Array.from({ length: v.n }, (_, j) => `x${j + 1}`).join(", ")} ≥ 0`;
  if (el("op-inteira").checked) t += "  (inteiras)";
  el("previa").textContent = t;
}

// ------------------------------------------------------------ resultado
function desenharTabela(it) {
  const cab = "<tr><th>Base</th>" + it.colunas.map((c) => `<th>${c}</th>`).join("") + "</tr>";
  const linhaZ = `<tr class="z"><td class="base">Z</td>${it.linha_z.map((v) => `<td>${v}</td>`).join("")}</tr>`;
  const corpo = it.linhas.map((l, i) =>
    `<tr><td class="base">${it.base[i]}</td>${l.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("");
  el("tabela-final").innerHTML = cab + linhaZ + corpo;
}

function cartaoResumo(titulo, valor, extra = "") {
  return `<div class="cartao" style="margin:0; background:var(--cinza-100); box-shadow:none">
    <div class="sub" style="margin:0">${titulo}</div>
    <div style="font-size:1.4rem; font-weight:700; color:var(--roxo-900)">${valor}</div>${extra}</div>`;
}

const decimal = (txt) => {
  const v = paraNumero(txt);
  return Number.isInteger(v) ? String(v) : v.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
};

function mostrarResultado(r, modelo) {
  el("resultado").hidden = false;
  const selo = el("selo-status");
  selo.className = "selo " + (r.status === "otima" ? "ok" : "ruim");
  selo.textContent = { otima: "Solução ótima", ilimitada: "Ilimitado", inviavel: "Inviável" }[r.status];

  let resumo = "";
  if (r.solucao) {
    resumo += cartaoResumo("Valor ótimo", `Z* = ${r.solucao.z}`, `<div class="sub">≈ ${decimal(r.solucao.z)}</div>`);
    resumo += cartaoResumo("Solução", Object.entries(r.solucao.x).map(([k, v]) => `${k} = ${v}`).join("<br>"));
    const mult = modelo.opcoes.multipla && r.multiplas_solucoes
      ? `<span class="selo aviso">Há soluções ótimas múltiplas</span><div class="sub" style="margin-top:6px">Não básica(s) com coef. 0 em Z: ${r.candidatas_entrada_multipla.join(", ")}</div>` +
        (r.alternativas && r.alternativas.confirmada ? `<div class="sub">${r.alternativas.combinacao} · <a href="dual.html#multipla">ver vértices</a></div>` : "")
      : `<span class="sub">${modelo.opcoes.multipla ? "Solução ótima única" : "verificação desativada"}</span>`;
    resumo += cartaoResumo("Solução múltipla?", "", mult);
  } else {
    resumo = cartaoResumo("Diagnóstico", r.mensagem);
  }
  el("resumo").innerHTML = resumo;

  const final = r.iteracoes[r.iteracoes.length - 1];
  el("info-iter").textContent = `· ${r.n_iteracoes} pivoteamento(s) · ${r.metodo === "bigm" ? "Big M" : "Duas Fases"}${["Big M", "Simplex"].includes(final.fase) ? "" : " · " + final.fase}`;
  desenharTabela(final);
  el("btn-grafico").style.display = modelo.c.length === 2 ? "" : "none";
  el("resultado").scrollIntoView({ behavior: "smooth" });
}

function mostrarInteira(ri) {
  el("bloco-inteira").hidden = false;
  const a = ri.arredondamento;
  const arred = a && a.melhor
    ? `<p>Arredondamento: <span class="selo ${ri.comparacao && ri.comparacao.arredondamento_otimo ? "ok" : "aviso"}">Z = ${a.melhor.z}</span> &nbsp; ${UI.pares(a.melhor.x)}</p>`
    : `<p class="sub">Arredondamento: ${a ? a.mensagem : "—"}</p>`;
  if (!ri.solucao) {
    el("inteira").innerHTML = `<span class="selo ruim">Sem solução inteira</span> <span class="sub">(${ri.n_nos} nós explorados)</span>${arred}`;
    return;
  }
  el("inteira").innerHTML =
    `<p>Branch &amp; Bound: <span class="selo ok">Z inteiro = ${ri.solucao.z}</span> &nbsp; ${UI.pares(ri.solucao.x)} &nbsp; <span class="sub">(${ri.n_nos} nós na árvore)</span></p>` +
    arred + `<p><a href="inteiras.html">Ver a árvore e os candidatos do arredondamento →</a></p>`;
}

function mostrarDual(d) {
  el("bloco-dual").hidden = false;
  el("dual").innerHTML = d.y
    ? `<p><span class="selo ${d.dualidade_forte ? "ok" : "aviso"}">W* = ${d.w}</span> &nbsp; ${UI.pares(d.y)}</p>
       <p class="sub" style="margin:0">${d.mensagem} <a href="dual.html">Ver tabela dual →</a></p>`
    : `<p class="sub">${d.mensagem} <a href="dual.html">Ver detalhes →</a></p>`;
}

async function resolverModelo() {
  const { modelo, erros } = lerFormulario();
  mostrarErros(erros);
  if (erros.length) return;
  Armazem.salvarModelo(modelo);

  const btn = el("btn-resolver");
  btn.disabled = true;
  btn.textContent = "Resolvendo…";
  try {
    const r = await chamarApi("/api/resolver", modelo);
    Armazem.salvarResultado({ chave: chaveModelo(modelo), r });
    mostrarResultado(r, modelo);
    el("bloco-inteira").hidden = true;
    el("bloco-dual").hidden = true;
    if (modelo.opcoes.inteira && r.status === "otima") {
      mostrarInteira(await chamarApi("/api/inteira", modelo));
    }
    if (modelo.opcoes.dual) mostrarDual(await chamarApi("/api/dual", modelo));
  } catch (e) {
    mostrarErros([e.message]);
  } finally {
    btn.disabled = false;
    btn.textContent = "Resolver ▶";
  }
}

// ------------------------------------------------------------ eventos
function limitar(input, [min, max]) {
  let v = parseInt(input.value, 10);
  if (Number.isNaN(v)) v = min;
  v = Math.max(min, Math.min(max, v));
  input.value = v;
  return v;
}

[nVar, nRes].forEach((inp) => inp.addEventListener("change", () =>
  montarGrade(limitar(nVar, LIMITES.var), limitar(nRes, LIMITES.res))));

document.addEventListener("input", (e) => { if (e.target.closest(".coef")) atualizarPrevia(); });
document.addEventListener("change", (e) => {
  if (e.target.matches("select, input[type=radio], input[type=checkbox]")) atualizarPrevia();
});

el("btn-resolver").addEventListener("click", resolverModelo);
el("btn-exemplo").addEventListener("click", () => { aplicarModelo(EXEMPLO_RADIOTERAPICO); mostrarErros([]); toast("Exemplo radioterápico carregado."); });
el("btn-salvar").addEventListener("click", () => {
  const { modelo, erros } = lerFormulario();
  mostrarErros(erros);
  if (!erros.length) baixarJson(modelo, "modelo_simplexorcista.json");
});
el("btn-limpar").addEventListener("click", () => {
  montarGrade(limitar(nVar, LIMITES.var), limitar(nRes, LIMITES.res), { c: [], A: [], sinais: [], b: [] });
  mostrarErros([]);
  el("resultado").hidden = true;
});
// ao trocar de tela, leva junto o modelo digitado (se estiver válido)
document.querySelectorAll(".abas a, .botoes-resultado a").forEach((a) => a.addEventListener("click", () => {
  const { modelo, erros } = lerFormulario();
  if (!erros.length) Armazem.salvarModelo(modelo);
}));

// ------------------------------------------------------------ início
(function iniciar() {
  const novo = new URLSearchParams(location.search).has("novo");
  const salvo = novo ? null : Armazem.lerModelo();
  if (salvo) aplicarModelo(salvo);
  else montarGrade(2, 2, { c: [], A: [], sinais: [], b: [] });
})();
