// SimplexOrcista — Tela 05: solução inteira (Branch & Bound e arredondamento)

const $ = (id) => document.getElementById(id);
const modelo = Armazem.lerModelo() || EXEMPLO_RADIOTERAPICO;
const NOME_TIPO = {
  otima: "ótimo inteiro", inteira: "inteira", inteira_superada: "inteira (superada)",
  ramificado: "ramificado", inviavel: "inviável", limite: "podado por limite", ilimitado: "ilimitado",
};

function cartao(titulo, valor, detalhe, classe = "") {
  return `<div class="kpi ${classe}"><span>${titulo}</span><strong>${valor}</strong><small>${detalhe}</small></div>`;
}

function mostrar(ri) {
  const a = ri.arredondamento;
  const rel = a.relaxacao;
  $("resumo").innerHTML =
    cartao("Relaxação linear (Simplex)", rel ? `Z = ${UI.dec(rel.z)}` : "—", rel ? UI.pares(rel.x) : a.mensagem) +
    cartao("Ótimo inteiro (Branch & Bound)", ri.solucao ? `Z = ${UI.dec(ri.solucao.z)}` : "sem solução",
      ri.solucao ? `${UI.pares(ri.solucao.x)} · ${ri.n_nos} nós` : `${ri.n_nos} nós explorados`, "destaque") +
    cartao("Melhor arredondamento viável", a.melhor ? `Z = ${UI.dec(a.melhor.z)}` : "nenhum",
      a.melhor ? UI.pares(a.melhor.x) : "todos os arredondamentos violam alguma restrição");

  $("comparacao").textContent = ri.comparacao ? ri.comparacao.texto
    : (ri.solucao ? "Nenhum arredondamento é viável: só o Branch & Bound encontrou a solução inteira." : a.mensagem);

  $("msg-arred").textContent = a.mensagem;
  $("candidatos").innerHTML = "<tr><th>Candidato</th><th>Ponto</th><th>Z</th><th>Situação</th></tr>" +
    a.candidatos.map((c) => {
      const melhor = a.melhor && c.tipo === a.melhor.tipo;
      return `<tr class="${melhor ? "otimo" : ""}"><td style="text-align:left">${c.tipo}</td><td>${UI.pares(c.x)}</td>
        <td>${UI.dec(c.z)}</td><td style="text-align:left">${c.viavel
          ? `<span class="selo ok">viável</span>${melhor ? ' <span class="selo aviso">melhor</span>' : ""}`
          : `<span class="selo ruim">viola ${c.violadas.join(", ")}</span>`}</td></tr>`;
    }).join("");

  const nomes = { profundidade: "profundidade", largura: "largura", melhor_limite: "melhor limite" };
  $("info-arvore").textContent = `· ${ri.n_nos} nós · busca em ${nomes[ri.estrategia]}`;
  if (typeof Arvore !== "undefined") {
    Arvore.desenhar($("arvore"), ri.nos, { maximizar: modelo.objetivo !== "min" });
  } else {
    $("arvore").innerHTML = '<p class="sub">Desenho da árvore indisponível.</p>';
  }
  $("nos").innerHTML = "<tr><th>Nó</th><th>Pai</th><th>Restrições adicionadas</th><th>Solução</th><th>Z</th><th>Decisão</th></tr>" +
    ri.nos.map((n) => `<tr class="${n.tipo === "otima" ? "otimo" : ""}"><td>${n.id}</td><td>${n.pai ?? "—"}</td>
      <td style="text-align:left">${n.restricoes.join(", ") || "relaxação linear"}</td>
      <td>${n.x ? UI.pares(n.x) : "—"}</td><td>${n.z ? UI.dec(n.z) : "—"}</td>
      <td style="text-align:left">${n.decisao} <small class="sub">(${NOME_TIPO[n.tipo] || n.tipo})</small></td></tr>`).join("");

  $("link-grafico").hidden = modelo.c.length !== 2;
  $("conteudo").hidden = false;
}

async function calcular() {
  const btn = $("btn-calcular");
  btn.disabled = true;
  btn.textContent = "Calculando…";
  $("erros").textContent = "";
  try {
    const opcoes_bb = { estrategia: $("estrategia").value, selecao: $("selecao").value };
    const ri = await chamarApi("/api/inteira", { ...modelo, opcoes_bb });
    sessionStorage.setItem("so_inteira", JSON.stringify({ chave: chaveModelo(modelo), ri }));
    mostrar(ri);
  } catch (e) {
    $("erros").textContent = e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = "Recalcular ▶";
  }
}

navegacao("inteiras.html");
$("info").textContent = `${UI.textoModelo(modelo).split("\n")[0]} · todas as variáveis inteiras`;
$("btn-calcular").addEventListener("click", calcular);
calcular();
