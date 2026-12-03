# SimplexOrcista

Resolvedor de Programação Linear pelo **Método Simplex Tabular** (Big M e Duas Fases), com
solução gráfica, solução inteira (Branch & Bound e arredondamento), forma dual e soluções múltiplas.

Projeto Final da disciplina de Pesquisa Operacional (Atividade Avaliativa 05) —
Prof. Lenir de Abreu Júnior.

## Equipe

| Integrante | Área de responsabilidade | Partes do sistema correspondentes |
|---|---|---|
| Raphael Sales Lopes *(responsável)* | Back-end / algoritmo; coordenação e documentação | `backend/`, `docs/` |
| Pedro Henrique Soares Veloso | Front-end | telas 01, 02, 03, 05 e 06 (`frontend/*.html`, `comum.js`, `modelo.js`, `tabela.js`, `inteiras.js`, `dual.js`) |
| Victor Pereira Galiza | Visualização | tela 04 e árvore do B&B (`grafico.html`, `geometria.js`, `grafico.js`, `arvore.js`) |
| Sarah Ribeiro Pereira | Design / apresentação | Figma, identidade visual (`frontend/css/`) e slides (`apresentacao/`) |

Figma: https://www.figma.com/design/If3VQSUqfkCOEkjFP9mk6y

## Funcionalidades

- **Simplex tabular** para max/min com restrições ≤, = e ≥, por **Big M** (M simbólico) ou
  **Duas Fases**, com frações exatas e todas as iterações (entra, sai, razões, pivô, operações de linha).
- Detecção de solução **ilimitada**, **inviável** e **múltipla**; regra de Bland contra ciclagem.
- **Soluções múltiplas**: vértices ótimos alternativos, raio ótimo e combinação convexa x = λA + (1 − λ)B.
- **Forma dual** resolvida pelo Simplex tabular, com y*, W* e preços-sombra.
- **Solução inteira** por Branch & Bound (profundidade, largura ou melhor limite) e por
  **arredondamento**, com a árvore do B&B.
- **Método gráfico** (2 variáveis): região viável, retas, curvas de nível, ótimo gráfico, pontos
  inteiros viáveis, ótimo inteiro e candidatos do arredondamento.

## Telas

| Tela | Arquivo | Conteúdo |
|---|---|---|
| 01 | `index.html` | Início: novo problema, exemplo radioterápico, abrir modelo salvo |
| 02 | `modelo.html` | Entrada e validação do modelo, resultado e tabela final |
| 03 | `tabela.html` | Tabelas Simplex passo a passo com o pivô destacado |
| 04 | `grafico.html` | Solução gráfica e solução inteira no gráfico |
| 05 | `inteiras.html` | Branch & Bound, arredondamento e árvore |
| 06 | `dual.html` | Forma dual e soluções múltiplas |

## Arquitetura

```
navegador (HTML/CSS/JS + Plotly.js)
      │  JSON
      ▼
API Flask (backend/app.py)
  POST /api/resolver   → simplex.py       (Simplex tabular + soluções múltiplas)
  POST /api/inteira    → branch_bound.py  (Branch & Bound + arredondamento)
  POST /api/dual       → dual.py          (forma dual)
  GET  /api/exemplos/radioterapico
```

O Flask também serve os arquivos de `frontend/`. O método gráfico é calculado no navegador
(`geometria.js`) e comparado com os resultados da API.

## Como rodar

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python backend/app.py            # http://127.0.0.1:5000
.venv/bin/python -m pytest backend/tests frontend/tests   # 455 testes (frontend/tests usa o Node.js)
```

No Windows, troque `.venv/bin/` por `.venv\Scripts\`. O Flask serve a API e o front-end;
a página do gráfico carrega o Plotly.js por CDN (precisa de internet).

## Estrutura

```
backend/        API Flask, simplex.py (Big M, Duas Fases, múltiplas), dual.py, branch_bound.py, testes
frontend/       telas 01–06: index, modelo, tabela, grafico, inteiras, dual (HTML/CSS/JS)
apresentacao/   roteiro dos slides e guia visual
docs/           enunciado e documentos de cada Data de Controle (DC01, DC02, ...)
```

## Fluxo de trabalho no GitHub

- `main` é a versão estável; ninguém faz commit direto nela.
- Cada tarefa em uma branch própria: `feat/<area>-<descricao>` (ex.: `feat/frontend-tela03`).
- Ao terminar, abrir um **Pull Request** para `main` e pedir revisão de outro integrante.
- Commits curtos e no presente: `feat: ...`, `fix: ...`, `docs: ...`, `test: ...`.

## Datas de controle

| Data | Entrega | Documentos |
|---|---|---|
| 22/09/2026 | DC01 — planejamento, tecnologias, divisão de tarefas, wireframes | `docs/dc01/` |
| 27/10/2026 | DC02 — Simplex tabular, B&B inicial, telas 01/02, protótipo gráfico, média fidelidade | `docs/dc02/` |
| 24/11/2026 | DC03 — tabelas passo a passo, inteira (B&B + arredondamento), dual, múltipla, inteiros no gráfico | `docs/dc03/` |
| 04/12/2026 | Entrega final | — |
