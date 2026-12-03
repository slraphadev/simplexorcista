# SimplexOrcista — Estrutura inicial dos slides (DC02)

Estrutura exigida pelo enunciado: Introdução · Objetivo · Materiais e metodologia ·
Análise de resultados · Conclusão · Referências.
Nesta data de controle ficam prontas as **três primeiras seções**; resultados e
conclusão entram na DC03, quando o sistema estiver completo.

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

## 6. Análise de resultados *(DC03)*
- Prints das telas, tabelas iteração por iteração, gráficos, solução inteira, dual.
- Radioterápico: x₁ = 7,5; x₂ = 4,5; Z* = 5,25 (igual ao livro e ao TORA).
- Solução inteira: x₁ = 7; x₂ = 5; Z = 5,3.

## 7. Conclusão *(DC03)*

## 8. Referências
- HILLIER, F. S.; LIEBERMAN, G. J. *Introdução à Pesquisa Operacional*. 9. ed. Porto Alegre: AMGH, 2013.
- TAHA, H. A. *Pesquisa Operacional*. 8. ed. São Paulo: Pearson, 2008 (software TORA).
- Documentação: Flask, Plotly.js, Python `fractions`.

---

## Roteiro de fala (quem apresenta o quê)
| Seção | Apresentador(a) |
|---|---|
| Capa, Introdução, Objetivo | Sarah |
| Materiais, arquitetura e algoritmo | Raphael |
| Telas e interface (demonstração) | Pedro |
| Método gráfico | Victor |
| Resultados, conclusão e teste ao vivo do professor | todos |
