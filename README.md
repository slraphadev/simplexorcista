# SimplexOrcista

Resolvedor de Programação Linear pelo **Método Simplex Tabular**, com solução gráfica,
solução inteira (Branch & Bound e arredondamento), dual e soluções múltiplas.

Projeto Final da disciplina de Pesquisa Operacional (Atividade Avaliativa 05) —
Prof. Lenir de Abreu Júnior.

## Equipe e áreas

| Integrante | Área | Pastas principais |
|---|---|---|
| Raphael Sales Lopes *(responsável)* | Back-end (Python/Flask), algoritmo Simplex e B&B, documentação | `backend/`, `docs/` |
| Pedro Henrique Soares Veloso | Front-end: telas de entrada, resultado e tabelas | `frontend/*.html`, `frontend/js/comum.js`, `frontend/js/modelo.js` |
| Victor Pereira Galiza | Solução gráfica (Plotly.js) | `frontend/grafico.html`, `frontend/js/geometria.js`, `frontend/js/grafico.js` |
| Sarah Ribeiro Pereira | Design (Figma), identidade visual e apresentação | `frontend/css/`, `apresentacao/` |

Figma: https://www.figma.com/design/If3VQSUqfkCOEkjFP9mk6y

## Como rodar

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python backend/app.py            # http://127.0.0.1:5000
.venv/bin/python -m pytest backend/tests   # testes automatizados
```

No Windows, troque `.venv/bin/` por `.venv\Scripts\`. O Flask serve a API e o front-end;
a página do gráfico carrega o Plotly.js por CDN (precisa de internet).

## Estrutura

```
backend/        API Flask, simplex.py (Big M e Duas Fases), branch_bound.py, testes
frontend/       telas HTML/CSS/JS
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
| 24/11/2026 | DC03 — segundo acompanhamento | `docs/dc03/` |
| 04/12/2026 | Entrega final | — |
