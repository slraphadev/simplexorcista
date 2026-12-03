// SimplexOrcista — Tela 06: forma dual tabular e geração das soluções múltiplas

const $ = (id) => document.getElementById(id);
const SINAL_VAR = { ">=0": "≥ 0", "<=0": "≤ 0", livre: "livre" };
const EXEMPLO_MULTIPLA = {
  nome: "Exemplo com soluções múltiplas", objetivo: "max", c: ["2", "4"],
  A: [["1", "2"], ["1", "1"]], sinais: ["<=", "<="], b: ["5", "4"],
  nomes: ["x1", "x2"], metodo: "duas_fases", opcoes: { inteira: false, dual: true, multipla: true },
};

// ------------------------------------------------------------------ dual
function mostrarDual(d, modelo) {
  const md = d.modelo_dual;
  $("primal-txt").textContent = UI.textoModelo(modelo) + "\n  " +
    modelo.c.map((_, j) => `x${j + 1}`).join(", ") + " ≥ 0";
  $("dual-txt").textContent = UI.textoModelo(md, "W") + "\n  " +
    md.nomes.map((y, i) => `${y} ${SINAL_VAR[md.sinal_var[i]]}`).join(", ");

  const selo = $("selo-dual");
  selo.className = "selo " + (d.dualidade_forte ? "ok" : "aviso");
  selo.textContent = d.dualidade_forte ? `Z* = W* = ${UI.dec(d.w)}` : d.status;

  $("dual-sol").innerHTML = d.y
    ? `<div class="kpi"><span>W*</span><strong>${d.w}</strong><small>≈ ${UI.dec(d.w)}</small></div>
       <p><b>y* =</b> ${UI.pares(d.y)}</p><p class="mensagem-iter">${d.mensagem}</p>`
    : `<p class="mensagem-iter">${d.mensagem}</p>`;

  $("precos").innerHTML = d.precos_sombra
    ? "<tr><th>Restrição</th><th>y</th><th style='text-align:left'>Interpretação</th></tr>" +
      d.precos_sombra.map((p) => `<tr><td>${p.restricao}</td><td>${p.y}</td><td style="text-align:left">${p.interpretacao}</td></tr>`).join("")
    : "<tr><td>—</td></tr>";

  $("bloco-subst").hidden = !d.substituicoes.length;
  $("subst").innerHTML = d.substituicoes.map((s) => `<li>${s}</li>`).join("");

  const its = d.resolucao.iteracoes;
  $("info-dual").textContent = `· ${d.resolucao.n_iteracoes} pivoteamento(s)`;
  $("d-lista").innerHTML = its.map((it, i) => `<option value="${i}">${UI.rotuloIteracao(it)}</option>`).join("");
  let i = its.length - 1;
  const ir = (k) => {
    i = Math.max(0, Math.min(its.length - 1, k));
    $("d-lista").value = String(i);
    $("d-tabela").innerHTML = UI.tabelaSimplex(its[i]);
    $("d-msg").textContent = its[i].mensagem;
    $("d-ant").disabled = i === 0;
    $("d-prox").disabled = i === its.length - 1;
  };
  $("d-ant").onclick = () => ir(i - 1);
  $("d-prox").onclick = () => ir(i + 1);
  $("d-lista").onchange = (e) => ir(Number(e.target.value));
  ir(i);
  $("dual").hidden = false;
}

// -------------------------------------------------------------- múltipla
function mostrarMultipla(r) {
  $("multipla").hidden = false;
  const alt = r.alternativas;
  const selo = $("selo-mult");
  if (!alt || !alt.confirmada) {
    selo.className = "selo ok";
    selo.textContent = r.status === "otima" ? "Solução ótima única" : "Sem solução ótima";
    $("msg-unica").textContent = r.status !== "otima" ? r.mensagem
      : alt ? "Há não básica com coeficiente 0 na linha Z, mas o pivô é degenerado: o ponto ótimo é o mesmo."
        : "Nenhuma variável não básica tem coeficiente 0 na linha Z ótima, portanto a solução ótima é única.";
    $("sem-multipla").hidden = false;
    return;
  }
  selo.className = "selo aviso";
  selo.textContent = `${alt.vertices.length} vértice(s) ótimo(s)${alt.raio ? " + raio" : ""}`;
  $("com-multipla").hidden = false;

  const nomes = Object.keys(alt.vertices[0].x);
  $("vertices").innerHTML = `<tr><th>Ponto</th>${nomes.map((n) => `<th>${n}</th>`).join("")}<th>Z</th><th>Base</th></tr>` +
    alt.vertices.map((v) => `<tr><td class="base">${v.rotulo}</td>${nomes.map((n) => `<td>${v.x[n]}</td>`).join("")}
      <td>${r.solucao.z}</td><td>${v.base.join(", ")}</td></tr>`).join("") +
    (alt.raio ? `<tr><td class="base">d</td>${nomes.map((n) => `<td>${alt.raio.direcao[n]}</td>`).join("")}<td colspan="2" style="text-align:left">direção do raio ótimo</td></tr>` : "");
  $("combinacao").textContent = alt.combinacao;

  // λ: combinação de A e B (ou A + t·d quando só há raio)
  const A = alt.vertices[0].x_decimal;
  const B = alt.vertices[1] ? alt.vertices[1].x_decimal : null;
  const d = alt.raio ? Object.fromEntries(nomes.map((n) => [n, paraNumero(alt.raio.direcao[n])])) : null;
  const lam = $("lambda");
  if (!B) { lam.max = 5; lam.step = 0.05; lam.value = 1; }
  const atualizar = () => {
    const t = Number(lam.value);
    const p = Object.fromEntries(nomes.map((n) => [n, B ? t * A[n] + (1 - t) * B[n] : A[n] + t * d[n]]));
    $("lambda-rot").textContent = B ? `λ = ${UI.dec(t)}` : `t = ${UI.dec(t)}`;
    $("lambda-x").textContent = nomes.map((n) => `${n} = ${UI.dec(p[n])}`).join(", ");
    $("lambda-z").textContent = `Z = ${UI.dec(r.solucao.z)} (o mesmo valor ótimo)`;
  };
  lam.oninput = atualizar;
  atualizar();

  const outros = alt.vertices.filter((v) => v.pivo);
  $("alt-lista").innerHTML = outros.map((v, k) => `<option value="${k}">Vértice ${v.rotulo}: entra ${v.pivo.entra}, sai ${v.pivo.sai}</option>`).join("");
  const verAlt = (k) => {
    const v = outros[k];
    if (!v) { $("alt-msg").textContent = "A solução alternativa está num raio (nenhum elemento positivo na coluna)."; return; }
    $("alt-msg").textContent = `${v.pivo.entra} tem coeficiente 0 na linha Z: ao entrar na base, Z não muda e chegamos ao vértice ${v.rotulo}.`;
    $("alt-pivo").innerHTML = UI.tabelaSimplex(v.pivo);
    $("alt-tabela").innerHTML = UI.tabelaSimplex(v.tabela, { razoes: false });
  };
  $("alt-lista").onchange = (e) => verAlt(Number(e.target.value));
  verAlt(0);
}

(async function iniciar() {
  navegacao("dual.html");
  $("btn-exemplo-mult").addEventListener("click", () => {
    Armazem.salvarModelo(EXEMPLO_MULTIPLA);
    location.hash = "#multipla";
    location.reload();
  });
  try {
    const { modelo, r } = await carregarResolucao();
    const d = await chamarApi("/api/dual", modelo);
    mostrarDual(d, modelo);
    mostrarMultipla(r);
    if (location.hash === "#multipla") $("multipla").scrollIntoView();
  } catch (e) {
    $("erros").textContent = e.message;
  }
})();
