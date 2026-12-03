// SimplexOrcista — Tela 04: região viável, retas, curvas de nível, ótimo gráfico,
// pontos inteiros (ótimo inteiro gráfico) e solução por arredondamento

const CORES = ["#7a4cc2", "#1f9d6b", "#e8a317", "#c43d4b", "#2b7bd6", "#8a5a2b", "#d14fa4", "#4a8c8c"];
const fmt = (v) => (Math.abs(v) < 1e-10 ? "0" : v.toLocaleString("pt-BR", { maximumFractionDigits: 4 }));
const camadas = { regiao: true, restricao: true, nivel: true, vertice: true, gradiente: true, inteiros: true, arredondamento: true };

let modelo = Armazem.lerModelo() || EXEMPLO_RADIOTERAPICO;
let geo;
let kAtual;
let malha = null;      // pontos inteiros viáveis (calculados aqui, no navegador)
let inteira = null;    // resposta de /api/inteira (Branch & Bound + arredondamento)

function descreverModelo(m) {
  const t = (c, j) => `${c}x${j + 1}`;
  return `${m.objetivo === "min" ? "Min" : "Max"} Z = ${m.c.map(t).join(" + ")}`.replace(/\+ -/g, "− ");
}

function linhaTrace(a, b, nome, estilo, grupo, hover) {
  const seg = Geometria.recortarReta(a, b, geo.Lvis);
  if (!seg) return null;
  return {
    x: [seg[0][0], seg[1][0]], y: [seg[0][1], seg[1][1]],
    mode: "lines", name: nome, line: estilo, legendgroup: grupo,
    hovertemplate: hover || `${nome}<extra></extra>`,
  };
}

function valoresDeNivel() {
  const { zVisMin, zVisMax, zOtimo } = geo;
  const vals = [];
  for (let i = 1; i <= 7; i++) vals.push(zVisMin + (zVisMax - zVisMin) * (i / 8));
  return vals.filter((v) => zOtimo === undefined || Math.abs(v - zOtimo) > 1e-9 * (1 + Math.abs(v)));
}

function desenhar() {
  const traces = [];
  const shapes = [];
  const anotacoes = [];

  if (camadas.regiao && geo.poligono.length) {
    const p = geo.poligono;
    const seg = p.length <= 2;
    traces.push({
      x: p.map((q) => q[0]).concat(seg ? [] : [p[0][0]]),
      y: p.map((q) => q[1]).concat(seg ? [] : [p[0][1]]),
      mode: "lines", fill: seg ? "none" : "toself", name: "Região viável",
      fillcolor: "rgba(122, 76, 194, 0.18)",
      line: { color: "rgba(122, 76, 194, 0.9)", width: seg ? 9 : 1 },
      hoverinfo: "skip",
    });
  }

  if (camadas.restricao) {
    geo.restricoes.forEach((r, i) => {
      const s = { "<=": "≤", ">=": "≥", "=": "=" }[r.s];
      const t = linhaTrace(r.a, r.b, `${r.nome}: ${fmt(r.a[0])}x1 + ${fmt(r.a[1])}x2 ${s} ${fmt(r.b)}`,
        { color: CORES[i % CORES.length], width: 2 }, "restricoes");
      if (t) traces.push(t);
    });
  }

  if (camadas.nivel && geo.status !== "inviavel") {
    valoresDeNivel().forEach((k, i) => {
      const t = linhaTrace(geo.c, k, `Z = ${fmt(k)}`, { color: "#9b97a6", width: 1, dash: "dot" }, "nivel");
      if (t) { t.showlegend = i === 0; t.name = i === 0 ? "Curvas de nível" : t.name; t.hovertemplate = `Z = ${fmt(k)}<extra></extra>`; traces.push(t); }
    });
    const tk = linhaTrace(geo.c, kAtual, `Z = ${fmt(kAtual)} (móvel)`, { color: "#2b7bd6", width: 2, dash: "dash" }, "movel");
    if (tk) traces.push(tk);
    if (geo.status === "otima") {
      const to = linhaTrace(geo.c, geo.zOtimo, `Z* = ${fmt(geo.zOtimo)}`, { color: "#c43d4b", width: 3, dash: "dash" }, "otima");
      if (to) traces.push(to);
    }
  }

  if (camadas.vertice && geo.vertices.length) {
    traces.push({
      x: geo.vertices.map((v) => v.p[0]), y: geo.vertices.map((v) => v.p[1]),
      mode: "markers", name: "Vértices", marker: { size: 9, color: "#4b2a7b" },
      text: geo.vertices.map((v) => `(${fmt(v.p[0])}; ${fmt(v.p[1])})<br>Z = ${fmt(v.z)}`),
      hovertemplate: "%{text}<extra></extra>",
    });
  }

  if (geo.status === "otima") {
    if (geo.multipla && geo.otimos.length >= 2) {
      traces.push({
        x: geo.otimos.map((v) => v.p[0]), y: geo.otimos.map((v) => v.p[1]),
        mode: "lines", name: "Aresta ótima", line: { color: "#c43d4b", width: 7 }, hoverinfo: "skip",
      });
    }
    traces.push({
      x: geo.otimos.map((v) => v.p[0]), y: geo.otimos.map((v) => v.p[1]),
      mode: "markers", name: "Solução ótima",
      marker: { size: 18, symbol: "star", color: "#c43d4b", line: { color: "#fff", width: 1.5 } },
      text: geo.otimos.map((v) => `Ótimo: (${fmt(v.p[0])}; ${fmt(v.p[1])})<br>Z* = ${fmt(v.z)}`),
      hovertemplate: "%{text}<extra></extra>",
    });
  }

  if (camadas.inteiros && malha && malha.pontos.length) {
    traces.push({
      x: malha.pontos.map((q) => q.p[0]), y: malha.pontos.map((q) => q.p[1]),
      mode: "markers", name: "Pontos inteiros viáveis",
      marker: { size: 6, color: "#1f9d6b", opacity: 0.75 },
      text: malha.pontos.map((q) => `(${q.p[0]}; ${q.p[1]})<br>Z = ${fmt(q.z)}`),
      hovertemplate: "%{text}<extra></extra>",
    });
    const zi = malha.zOtimo;
    const ti = linhaTrace(geo.c, zi, `Z inteiro = ${fmt(zi)}`, { color: "#1f9d6b", width: 2, dash: "dashdot" }, "inteira");
    if (ti) traces.push(ti);
    traces.push({
      x: malha.otimos.map((q) => q.p[0]), y: malha.otimos.map((q) => q.p[1]),
      mode: "markers", name: "Ótimo inteiro",
      marker: { size: 16, symbol: "diamond", color: "#1f9d6b", line: { color: "#fff", width: 1.5 } },
      text: malha.otimos.map((q) => `Ótimo inteiro: (${q.p[0]}; ${q.p[1]})<br>Z = ${fmt(q.z)}`),
      hovertemplate: "%{text}<extra></extra>",
    });
  }

  if (camadas.arredondamento && inteira && inteira.arredondamento.candidatos.length) {
    const cands = inteira.arredondamento.candidatos;
    const melhor = inteira.arredondamento.melhor;
    const xy = (c) => [c.x_decimal.x1, c.x_decimal.x2];
    traces.push({
      x: cands.map((c) => xy(c)[0]), y: cands.map((c) => xy(c)[1]),
      mode: "markers", name: "Candidatos do arredondamento",
      marker: {
        size: 13, symbol: cands.map((c) => (c.viavel ? "circle-open" : "x-thin-open")),
        color: cands.map((c) => (c.viavel ? "#e8a317" : "#c43d4b")), line: { width: 2.5 },
      },
      text: cands.map((c) => `${c.tipo}: (${fmt(xy(c)[0])}; ${fmt(xy(c)[1])})<br>Z = ${fmt(c.z_decimal)}<br>${c.viavel ? "viável" : "viola " + c.violadas.join(", ")}` +
        (melhor && c.tipo === melhor.tipo ? "<br><b>melhor arredondamento</b>" : "")),
      hovertemplate: "%{text}<extra></extra>",
    });
  }

  if (camadas.gradiente && geo.status !== "inviavel") {
    const ref = geo.status === "otima" ? geo.otimos[0].p
      : geo.poligono.reduce((s, p) => [s[0] + p[0] / geo.poligono.length, s[1] + p[1] / geo.poligono.length], [0, 0]);
    const norma = Math.hypot(geo.c[0], geo.c[1]) || 1;
    const comp = 0.15 * Math.min(geo.Lvis[0], geo.Lvis[1]);
    const sinal = geo.maximizar ? 1 : -1;
    const fim = [ref[0] + sinal * comp * geo.c[0] / norma, ref[1] + sinal * comp * geo.c[1] / norma];
    anotacoes.push({
      x: fim[0], y: fim[1], ax: ref[0], ay: ref[1], xref: "x", yref: "y", axref: "x", ayref: "y",
      showarrow: true, arrowhead: 3, arrowsize: 1.4, arrowwidth: 2.5, arrowcolor: "#2a1446",
      text: geo.maximizar ? "∇Z" : "−∇Z", font: { color: "#2a1446", size: 14 },
    });
  }

  const layout = {
    margin: { l: 55, r: 20, t: 20, b: 50 },
    xaxis: { title: "x1", range: [0, geo.Lvis[0]], zeroline: true, gridcolor: "#eee" },
    yaxis: { title: "x2", range: [0, geo.Lvis[1]], zeroline: true, gridcolor: "#eee" },
    legend: { orientation: "h", y: -0.15 },
    shapes, annotations: anotacoes,
    plot_bgcolor: "#fff", paper_bgcolor: "#fff",
    font: { family: "Inter, Segoe UI, system-ui, sans-serif" },
  };
  Plotly.react("grafico", traces, layout, { responsive: true, displaylogo: false, locale: "pt-BR" });
}

function painelLateral() {
  const otimo = document.getElementById("otimo");
  if (geo.status === "inviavel") {
    otimo.innerHTML = '<span class="selo ruim">Região viável vazia</span><p class="sub">Nenhum ponto satisfaz todas as restrições.</p>';
  } else if (geo.status === "ilimitada") {
    otimo.innerHTML = '<span class="selo ruim">Problema ilimitado</span><p class="sub">A função objetivo melhora indefinidamente na direção do gradiente.</p>';
  } else {
    const pts = geo.otimos.map((v) => `x1 = ${fmt(v.p[0])}, x2 = ${fmt(v.p[1])}`).join("<br>");
    otimo.innerHTML = `<div style="font-size:1.5rem;font-weight:800;color:var(--roxo-900)">Z* = ${fmt(geo.zOtimo)}</div>
      <div>${pts}</div>` +
      (geo.multipla ? '<p><span class="selo aviso">Soluções ótimas múltiplas</span></p>' : "") +
      (geo.limitada ? "" : '<p class="sub">Região viável ilimitada (recortada para exibição).</p>');
  }

  // confere com o resultado do Simplex tabular, se ele foi calculado para este mesmo modelo
  const salvo = Armazem.lerResultado();
  const confere = document.getElementById("confere");
  if (salvo && salvo.chave === chaveModelo(modelo)) {
    const r = salvo.r;
    const zs = r.solucao ? paraNumero(r.solucao.z) : null;
    const ok = r.status === geo.status && (zs === null || Math.abs(zs - geo.zOtimo) < 1e-6 * (1 + Math.abs(zs)));
    confere.innerHTML = ok
      ? `<span class="selo ok">✓ Confere com o Simplex tabular</span>`
      : `<span class="selo ruim">Diverge do Simplex tabular (${r.status}${r.solucao ? ", Z = " + r.solucao.z : ""})</span>`;
  } else {
    confere.innerHTML = '<span class="sub">Resolva o modelo na aba Modelo para comparar com o Simplex tabular.</span>';
  }

  const t = document.getElementById("vertices");
  t.innerHTML = "<tr><th>x1</th><th>x2</th><th>Z</th></tr>" + geo.vertices.map((v) => {
    const ot = geo.status === "otima" && geo.otimos.includes(v);
    return `<tr class="${ot ? "otimo" : ""}"><td>${fmt(v.p[0])}</td><td>${fmt(v.p[1])}</td><td>${fmt(v.z)}</td></tr>`;
  }).join("");
}

// solução inteira: malha calculada no navegador x Branch & Bound e arredondamento da API
function painelInteira() {
  const bloco = document.getElementById("bloco-inteira");
  const div = document.getElementById("inteira");
  if (geo.status !== "otima") return;
  bloco.hidden = false;
  let h = "";
  if (!malha) {
    h += '<p class="sub">Região grande demais para marcar todos os pontos inteiros.</p>';
  } else if (!malha.pontos.length) {
    h += '<span class="selo ruim">Nenhum ponto inteiro viável</span>';
  } else {
    h += `<div style="font-size:1.3rem;font-weight:800;color:var(--verde)">Z inteiro = ${fmt(malha.zOtimo)}</div>
      <div>${malha.otimos.map((q) => `x1 = ${q.p[0]}, x2 = ${q.p[1]}`).join("<br>")}</div>
      <p class="sub" style="margin:4px 0 0">${malha.pontos.length} pontos inteiros viáveis na região.</p>`;
  }
  if (inteira) {
    const bb = inteira.solucao;
    if (bb && malha && malha.pontos.length) {
      const ok = Math.abs(bb.z_decimal - malha.zOtimo) < 1e-6 * (1 + Math.abs(bb.z_decimal));
      h += `<p>${ok ? '<span class="selo ok">✓ Confere com o Branch &amp; Bound</span>'
        : `<span class="selo ruim">B&amp;B deu Z = ${fmt(bb.z_decimal)}</span>`}</p>`;
    }
    const a = inteira.arredondamento;
    h += a.melhor
      ? `<p><b>Arredondamento:</b> (${fmt(a.melhor.x_decimal.x1)}; ${fmt(a.melhor.x_decimal.x2)}), Z = ${fmt(a.melhor.z_decimal)}<br><span class="sub">${a.mensagem}</span></p>`
      : `<p><b>Arredondamento:</b> <span class="sub">${a.mensagem}</span></p>`;
  } else {
    h += '<p class="sub">Ligue a API para comparar com o Branch &amp; Bound e ver o arredondamento.</p>';
  }
  div.innerHTML = h;
}

async function carregarInteira() {
  if (geo.status !== "otima") return;
  try {
    inteira = await chamarApi("/api/inteira", modelo);
  } catch {
    inteira = null;
  }
  painelInteira();
  desenhar();
}

function configurarSlider() {
  const k = document.getElementById("k");
  const lo = geo.zVisMin, hi = geo.zVisMax === geo.zVisMin ? geo.zVisMin + 1 : geo.zVisMax;
  k.min = lo; k.max = hi; k.step = (hi - lo) / 400;
  kAtual = lo + (hi - lo) * 0.25;
  k.value = kAtual;
  const rotulo = () => { document.getElementById("k-valor").textContent = `Z = ${fmt(kAtual)}`; };
  rotulo();
  k.addEventListener("input", () => { kAtual = Number(k.value); rotulo(); desenhar(); });
}

(function iniciar() {
  document.getElementById("titulo-modelo").textContent = descreverModelo(modelo);
  if (typeof Plotly === "undefined") {
    document.getElementById("erros").textContent = "Não foi possível carregar o Plotly.js (verifique a conexão com a internet).";
    return;
  }
  try {
    geo = Geometria.analisar(modelo);
  } catch (e) {
    document.getElementById("erros").textContent = e.message;
    document.getElementById("conteudo").hidden = true;
    return;
  }
  document.querySelectorAll("[data-camada]").forEach((cb) => cb.addEventListener("change", () => {
    camadas[cb.dataset.camada] = cb.checked;
    desenhar();
  }));
  if (geo.status !== "inviavel") configurarSlider();
  malha = Geometria.inteiros(geo);
  painelLateral();
  painelInteira();
  desenhar();
  carregarInteira();
})();
