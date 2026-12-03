# SimplexOrcista — Data de Controle 03

Evolução em relação à DC02. Documento completo: `dc03_simplexorcista.pdf`
(fonte LaTeX: `dc03_simplexorcista.tex`, compilado com pdfLaTeX; figuras em `figuras/`).

## Metas da DC02 → situação na DC03

| Integrante | Meta | Situação | Branch |
|---|---|---|---|
| Raphael | Solução inteira por arredondamento | Concluída | `feat/backend-dc03` |
| Raphael | Forma tabular dual | Concluída (`dual.py`, `/api/dual`) | `feat/backend-dc03` |
| Raphael | Geração das soluções múltiplas | Concluída (vértices alternativos, raio, combinação convexa) | `feat/backend-dc03` |
| Raphael | Opções do Branch & Bound | Concluída (profundidade/largura/melhor limite; primeira/mais fracionária) | `feat/backend-dc03` |
| Pedro | Tela 03 (tabela iteração por iteração com pivô destacado) | Concluída (`tabela.html`) | `feat/frontend-dc03` |
| Pedro | Telas 05 e 06 (inteiras, dual, múltipla) | Concluída (`inteiras.html`, `dual.html`) | `feat/frontend-dc03` |
| Victor | Pontos inteiros no gráfico (bônus) | Concluída | `feat/grafico-dc03` |
| Victor | Arredondamento no gráfico e árvore do B&B | Concluída (`arvore.js`) | `feat/grafico-dc03` |
| Sarah | Slides de resultados e conclusão | Concluída (`apresentacao/roteiro_slides.md`) | `feat/design-dc03` |
| Sarah | Revisar a média fidelidade no Figma | Concluída (componentes e página "Média fidelidade · DC03") | `feat/design-dc03` |

## Verificação

- Radioterápico: Simplex x = (15/2; 9/2), Z* = 21/4; dual y* = (−1/2; 11/10; 0), W* = 21/4;
  inteira (B&B, arredondamento e gráfico) x = (7; 5), Z = 5,3.
- 455 testes: Simplex × SciPy (150 modelos), dualidade forte (150), vértices alternativos (80),
  B&B × `scipy.milp` em 6 combinações de opções (40), ótimo inteiro gráfico × `scipy.milp` (300).
