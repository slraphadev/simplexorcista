// SimplexOrcista — Tela 03: tabela Simplex iteração por iteração

const $ = (id) => document.getElementById(id);
let its = [];
let atual = 0;
let res;

function desenharPasso() {
  const it = its[atual];
  const decimal = $("op-decimal").checked;
  $("tabela").innerHTML = UI.tabelaSimplex(it, { decimal });
  $("titulo-passo").textContent = `${UI.rotuloIteracao(it)} (${atual + 1} de ${its.length})`;
  $("mensagem").textContent = it.mensagem;
  const ops = UI.operacoes(it);
  $("bloco-ops").hidden = !ops.length;
  $("ops").innerHTML = ops.map((o) => `<li>${o}</li>`).join("");
  $("lista").value = String(atual);
  $("ant").disabled = atual === 0;
  $("prox").disabled = atual === its.length - 1;
  $("bloco-solucao").hidden = atual !== its.length - 1 || !res.solucao;
}

function desenharTodas() {
  const decimal = $("op-decimal").checked;
  $("todas").innerHTML = its.map((it) => `
    <section class="cartao">
      <h3>${UI.rotuloIteracao(it)}</h3>
      <div class="rolagem"><table class="simplex">${UI.tabelaSimplex(it, { decimal })}</table></div>
      <p class="mensagem-iter">${it.mensagem}</p>
    </section>`).join("");
}

function mostrarSolucao() {
  if (!res.solucao) return;
  const s = res.solucao;
  const basicas = s.base.map((v) => `${v} = ${s.todas[v]}`).join(", ");
  const nao = Object.keys(s.todas).filter((v) => !s.base.includes(v)).join(", ");
  $("solucao").innerHTML = `
    <div class="kpi"><span>Z*</span><strong>${s.z}</strong><small>≈ ${UI.dec(s.z)}</small></div>
    <p><b>Solução:</b> ${UI.pares(s.x)}</p>
    <p><b>Básicas:</b> ${basicas}</p>
    <p><b>Não básicas (= 0):</b> ${nao || "—"}</p>
    <p class="sub" style="margin-top:0">Todos os coeficientes da linha Z ${res.objetivo === "max" ? "são ≥ 0" : "são ≤ 0"}: nenhuma variável melhora Z.</p>` +
    (res.multiplas_solucoes
      ? `<p><span class="selo aviso">Solução múltipla</span> ${res.candidatas_entrada_multipla.join(", ")} tem coeficiente 0 na linha Z.
         <a href="dual.html#multipla">Ver soluções alternativas →</a></p>` : "");
}

function ir(i) {
  atual = Math.max(0, Math.min(its.length - 1, i));
  desenharPasso();
}

(async function iniciar() {
  navegacao("tabela.html");
  try {
    const { modelo, r } = await carregarResolucao();
    res = r;
    its = r.iteracoes;
    $("modelo").textContent = UI.textoModelo(modelo);
    const selo = $("selo-status");
    selo.className = "selo " + (r.status === "otima" ? "ok" : "ruim");
    selo.textContent = { otima: "Solução ótima", ilimitada: "Ilimitado", inviavel: "Inviável" }[r.status];
    $("info").textContent = `${r.metodo === "bigm" ? "Big M" : "Duas Fases"} · ${r.n_iteracoes} pivoteamento(s) · ${its.length} tabela(s). ${r.mensagem}`;
    $("lista").innerHTML = its.map((it, i) => `<option value="${i}">${UI.rotuloIteracao(it)}${it.entra ? ` — entra ${it.entra}${it.sai ? ", sai " + it.sai : ""}` : " — final"}</option>`).join("");
    $("conteudo").hidden = false;
    mostrarSolucao();
    ir(0);
  } catch (e) {
    $("erros").textContent = e.message;
    return;
  }

  $("ant").addEventListener("click", () => ir(atual - 1));
  $("prox").addEventListener("click", () => ir(atual + 1));
  $("lista").addEventListener("change", (e) => ir(Number(e.target.value)));
  $("op-decimal").addEventListener("change", () => { desenharPasso(); if (!$("todas").hidden) desenharTodas(); });
  $("op-todas").addEventListener("change", (e) => {
    $("todas").hidden = !e.target.checked;
    if (e.target.checked) { desenharTodas(); $("todas").scrollIntoView({ behavior: "smooth" }); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, select")) return;
    if (e.key === "ArrowRight") ir(atual + 1);
    if (e.key === "ArrowLeft") ir(atual - 1);
  });
})();
