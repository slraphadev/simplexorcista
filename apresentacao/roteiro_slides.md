# SimplexOrcista — Roteiro dos slides

Estrutura exigida pelo enunciado: Introdução · Objetivo · Materiais e metodologia ·
Análise de resultados · Conclusão · Referências.
DC02: três primeiras seções. **DC03: análise de resultados, conclusão e referências.**

Tempo sugerido: 12–15 min no total.

---

## 1. Capa
- **SimplexOrcista** — "Expulsando as soluções inviáveis, um pivô de cada vez."
- Disciplina, professor, integrantes, UNIMONTES, dezembro de 2026.
- Visual: fundo roxo-escuro (#2A1446) e logotipo com "Orcista" em lilás.

## 2. Introdução (≈2 min)
- **Programação Linear (PL):** otimizar (max/min) uma função linear sujeita a restrições lineares.
- **Motivação, o problema radioterápico** (Hillier & Lieberman): escolher as doses de dois
  feixes de radiação para minimizar a dose absorvida pela anatomia saudável, garantindo
  a dose no tumor e respeitando os limites nos tecidos críticos.
  - Min Z = 0,4x₁ + 0,5x₂
  - 0,3x₁ + 0,1x₂ ≤ 2,7 (área crítica) · 0,5x₁ + 0,5x₂ = 6 (tumor) · 0,6x₁ + 0,4x₂ ≥ 6 (centro do tumor)
- O problema tem os três tipos de restrição (≤, =, ≥), por isso exige **Big M** ou **Duas Fases**.
- Referência de software: **TORA**.

## 3. Objetivo (≈1 min)
- **Geral:** desenvolver um sistema web que resolva problemas de PL do tipo radioterápico pelo
  método **Simplex na forma tabular**.
- **Específicos:**
  - mostrar todas as iterações (variável que entra, variável que sai, razão mínima e pivô);
  - solução ótima **algébrica** (tabela) e **gráfica** (região viável + curvas de nível);
  - solução **inteira ótima** (Branch & Bound) e **inteira por arredondamento**;
  - bônus: solução inteira no gráfico, **tabela dual** e **soluções múltiplas**;
  - interface simples e bonita para o usuário.

## 4. Materiais (≈1,5 min)
| Camada | Tecnologia |
|---|---|
| Algoritmo / back-end | Python 3 + `fractions` (frações exatas) |
| API | Flask (REST/JSON) |
| Front-end | HTML5, CSS3, JavaScript |
| Gráficos | Plotly.js |
| Testes | pytest; SciPy usado **apenas** para conferir resultados |
| Design | Figma (wireframes → protótipo de média fidelidade) |
| Documentação | LaTeX, Git/GitHub |

## 5. Metodologia (≈3 min)
1. **Organização da equipe** como analistas de sistemas: back-end, front-end, visualização,
   design/apresentação, com datas de controle (22/09, 27/10, 24/11).
2. **Arquitetura:** navegador (telas) → API Flask → módulo Simplex → JSON com as iterações.
   *(diagrama de blocos neste slide)*
3. **Algoritmo:**
   - forma padrão: folga (≤), excesso + artificial (≥), artificial (=); b negativo é normalizado;
   - Big M com M **simbólico** (aM + b), sem usar um número "grande" que distorce as contas;
   - Duas Fases: Fase 1 minimiza a soma das artificiais; Fase 2 otimiza Z;
   - critérios: ótimo, ilimitado, inviável, solução múltipla; regra de Bland contra ciclagem;
   - Branch & Bound em profundidade sobre o mesmo Simplex.
4. **Método gráfico:** interseção das retas duas a duas → vértices viáveis → polígono;
   curvas de nível c·x = k; ótimo identificado nos vértices.
5. **Validação:** testes automatizados, comparação com o SciPy em centenas de modelos
   aleatórios e com o TORA no problema radioterápico.

## 6. Análise de resultados (≈4 min)

### 6.1 Problema radioterápico — solução algébrica (Tela 03)
- Big M e Duas Fases chegam ao mesmo ótimo em 3 pivoteamentos:
  **x₁ = 15/2 = 7,5; x₂ = 9/2 = 4,5; Z* = 21/4 = 5,25** (igual a Hillier & Lieberman e ao TORA).
- Print: tabela com a **coluna pivô (azul), linha pivô (amarelo-claro) e elemento pivô (laranja)**
  e o painel de operações de linha.

### 6.2 Solução gráfica (Tela 04)
- Print: região viável (segmento, por causa da restrição de igualdade), curvas de nível,
  vetor −∇Z e o ótimo (estrela) em (7,5; 4,5).
- Mensagem: "✓ Confere com o Simplex tabular".

### 6.3 Solução inteira (Tela 05 e gráfico) — *bônus: inteira no gráfico*
| Método | Ponto | Z |
|---|---|---|
| Relaxação linear (Simplex) | (7,5; 4,5) | 5,25 |
| Arredondamento ao mais próximo | (8; 5) | **inviável** (viola R1 e R2) |
| Melhor arredondamento viável | (7; 5) | 5,3 |
| Branch & Bound | (7; 5) | 5,3 |
- No gráfico só existem **2 pontos inteiros viáveis**: (6; 6) com Z = 5,4 e (7; 5) com Z = 5,3.
- Print da árvore do B&B (3 nós) e do gráfico com os pontos inteiros e os candidatos do arredondamento.
- Contraexemplo (max 5x₁ + 8x₂; x₁ + x₂ ≤ 6; 5x₁ + 9x₂ ≤ 45): arredondamento dá Z = 39,
  B&B dá Z = 40 → **arredondar nem sempre é ótimo**.

### 6.4 Dual (Tela 06) — *bônus: tabular dual*
- Dual do radioterápico: Max W = 2,7y₁ + 6y₂ + 6y₃, com y₁ ≤ 0, y₂ livre, y₃ ≥ 0.
- Resultado: **y* = (−0,5; 1,1; 0)** e **W* = 5,25 = Z*** (dualidade forte).
- Preços-sombra: R3 tem folga → y₃ = 0.

### 6.5 Solução múltipla (Tela 06 e gráfico) — *bônus: solução múltipla*
- Exemplo: Max Z = 2x₁ + 4x₂; x₁ + 2x₂ ≤ 5; x₁ + x₂ ≤ 4.
- Vértices ótimos A = (0; 2,5) e B = (3; 1), Z* = 10; x = λA + (1 − λ)B, 0 ≤ λ ≤ 1.
- No gráfico, a aresta ótima aparece em vermelho; na tabela, a não básica com coeficiente 0 na linha Z.

### 6.6 Validação
- **454 testes automatizados**: Simplex comparado com o SciPy em 150 modelos aleatórios,
  dualidade forte (Z* = W*) em outros 150, B&B em 6 combinações de opções comparado com o
  `scipy.milp` em 40 modelos inteiros.

## 7. Conclusão (≈1,5 min)
- Todas as funcionalidades obrigatórias foram implementadas: Simplex tabular (Big M e Duas Fases),
  solução inteira ótima (B&B) e por arredondamento, região viável, curvas de nível, ótimo gráfico e
  algébrico, interface web.
- Os três bônus também: **inteira no gráfico (+3), tabular dual (+4) e solução múltipla (+3)**.
- Aprendizados: frações exatas evitam erros de arredondamento nas tabelas; o M simbólico evita
  escolher um "M grande"; arredondar a relaxação pode dar solução inviável ou pior que o ótimo inteiro.
- Trabalhos futuros: análise de sensibilidade completa, exportar as tabelas em PDF, mais de 2
  variáveis no gráfico (3D).

## 8. Referências
- HILLIER, F. S.; LIEBERMAN, G. J. *Introdução à Pesquisa Operacional*. 9. ed. Porto Alegre: AMGH, 2013.
- TAHA, H. A. *Pesquisa Operacional*. 8. ed. São Paulo: Pearson, 2008 (software TORA).
- LACHTERMACHER, G. *Pesquisa Operacional na Tomada de Decisões*. 5. ed. Rio de Janeiro: LTC, 2016.
- Documentação: Flask, Plotly.js, Python `fractions`, SciPy (`linprog`, `milp`).

---

## Roteiro de fala (quem apresenta o quê)
| Seção | Apresentador(a) |
|---|---|
| Capa, Introdução, Objetivo | Sarah |
| Materiais, arquitetura e algoritmo | Raphael |
| Telas e interface (demonstração) | Pedro |
| Método gráfico | Victor |
| Resultados: Simplex e dual | Raphael |
| Resultados: telas 03, 05 e 06 | Pedro |
| Resultados: gráfico, inteiros e árvore | Victor |
| Conclusão e referências | Sarah |
| Teste ao vivo do professor | todos |
