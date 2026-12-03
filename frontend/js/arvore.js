// SimplexOrcista — desenho da árvore do Branch & Bound em SVG
//
// Arvore.desenhar(container, nos)  — `nos` é a lista devolvida por /api/inteira
// (id, pai, profundidade, ramo, x, z, tipo, decisao). As folhas recebem posições
// horizontais em sequência; cada nó interno fica centralizado sobre os filhos.

const Arvore = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const L = 168, A = 74, GAP_X = 18, GAP_Y = 64;
  const CORES = {     // padrão; o CSS (classe .arvore) pode sobrescrever
    otima: "#dff5ec", inteira: "#e7f6ef", inteira_superada: "#eef2f0", ramificado: "#efe7fb",
    inviavel: "#fbe3e6", limite: "#fdf1d9", ilimitado: "#fbe3e6",
  };
  const ROTULO = {
    otima: "ÓTIMO INTEIRO", inteira: "inteira", inteira_superada: "inteira (superada)",
    ramificado: "ramificado", inviavel: "inviável", limite: "podado por limite", ilimitado: "ilimitado",
  };

  const fmt = (txt) => {
    if (txt == null) return "—";
    const v = paraNumero(txt);
    if (Number.isNaN(v)) return String(txt);
    return Number.isInteger(v) ? String(v) : v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  };

  function elemento(tag, attrs, pai) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (pai) pai.appendChild(e);
    return e;
  }

  function texto(pai, x, y, conteudo, cls, extra = {}) {
    const t = elemento("text", { x, y, class: cls, "text-anchor": "middle", ...extra }, pai);
    t.textContent = conteudo;
    return t;
  }

  function layout(nos) {
    const filhos = new Map(nos.map((n) => [n.id, []]));
    nos.forEach((n) => { if (n.pai != null) filhos.get(n.pai).push(n.id); });
    filhos.forEach((lista) => lista.sort((a, b) => {
      // ramo "<=" à esquerda, ">=" à direita
      const ra = nos[a].ramo || "", rb = nos[b].ramo || "";
      return (ra.includes(">=") ? 1 : 0) - (rb.includes(">=") ? 1 : 0) || a - b;
    }));
    const pos = new Map();
    let proxFolha = 0;
    const visitar = (id, prof) => {
      const f = filhos.get(id);
      let x;
      if (!f.length) {
        x = proxFolha++ * (L + GAP_X);
      } else {
        const xs = f.map((c) => visitar(c, prof + 1));
        x = (xs[0] + xs[xs.length - 1]) / 2;
      }
      pos.set(id, { x, y: prof * (A + GAP_Y) });
      return x;
    };
    if (nos.length) visitar(nos[0].id, 0);
    return { pos, filhos, largura: Math.max(1, proxFolha) * (L + GAP_X) - GAP_X };
  }

  function desenhar(container, nos) {
    container.innerHTML = "";
    if (!nos || !nos.length) return;
    const { pos, largura } = layout(nos);
    const altura = Math.max(...[...pos.values()].map((p) => p.y)) + A;
    const pad = 12;
    const svg = elemento("svg", {
      class: "arvore", width: largura + 2 * pad, height: altura + 2 * pad,
      viewBox: `${-pad} ${-pad} ${largura + 2 * pad} ${altura + 2 * pad}`, role: "img",
      "aria-label": `Árvore do Branch and Bound com ${nos.length} nós`,
    });

    // arestas (com a restrição do ramo)
    const gA = elemento("g", { class: "arestas" }, svg);
    nos.forEach((n) => {
      if (n.pai == null) return;
      const p = pos.get(n.pai), c = pos.get(n.id);
      const x1 = p.x + L / 2, y1 = p.y + A, x2 = c.x + L / 2, y2 = c.y;
      elemento("path", {
        d: `M${x1},${y1} C${x1},${y1 + GAP_Y / 2} ${x2},${y2 - GAP_Y / 2} ${x2},${y2}`,
        class: "aresta", fill: "none", stroke: "#b9b3c6", "stroke-width": 1.6,
      }, gA);
      const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2 + 4;
      const fundo = elemento("rect", { x: tx - 34, y: ty - 13, width: 68, height: 18, rx: 9, class: "ramo-fundo", fill: "#fff" }, gA);
      fundo.setAttribute("stroke", "#d6d3dc");
      texto(gA, tx, ty, n.ramo.replace("<=", "≤").replace(">=", "≥"), "ramo-texto", { "font-size": 11, fill: "#4b2a7b" });
    });

    // nós
    nos.forEach((n) => {
      const { x, y } = pos.get(n.id);
      const g = elemento("g", { class: `no tipo-${n.tipo}`, transform: `translate(${x},${y})` }, svg);
      elemento("title", {}, g).textContent = `Nó ${n.id}: ${n.decisao}`;
      elemento("rect", {
        width: L, height: A, rx: 10, fill: CORES[n.tipo] || "#fff",
        stroke: n.tipo === "otima" ? "#1f9d6b" : "#d6d3dc", "stroke-width": n.tipo === "otima" ? 2.5 : 1,
      }, g);
      texto(g, L / 2, 16, `Nó ${n.id} · ${ROTULO[n.tipo] || n.tipo}`, "no-titulo", { "font-size": 11, "font-weight": 700, fill: "#2a1446" });
      if (n.z != null) {
        texto(g, L / 2, 36, `Z = ${fmt(n.z)}`, "no-z", { "font-size": 14, "font-weight": 700, fill: "#2a1446" });
        texto(g, L / 2, 56, Object.entries(n.x).map(([k, v]) => `${k}=${fmt(v)}`).join("  "), "no-x", { "font-size": 11, fill: "#5d5a66" });
      } else {
        texto(g, L / 2, 44, n.tipo === "inviavel" ? "sem solução" : "—", "no-z", { "font-size": 13, fill: "#c43d4b" });
      }
    });
    container.appendChild(svg);
  }

  return { desenhar, layout };
})();

if (typeof module !== "undefined") module.exports = Arvore;
