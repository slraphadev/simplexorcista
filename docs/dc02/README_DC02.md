# SimplexOrcista — Data de Controle 02

Evolução do projeto em relação à DC01, seguindo as metas da seção
"Próximos passos" do documento da DC01.

## Como rodar

```bash
cd DC02
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python backend/app.py          # abre em http://127.0.0.1:5000
.venv/bin/python -m pytest backend/tests # 170 testes
```

O Flask serve a API e também o front-end, então basta abrir o endereço no navegador.
A página do gráfico carrega o Plotly.js por CDN, então precisa de internet.

## Estrutura

```
DC02/
├── backend/                 (Raphael)
│   ├── simplex.py           Simplex tabular: Big M (M simbólico) e Duas Fases, todas as iterações
│   ├── branch_bound.py      Branch & Bound (versão inicial)
│   ├── app.py               API Flask: /api/resolver, /api/inteira, /api/exemplos/radioterapico
│   └── tests/test_simplex.py
├── frontend/
│   ├── index.html           Tela 01, inicial                         (Pedro)
│   ├── modelo.html          Tela 02, entrada do modelo               (Pedro)
│   ├── js/comum.js, js/modelo.js                                     (Pedro)
│   ├── grafico.html         Protótipo da tela 04, solução gráfica    (Victor)
│   ├── js/geometria.js, js/grafico.js                                (Victor)
│   └── css/style.css        identidade visual                        (Sarah)
└── apresentacao/            (Sarah)
    ├── roteiro_slides.md    estrutura inicial dos slides
    └── guia_visual.md       cores, tipografia e componentes (base do Figma)

Figma: https://www.figma.com/design/If3VQSUqfkCOEkjFP9mk6y (páginas Wireframes · Componentes · Média fidelidade)
```

## Metas da DC01 → situação na DC02

| Integrante | Meta definida na DC01 | Situação |
|---|---|---|
| Raphael | Simplex tabular max/min com ≤, = e ≥, registrando todas as iterações | **Concluída.** Big M e Duas Fases, b negativo normalizado, detecção de ilimitado/inviável/múltipla, regra de Bland contra ciclagem, frações exatas |
| Raphael | Início do Branch & Bound | **Concluída (versão inicial).** Busca em profundidade com poda por inviabilidade e por limite, árvore de nós registrada |
| Raphael | API em Flask | **Concluída.** Também serve o front-end |
| Pedro | Telas 01 e 02 em HTML/CSS/JS | **Concluída** |
| Pedro | Validação dos dados e envio à API | **Concluída.** Campos inválidos destacados com mensagens; aceita decimal com vírgula ou ponto e frações; mostra o resultado e a tabela final |
| Victor | Protótipo Plotly.js da região viável, retas e curvas de nível (2 variáveis) | **Concluída.** Também marca vértices, ótimo gráfico, vetor gradiente, curva de nível móvel, aresta ótima (múltipla), região ilimitada/vazia e compara com o Simplex |
| Sarah | Média fidelidade no Figma (cores, tipografia, componentes) | **Concluída (aguarda revisão da Sarah).** No arquivo do Figma: coleções de variáveis *Primitivos* e *Tokens*, 9 estilos de texto e 1 de sombra; página *Componentes* (Botão, Aba, Selo, Campo, Barra superior); página *Média fidelidade* com as 6 telas navegáveis. A página *Wireframes* da DC01 ficou intacta |
| Sarah | Estrutura inicial dos slides (introdução, objetivo, materiais e metodologia) | **Concluída** (roteiro em `apresentacao/roteiro_slides.md`) |

## Verificação

- **Problema radioterápico:** x1 = 15/2, x2 = 9/2, Z* = 21/4 = 5,25 (igual ao Hillier & Lieberman),
  pelos dois métodos. Solução inteira (B&B): x1 = 7, x2 = 5, Z = 5,3.
- **Testes automatizados:** 170 testes. 150 modelos aleatórios (2 a 4 variáveis, todos os tipos de
  restrição) resolvidos por Big M e por Duas Fases e conferidos com o `scipy.optimize.linprog`.
  Os status e os valores de Z batem em todos.
- **Método gráfico × Simplex:** 402 modelos aleatórios de 2 variáveis. O status e o Z* do
  gráfico (JavaScript) batem com os do Simplex (Python) em todos.

## Pendências para a DC03 (24/11)

- **Raphael:** solução inteira por arredondamento; forma tabular dual; geração das soluções
  múltiplas (combinação convexa); opções do Branch & Bound.
- **Pedro:** Tela 03 (tabela Simplex iteração por iteração, com destaque de linha, coluna e
  elemento pivô) e Tela 05/06 (inteiras, dual e múltipla).
- **Victor:** pontos inteiros no gráfico (bônus), solução por arredondamento e árvore do B&B.
- **Sarah:** revisar e ajustar a média fidelidade no Figma; slides de resultados e conclusão.
