// SimplexOrcista — geometria do método gráfico (modelos com 2 variáveis)
//
// Calcula os vértices da região de viabilidade intersectando as retas das
// restrições duas a duas (incluindo x1 >= 0 e x2 >= 0) e mantendo só os pontos
// que satisfazem todas as restrições. Regiões ilimitadas são recortadas por uma
// "caixa de visualização"; se o ótimo cair na borda da caixa, o problema é ilimitado.

const Geometria = (() => {
  const EPS = 1e-9;

  const num = (v) => (typeof v === "number" ? v : paraNumeroGeo(v));
  function paraNumeroGeo(txt) {
    const s = String(txt).trim().replace(",", ".");
    if (s.includes("/")) { const [a, b] = s.split("/").map(Number); return a / b; }
    return Number(s);
  }

  function tolerancia(r) {
    return 1e-7 * (1 + Math.abs(r.b) + Math.abs(r.a[0]) + Math.abs(r.a[1]));
  }

  function intersecao(r1, r2) {
    const det = r1.a[0] * r2.a[1] - r1.a[1] * r2.a[0];
    if (Math.abs(det) < EPS) return null;
    return [
      (r1.b * r2.a[1] - r1.a[1] * r2.b) / det,
      (r1.a[0] * r2.b - r1.b * r2.a[0]) / det,
    ];
  }

  function satisfaz(p, r) {
    const v = r.a[0] * p[0] + r.a[1] * p[1];
    const t = tolerancia(r);
    if (r.s === "<=") return v <= r.b + t;
    if (r.s === ">=") return v >= r.b - t;
    return Math.abs(v - r.b) <= t;
  }

  // segmento visível da reta a·p = b dentro da caixa [0, L[0]] x [0, L[1]]
  function recortarReta(a, b, L) {
    const pts = [];
    if (Math.abs(a[1]) > EPS) {
      pts.push([0, b / a[1]], [L[0], (b - a[0] * L[0]) / a[1]]);
    }
    if (Math.abs(a[0]) > EPS) {
      pts.push([b / a[0], 0], [(b - a[1] * L[1]) / a[0], L[1]]);
    }
    const tol = 1e-9 * (1 + L[0] + L[1]);
    const dentro = pts.filter((p) => p[0] >= -tol && p[0] <= L[0] + tol && p[1] >= -tol && p[1] <= L[1] + tol);
    let melhor = null, dmax = -1;
    for (let i = 0; i < dentro.length; i++) {
      for (let j = i + 1; j < dentro.length; j++) {
        const d = Math.hypot(dentro[i][0] - dentro[j][0], dentro[i][1] - dentro[j][1]);
        if (d > dmax) { dmax = d; melhor = [dentro[i], dentro[j]]; }
      }
    }
    return melhor || (dentro.length ? [dentro[0], dentro[0]] : null);
  }

  function ordenarPoligono(pts) {
    if (pts.length <= 2) return pts.slice();
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const ord = pts.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    // área nula => todos colineares: a "região" é um segmento (p.ex. restrição de igualdade)
    let area = 0;
    for (let i = 0; i < ord.length; i++) {
      const p = ord[i], q = ord[(i + 1) % ord.length];
      area += p[0] * q[1] - q[0] * p[1];
    }
    const escala = Math.max(1, ...pts.map((p) => Math.abs(p[0]) + Math.abs(p[1])));
    if (Math.abs(area) < 1e-9 * escala * escala) {
      let par = [pts[0], pts[0]], dmax = -1;
      for (const p of pts) for (const q of pts) {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d > dmax) { dmax = d; par = [p, q]; }
      }
      return par;
    }
    return ord;
  }

  function analisar(modelo) {
    if (modelo.c.length !== 2) throw new Error("O método gráfico exige exatamente 2 variáveis.");
    const c = modelo.c.map(num);
    const maximizar = modelo.objetivo !== "min";
    const restricoes = modelo.A.map((l, i) => ({
      a: l.map(num), s: modelo.sinais[i], b: num(modelo.b[i]), nome: `R${i + 1}`,
    }));
    const eixos = [
      { a: [1, 0], s: ">=", b: 0, nome: "x1 ≥ 0", eixo: true },
      { a: [0, 1], s: ">=", b: 0, nome: "x2 ≥ 0", eixo: true },
    ];

    // caixa de visualização: um pouco além de todas as interseções relevantes
    const base = restricoes.concat(eixos);
    let mx = 0, my = 0;
    for (let i = 0; i < base.length; i++) {
      for (let j = i + 1; j < base.length; j++) {
        const p = intersecao(base[i], base[j]);
        if (p && p[0] >= -EPS && p[1] >= -EPS && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
          mx = Math.max(mx, p[0]);
          my = Math.max(my, p[1]);
        }
      }
    }
    const L = [mx > 0 ? mx * 1.3 : 10, my > 0 ? my * 1.3 : 10];
    const caixa = [
      { a: [1, 0], s: "<=", b: L[0], caixa: true },
      { a: [0, 1], s: "<=", b: L[1], caixa: true },
    ];

    const todas = base.concat(caixa);
    const vertices = [];
    for (let i = 0; i < todas.length; i++) {
      for (let j = i + 1; j < todas.length; j++) {
        const p = intersecao(todas[i], todas[j]);
        if (!p || !todas.every((r) => satisfaz(p, r))) continue;
        const tol = 1e-7 * (1 + Math.abs(p[0]) + Math.abs(p[1]));
        if (!vertices.some((q) => Math.abs(q[0] - p[0]) < tol && Math.abs(q[1] - p[1]) < tol)) {
          vertices.push(p.map((v) => (Math.abs(v) < 1e-12 ? 0 : v)));
        }
      }
    }

    const res = { c, maximizar, restricoes, L, vertices: [], poligono: [], status: "inviavel" };
    if (!vertices.length) return res;

    const tolCaixa = (v, lim) => Math.abs(v - lim) < 1e-7 * (1 + lim);
    const info = vertices.map((p) => ({
      p,
      z: c[0] * p[0] + c[1] * p[1],
      naCaixa: tolCaixa(p[0], L[0]) || tolCaixa(p[1], L[1]),
    }));
    const zs = info.map((v) => v.z);
    const zBest = maximizar ? Math.max(...zs) : Math.min(...zs);
    const tolZ = 1e-7 * (1 + Math.abs(zBest));
    const otimos = info.filter((v) => Math.abs(v.z - zBest) <= tolZ);

    res.poligono = ordenarPoligono(vertices);
    res.vertices = info.filter((v) => !v.naCaixa);
    res.limitada = !info.some((v) => v.naCaixa);
    if (otimos.every((v) => v.naCaixa)) {
      res.status = "ilimitada";
    } else {
      res.status = "otima";
      res.zOtimo = zBest;
      res.otimos = otimos.filter((v) => !v.naCaixa);
      // dois vértices ótimos (ou um vértice e um raio infinito) => soluções múltiplas
      res.multipla = otimos.length >= 2;
    }
    res.zMin = Math.min(...zs);
    res.zMax = Math.max(...zs);

    // área exibida: enquadra a região viável (com folga); se ela for ilimitada, usa a caixa toda
    if (res.limitada) {
      const vx = Math.max(...vertices.map((p) => p[0]));
      const vy = Math.max(...vertices.map((p) => p[1]));
      const lado = Math.max(vx, vy, 1);
      res.Lvis = [Math.max(vx * 1.5, lado * 0.4), Math.max(vy * 1.5, lado * 0.4)];
    } else {
      res.Lvis = L.slice();
    }
    // faixa de Z nos cantos da área exibida (para espalhar as curvas de nível)
    const cantos = [[0, 0], [res.Lvis[0], 0], [0, res.Lvis[1]], res.Lvis];
    const zc = cantos.map((p) => c[0] * p[0] + c[1] * p[1]);
    res.zVisMin = Math.min(...zc);
    res.zVisMax = Math.max(...zc);
    return res;
  }

  // Pontos inteiros viáveis dentro da área exibida (método gráfico da solução inteira).
  // Varre a malha 0..floor(L) em x1 e x2; acima de `limite` pontos devolve null.
  function inteiros(res, limite = 20000) {
    if (res.status !== "otima" || !res.limitada) return null;
    const mx = Math.floor(Math.max(...res.poligono.map((p) => p[0])) + 1e-9);
    const my = Math.floor(Math.max(...res.poligono.map((p) => p[1])) + 1e-9);
    if ((mx + 1) * (my + 1) > limite) return null;
    const pontos = [];
    for (let i = 0; i <= mx; i++) {
      for (let j = 0; j <= my; j++) {
        if (res.restricoes.every((r) => satisfaz([i, j], r))) {
          pontos.push({ p: [i, j], z: res.c[0] * i + res.c[1] * j });
        }
      }
    }
    if (!pontos.length) return { pontos, otimos: [], zOtimo: null };
    const zs = pontos.map((q) => q.z);
    const zOtimo = res.maximizar ? Math.max(...zs) : Math.min(...zs);
    const tol = 1e-7 * (1 + Math.abs(zOtimo));
    return { pontos, otimos: pontos.filter((q) => Math.abs(q.z - zOtimo) <= tol), zOtimo };
  }

  return { analisar, recortarReta, intersecao, satisfaz, inteiros };
})();

if (typeof module !== "undefined") module.exports = Geometria;
