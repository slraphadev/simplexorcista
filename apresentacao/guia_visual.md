# SimplexOrcista — Guia de identidade visual (média fidelidade)

Base para evoluir os wireframes da DC01 no Figma. Os mesmos valores já estão
implementados como variáveis CSS em `frontend/css/style.css`, então o
protótipo e o sistema real usam a mesma identidade.

## Cores
| Token | Hex | Uso |
|---|---|---|
| roxo-900 | `#2A1446` | barra superior, títulos |
| roxo-700 | `#4B2A7B` | texto de destaque, variáveis básicas |
| roxo-500 | `#7A4CC2` | botão primário, aba ativa, região viável |
| roxo-100 | `#EFE7FB` | botões secundários, cabeçalho de tabelas |
| verde | `#1F9D6B` | "solução ótima", "confere" |
| vermelho | `#C43D4B` | erros, ponto ótimo no gráfico, Z* |
| amarelo | `#E8A317` | avisos (solução múltipla) |
| cinza-900 / 600 / 300 / 100 | `#1D1B22` `#5D5A66` `#D6D3DC` `#F6F5F8` | texto, legendas, bordas, fundo |

## Tipografia
- Interface: **Inter** (alternativas: Segoe UI, system-ui). Títulos 800/700; texto 400/500.
- Números e tabelas Simplex: **JetBrains Mono** (monoespaçada, alinha as colunas).
- Tamanhos: H1 28–32 px · H2 22 px · H3 18 px · texto 16 px · legenda 13–14 px.

## Componentes
- **Cartão:** fundo branco, raio de 10 px, sombra suave `0 2px 10px rgba(42,20,70,.08)`.
- **Botões:** primário (roxo-500, texto branco), secundário (roxo-100, texto roxo-700); raio de 8 px.
- **Seletor segmentado:** Max/Min e Big M/Duas Fases.
- **Selos:** ótima (verde), inviável/ilimitado (vermelho), solução múltipla (amarelo).
- **Barra de abas:** Modelo · Tabela Simplex · Gráfico · Inteiras · Dual & Múltipla.
- **Tabela Simplex:** linha Z com fundo lilás claro; coluna "Base" em negrito roxo;
  coluna pivô, linha pivô e elemento pivô destacados (DC03).

## Gráfico
- Região viável: roxo-500 com 18% de opacidade.
- Restrições: uma cor por restrição (roxo, verde, amarelo, vermelho, azul...).
- Curvas de nível: cinza pontilhado; curva móvel: azul tracejado; Z*: vermelho tracejado.
- Ótimo: estrela vermelha; vértices: círculos roxo-700.

## No Figma (feito na DC02, para a Sarah revisar)
- [x] Variáveis: coleção **Primitivos** (paleta, escondida dos seletores) e **Tokens** (cores semânticas,
      raios e espaçamentos, com a sintaxe CSS `var(--…)` correspondente).
- [x] Estilos de texto (Título/H1–H3, Corpo, Corpo/Médio, Legenda, Botão, Mono/Tabela, Mono/Destaque) e sombra `Sombra/Cartão`.
- [x] Página **Componentes**: Botão (Primário/Secundário/Contorno), Aba (Ativa/Inativa/Em breve),
      Selo (Sucesso/Erro/Aviso/Neutro), Campo (Padrão/Erro/Somente leitura) e Barra superior.
- [x] Página **Média fidelidade**: telas 01–06 a partir dos wireframes, com instâncias e protótipo navegável.
- [x] DC03: componentes Célula Simplex, Nó B&B, Indicador, Caixa de explicação e Rótulo de ramo; tokens `cor/pivo/*`.
- [x] DC03: página **Média fidelidade · DC03** com as telas 03, 04, 05 e 06 revisadas.
