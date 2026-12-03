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
  opcoes: { inteira: true, dual: false, multipla: true },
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
