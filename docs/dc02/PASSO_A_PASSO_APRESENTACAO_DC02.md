# SimplexOrcista: passo a passo da apresentação da DC02

Objetivo: mostrar ao professor a evolução do projeto desde a DC01, com **cada integrante
apresentando a própria parte**. A avaliação é individual: área sem evolução leva zero
naquela data.

---

## 1. Antes da apresentação (responsável: Raphael)

### 1.1 Ligar o sistema
No computador que vai ser usado, abra um terminal na pasta `DC02`:

```bash
cd "Pesquisa Operacional - Trabalho Final/DC02"

# só na primeira vez nesse computador:
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt

# para ligar:
.venv/bin/python backend/app.py
```

Deixe esse terminal aberto. O sistema fica em **http://127.0.0.1:5000**.
No Windows, troque `.venv/bin/` por `.venv\Scripts\`.

### 1.2 Abas que precisam estar abertas
1. **Sistema:** http://127.0.0.1:5000
2. **Figma, página "Média fidelidade":**
   https://www.figma.com/design/If3VQSUqfkCOEkjFP9mk6y?node-id=13-2
   (as páginas "Wireframes" e "Componentes" ficam no menu lateral, em *Pages*)
3. **Um segundo terminal** na pasta `DC02`, pronto para os testes:
   ```bash
   .venv/bin/python -m pytest backend/tests -q
   ```
4. **O PDF do relatório** (`dc02_simplexorcista.pdf`), para mostrar a tabela de metas.

### 1.3 Checklist rápido
- [ ] Internet funcionando: o gráfico usa o Plotly.js pela internet.
- [ ] Testar uma vez: Exemplo radioterápico → Resolver → Ver solução gráfica.
- [ ] Zoom do navegador em 100% (Ctrl+0) e janela maximizada.
- [ ] Figma aberto numa conta com acesso ao arquivo.
- [ ] Cada integrante leu a seção dele no item 4 (perguntas prováveis).

---

## 2. Roteiro da apresentação (~10 minutos)

### Raphael: abertura (1 min)
- "Na DC01 apresentamos nome, tecnologias, divisão de tarefas e wireframes, e
  definimos metas para cada um. Hoje mostramos que todas foram cumpridas."
- Mostrar no PDF a **tabela 1 (Metas da DC01 × situação na DC02)**.

### Raphael: algoritmo e back-end (2–3 min)
1. No sistema: **Exemplo radioterápico → Resolver**.
2. Mostrar o resultado: x1 = 15/2 (7,5), x2 = 9/2 (4,5), **Z\* = 21/4 (5,25)**,
   igual ao livro do Hillier.
3. Explicar a tabela final: Big M com **M simbólico** (aparece "−M + 11/10"),
   frações exatas, 3 pivoteamentos.
4. Trocar para **Duas Fases** e resolver de novo: mesmo resultado.
5. Mostrar a **solução inteira (Branch & Bound)**: x1 = 7, x2 = 5, Z = 5,3. Abrir
   "Ver nós do Branch & Bound" (3 nós: raiz, x1 ≤ 7 incumbente, x1 ≥ 8 inviável).
6. No terminal, rodar os testes: **170 passed**. Explicar que 150 deles são modelos
   aleatórios conferidos com o SciPy, usado só para conferir e não para resolver.

### Pedro: telas 01 e 02 (2 min)
1. Mostrar a **tela inicial** e as três opções (novo, exemplo, abrir .json).
2. Na tela de modelo, mostrar a **grade dinâmica**: mudar o nº de variáveis para 3 e
   voltar para 2.
3. **Validação:** digitar `abc` em um coeficiente e `1/0` em outro, clicar
   Resolver, e mostrar os campos em vermelho com as mensagens. Depois corrigir.
4. Mostrar que aceita **vírgula, ponto e fração** (`0,3`, `0.3`, `3/10`).
5. Mostrar a **pré-visualização** e o botão **Salvar .json**.
6. Resolver e mostrar que o resultado veio da API.

### Victor: solução gráfica (2 min)
1. Clicar em **Ver solução gráfica** (com o radioterápico).
2. Mostrar: região viável (é um **segmento**, por causa da restrição de igualdade),
   retas das restrições, curvas de nível e ótimo em (7,5; 4,5).
3. Arrastar o **controle da curva de nível móvel** até encostar no ótimo.
4. Mostrar o selo **"Confere com o Simplex tabular"** e a tabela de vértices.
5. **Solução múltipla:** voltar em Modelo e digitar Max Z = 3x1 + 2x2 com
   x1 ≤ 4; 2x2 ≤ 12; 3x1 + 2x2 ≤ 18. Resolver, abrir o gráfico e mostrar a
   **aresta ótima** entre (2; 6) e (4; 3).
6. Citar a validação: 402 modelos aleatórios, gráfico e Simplex batem em todos.

### Sarah: design e apresentação (2 min)
1. No Figma, página **Wireframes**: "é o que entregamos na DC01".
2. Página **Média fidelidade**: as 6 telas com a identidade visual.
3. Página **Componentes**: Botão, Aba, Selo, Campo, Barra superior, com variantes.
4. Mostrar as **variáveis** (ícone de variáveis no painel direito) e os
   **estilos de texto**, e explicar que os mesmos valores estão no CSS do sistema.
5. Rodar o **protótipo** (botão ▶ no canto superior direito), clicando nas abas.
6. Mostrar `apresentacao/roteiro_slides.md`: introdução, objetivo, materiais e
   metodologia já escritos; resultados e conclusão ficam para a DC03.

### Raphael: fechamento (1 min)
- Mostrar no PDF a seção **"Próximos passos até a DC03 (24/11)"** e ler a meta de
  cada um.
- "Ficamos à disposição para perguntas."

---

## 3. Se algo der errado (plano B)

| Problema | O que fazer |
|---|---|
| "Não foi possível falar com a API" | O terminal do `app.py` foi fechado. Rode de novo o comando do item 1.1. |
| Gráfico não aparece | Sem internet (Plotly). Mostre os prints do relatório (figuras 5 e 6). |
| Porta 5000 ocupada | Feche o outro programa ou, dentro da pasta `backend`, rode `../.venv/bin/python -m flask --app app run --port 5001` e abra http://127.0.0.1:5001 |
| Figma não abre | Use as figuras do relatório (seção 6). |
| Qualquer outra falha | Siga com o PDF do relatório: tem prints de tudo. |

---

## 4. Perguntas prováveis (cada um estuda as suas)

### Raphael
- **Por que o M é "simbólico"?** Cada coeficiente da linha Z é guardado como aM + b.
  Comparamos primeiro o coeficiente de M e depois a constante. Usar um número grande
  no lugar de M (ex.: 1.000.000) gera erro numérico e uma tabela diferente da dos livros.
- **Qual a diferença entre Big M e Duas Fases?** O Big M penaliza as artificiais na
  própria função objetivo. Nas Duas Fases, a Fase 1 minimiza a soma das artificiais
  para achar uma base viável, e a Fase 2 otimiza Z a partir dela.
- **Como detecta inviável?** Se alguma artificial termina na base com valor positivo
  (Big M), ou se a soma das artificiais na Fase 1 fica maior que zero.
- **Como detecta ilimitado?** A variável que deveria entrar não tem nenhum elemento
  positivo na coluna, então o teste da razão não tem candidato.
- **Como detecta solução múltipla?** Na tabela ótima, uma variável não básica tem
  coeficiente zero na linha Z.
- **O que é a regra de Bland?** Para evitar ciclagem em problemas degenerados: se uma
  base se repete, passa a escolher sempre a variável de menor índice.
- **Como funciona o Branch & Bound?** Resolve a relaxação linear; se alguma variável
  é fracionária, cria dois subproblemas (x ≤ piso e x ≥ teto). Poda por
  inviabilidade e quando o nó não pode superar a melhor solução inteira já encontrada.
- **Por que frações?** Para a tabela ficar exata e igual à resolução à mão
  (15/2 em vez de 7,4999…).

### Pedro
- **Como o front conversa com o back?** O JavaScript monta um JSON com objetivo, c, A,
  sinais, b e método, e faz um `fetch` POST para `/api/resolver`. A resposta volta em JSON.
- **Como funciona a validação?** Cada campo passa por `paraNumero()`, que aceita
  inteiro, decimal com vírgula ou ponto e fração. O que falha fica com a classe `erro`
  e vira uma mensagem. O back-end valida de novo e devolve erro 400 se algo passar.
- **Como a grade muda de tamanho?** `montarGrade(n, m)` redesenha a tabela de
  coeficientes e mantém os valores que já estavam digitados.
- **Onde o modelo fica guardado entre as telas?** No `sessionStorage` do navegador.

### Victor
- **Como vocês acham a região viável?** Interseção das retas das restrições duas a
  duas (incluindo os eixos). Ficam os pontos que satisfazem todas as restrições; esses
  são os vértices, ordenados pelo ângulo em torno do centro para formar o polígono.
- **E se a região for ilimitada?** Recortamos com uma "caixa de visualização". Se o
  melhor ponto cair na borda da caixa, o problema é ilimitado.
- **Como identifica o ótimo graficamente?** Avalia Z em cada vértice; o melhor é o
  ótimo. Pelo teorema fundamental da PL, o ótimo está num vértice.
- **O que são as curvas de nível?** Retas c1x1 + c2x2 = k. Movendo k na direção do
  gradiente, a última curva que toca a região dá o ótimo.
- **Por que no radioterápico a região é um segmento?** A restrição
  0,5x1 + 0,5x2 = 6 é de igualdade: os pontos viáveis ficam sobre essa reta.

### Sarah
- **O que muda da baixa para a média fidelidade?** Saem os cinzas e entram as cores,
  a tipografia e os componentes reais, mantendo a mesma estrutura das telas.
- **O que são variáveis no Figma?** Valores nomeados (ex.: `cor/fundo/primario`).
  Se mudar o valor, muda em todas as telas. Os nomes batem com as variáveis CSS do sistema.
- **Por que componentes?** O botão é desenhado uma vez e reutilizado. Uma mudança
  no componente atualiza todas as telas.
- **O que falta nos slides?** Análise de resultados e conclusão, que dependem do
  sistema completo (DC03).

---

## 5. Entrega no Classroom ("Documentos Data Controle 02")

Basta **um integrante** enviar:

1. **Relatório em PDF.** Para gerar:
   1. Em https://www.overleaf.com, abrir o projeto da DC01 (ou criar um projeto novo).
   2. Enviar `DC02/dc02_simplexorcista.tex` e a pasta `DC02/figuras/` inteira
      (*Upload* → selecionar os arquivos; as figuras precisam ficar numa pasta `figuras`).
   3. Definir `dc02_simplexorcista.tex` como documento principal e clicar em *Recompile*.
   4. Baixar o PDF.
2. **Código do sistema:** o arquivo `entrega_DC02_SimplexOrcista.zip`, que já está pronto
   na pasta "Pesquisa Operacional - Trabalho Final" (sem a `.venv`). Ele inclui o código,
   os testes, as figuras, o `.tex` e este passo a passo.
3. **Link do Figma:** https://www.figma.com/design/If3VQSUqfkCOEkjFP9mk6y
   Confira em *Share* se o professor tem acesso ("Anyone with the link can view").
4. Opcional: um vídeo curto (1–2 min) do sistema rodando, como garantia.

---

## 6. Depois da apresentação

- Anotar o que o professor comentar e repassar ao grupo.
- Metas para a **DC03 (24/11/2026)**, que é o último controle antes das apresentações:
  - **Raphael:** arredondamento, tabela dual (preços-sombra, Z\* = W\*), geração das
    soluções múltiplas, novas rotas da API e testes.
  - **Pedro:** tela 03 (iteração por iteração, com destaque do pivô) e telas 05 e 06
    ligadas à API.
  - **Victor:** pontos inteiros no gráfico (bônus +3), árvore do B&B e gráfico da
    solução múltipla com o controle de λ.
  - **Sarah:** revisão do Figma, slides completos (resultados, conclusão, referências)
    e ensaio da apresentação.
