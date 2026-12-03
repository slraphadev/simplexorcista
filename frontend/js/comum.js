// SimplexOrcista — utilidades compartilhadas entre as telas

// Servida pelo Flask (qualquer porta): a API está na mesma origem.
// Aberta direto do disco (file://): usa o Flask na porta padrão.
const API_BASE = location.protocol === "file:" ? "http://127.0.0.1:5000" : "";

const EXEMPLO_RADIOTERAPICO = {
  nome: "Problema radioterápico",
  objetivo: "min",
  c: ["0.4", "0.5"],
  A: [["0.3", "0.1"], ["0.5", "0.5"], ["0.6", "0.4"]],
  sinais: ["<=", "=", ">="],
  b: ["2.7", "6", "6"],
  nomes: ["x1", "x2"],
  metodo: "bigm",
  opcoes: { inteira: true, dual: true, multipla: true },
};

// identifica o modelo (para saber se um resultado salvo ainda corresponde a ele)
const chaveModelo = (m) => JSON.stringify([m.objetivo, m.c, m.A, m.sinais, m.b].map(String));

const Armazem = {
  salvarModelo(m) { sessionStorage.setItem("so_modelo", JSON.stringify(m)); },
  lerModelo() {
    try { return JSON.parse(sessionStorage.getItem("so_modelo")); } catch { return null; }
  },
  salvarResultado(r) { sessionStorage.setItem("so_resultado", JSON.stringify(r)); },
  lerResultado() {
    try { return JSON.parse(sessionStorage.getItem("so_resultado")); } catch { return null; }
  },
};

async function chamarApi(rota, corpo) {
  let resp;
  try {
    resp = await fetch(API_BASE + rota, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new Error("Não foi possível falar com a API. Ela está rodando? (python backend/app.py)");
  }
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(dados.erro || `Erro ${resp.status} na API`);
  return dados;
}

function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("visivel");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("visivel"), 2600);
}

// "3/4", "0,3", "-2" -> número (ou NaN)
function paraNumero(txt) {
  const s = String(txt).trim().replace(",", ".");
  if (s === "") return NaN;
  if (/^[-+]?\d+(\.\d+)?\s*\/\s*[-+]?\d+(\.\d+)?$/.test(s)) {
    const [a, b] = s.split("/").map(Number);
    return b === 0 ? NaN : a / b;
  }
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

function baixarJson(obj, nomeArquivo) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ======================================================================
// DC03 — utilidades das telas 03, 05 e 06 (agrupadas em UI para não
// colidir com nomes globais de modelo.js e grafico.js)
// ======================================================================
const UI = (() => {
  const SIMB = { "<=": "≤", "=": "=", ">=": "≥" };
  const ROTULO_FASE = { "Big M": "Big M", "Fase 1": "Fase 1", "Fase 2": "Fase 2", Simplex: "Simplex" };

  const dec = (txt) => {
    const v = typeof txt === "number" ? txt : paraNumero(txt);
    if (Number.isNaN(v)) return String(txt);
    if (Math.abs(v) < 1e-12) return "0";
    return Number.isInteger(v) ? String(v) : v.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
  };

  // "0.4" -> "0,4" ; "3/10" fica como está
  const coef = (v) => String(v).trim().replace(".", ",");

  function expressao(coefs, nomes) {
    let s = "";
    coefs.forEach((c, j) => {
      const v = paraNumero(c);
      if (!v) return;
      const abs = coef(String(c).replace(/^[-+]/, ""));
      const t = (abs === "1" ? "" : abs) + nomes[j];
      s += s === "" ? (v < 0 ? "−" : "") + t : (v < 0 ? " − " : " + ") + t;
    });
    return s || "0";
  }

  function textoModelo(m, letraZ = "Z") {
    const nomes = m.nomes || m.c.map((_, j) => `x${j + 1}`);
    const linhas = [`${m.objetivo === "min" ? "Min" : "Max"} ${letraZ} = ${expressao(m.c, nomes)}`, "sujeito a:"];
    m.A.forEach((l, i) => linhas.push(`  ${expressao(l, nomes)} ${SIMB[m.sinais[i]]} ${coef(m.b[i])}`));
    return linhas.join("\n");
  }

  function rotuloIteracao(it) {
    return `${ROTULO_FASE[it.fase] || it.fase} · tabela ${it.numero}`;
  }

  // Tabela Simplex com destaque da linha, coluna e elemento pivô e o teste da razão
  function tabelaSimplex(it, { decimal = false, razoes = true } = {}) {
    const pv = it.pivo;
    const ncol = it.colunas.length;           // inclui "LD"
    const mostraRazao = razoes && it.razoes;
    const cls = (j) => (pv && j === pv.coluna ? " col-pivo" : "");
    let h = "<thead><tr><th>Base</th>" + it.colunas.map((c, j) =>
      `<th class="tipo-${j < ncol - 1 ? it.tipos[j] : "ld"}${cls(j)}">${c}</th>`).join("") +
      (mostraRazao ? '<th class="razao">Razão</th>' : "") + "</tr></thead><tbody>";
    h += `<tr class="z"><td class="base">Z</td>` + it.linha_z.map((v, j) =>
      `<td class="${cls(j).trim()}">${v}</td>`).join("") + (mostraRazao ? "<td></td>" : "") + "</tr>";
    it.linhas.forEach((linha, i) => {
      const lp = pv && i === pv.linha;
      const vals = decimal ? it.linhas_decimal[i].map(dec) : linha;
      h += `<tr class="${lp ? "linha-pivo" : ""}"><td class="base">${it.base[i]}</td>` + vals.map((v, j) => {
        const c = lp && j === pv.coluna ? "pivo" : cls(j).trim();
        return `<td class="${c}">${v}</td>`;
      }).join("");
      if (mostraRazao) {
        const r = it.razoes[i];
        h += `<td class="razao${lp ? " min" : ""}">${r == null ? "—" : decimal ? dec(r) : r}</td>`;
      }
      h += "</tr>";
    });
    return h + "</tbody>";
  }

  // operações elementares de linha que levam desta tabela à próxima
  function operacoes(it) {
    if (!it.pivo) return [];
    const p = it.pivo.linha, cj = it.pivo.coluna;
    const ops = [`L${p + 1}' = L${p + 1} ÷ ${it.pivo.valor}   (${it.entra} entra no lugar de ${it.sai})`];
    it.linhas.forEach((l, i) => {
      if (i !== p && l[cj] !== "0") ops.push(`L${i + 1}' = L${i + 1} − (${l[cj]})·L${p + 1}'`);
    });
    if (it.linha_z[cj] !== "0") ops.push(`Z' = Z − (${it.linha_z[cj]})·L${p + 1}'`);
    return ops;
  }

  const pares = (obj) => Object.entries(obj).map(([k, v]) => `${k} = ${v}`).join(", ");

  return { dec, coef, expressao, textoModelo, rotuloIteracao, tabelaSimplex, operacoes, pares, SIMB };
})();

// Modelo atual (ou o exemplo radioterápico) e o resultado do Simplex para ele.
// Reaproveita o resultado salvo pela Tela 02; se não houver, chama a API.
async function carregarResolucao() {
  const modelo = Armazem.lerModelo() || EXEMPLO_RADIOTERAPICO;
  const salvo = Armazem.lerResultado();
  if (salvo && salvo.chave === chaveModelo(modelo) && salvo.r.iteracoes && "alternativas" in salvo.r) {
    return { modelo, r: salvo.r };
  }
  const r = await chamarApi("/api/resolver", modelo);
  Armazem.salvarResultado({ chave: chaveModelo(modelo), r });
  return { modelo, r };
}

// marca a aba atual e garante que o modelo digitado na Tela 02 vá junto ao trocar de aba
function navegacao(ativa) {
  document.querySelectorAll(".abas a").forEach((a) => {
    a.classList.toggle("ativa", a.getAttribute("href") === ativa);
  });
}
