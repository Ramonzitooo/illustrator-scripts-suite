# Bento Grid Generator — v4.5 Gold Standard Edition

> Script ExtendScript profissional para geração algorítmica de layouts Bento Grid modernos (estilo Apple, Linear UI e Raycast) no Adobe Illustrator.

## Como usar
1. No Illustrator, acesse **Arquivo → Scripts → Outro Script...** (ou use os scripts instalados no menu nativo).
2. Selecione `src/BENTOGRID.jsx`.
3. Escolha um preset estruturado (*Hero 3×3*, *Apple Showcase 4×3*, *Linear Dashboard 4×2*, *Raycast Modular 3×2*, *Instagram 2×2*) ou crie uma distribuição personalizada.
4. Ajuste dimensões, espaçamento (*gap*), raio dos cantos e selecione uma paleta de cores (presets ou amostras e Pantone do próprio documento).
5. Encaixe na prancheta ou na seleção ativa em um clique.
6. (Opcional) Clique em **CSS / Tailwind** para copiar os tokens gerados com coordenadas exatas de grade.

---

## Recursos & Cirurgias Técnicas (v4.5 Gold Standard)

- **Proteção Atômica da Camada `"BentoGrid"`**: Criação de grupos mestres (`BentoGrid_CxL`) não destrutivos, permitindo gerar múltiplos layouts no mesmo documento sem apagar grids anteriores.
- **Encaixe Real na Seleção (*Fit to Selection*)**: Detecta a caixa delimitadora da seleção ativa, preenche dimensões na unidade do documento e ancora a origem `(x, y)` exatamente no topo/esquerda da seleção.
- **Borda 1px UI Calibrada**: Espessura fixa de `1pt` (`strokeWidth = 1`) para acabamento fino e elegante em qualquer unidade métrica ou imperial (`px`, `pt`, `mm`, `cm`, `in`).
- **Suporte a Cores Globais e Pantone (`SpotColor`)**: Leitura avançada de pastas de amostras (*SwatchGroups*), extraindo o fator de matiz (*tint*) para a prévia ScriptUI e preservando a separação de chapas original no documento.
- **Sub-Janela Copiável de Tokens CSS & Tailwind**: Diálogo com `edittext` selecionável (`Ctrl+A / Ctrl+C`) com posicionamento explícito (`col-start / row-start` e `grid-column / grid-row`), além das dimensões convertidas em pixels.
- **Gestão Completa de até 16 Células**: Grade compacta de 2 colunas com exibição integral de todos os cards e botão de remoção individual `[×]`.
- **Limpeza Garantida do Live Preview**: Hook `w.onClose` e cancelamento limpo que removem a camada temporária `_BENTO_PREVIEW_TEMP` sob qualquer condição de encerramento.
- **Entrada Numérica com Tolerância Regional**: Aceita separador decimal com vírgula (`,`) ou ponto (`.`) em todos os campos numéricos.
