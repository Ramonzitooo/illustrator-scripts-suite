# Universal Grid Brockmann — v6.5.0 Gold Standard Edition

> Script ExtendScript de nível industrial que cria sistemas de grelhas e mancha gráfica fundamentados nos cânones suíços de Josef Müller-Brockmann (*Grid Systems in Graphic Design*, 1981) para o Adobe Illustrator.

## Como usar
1. No Illustrator, acesse **Arquivo → Scripts → Outro Script...** (ou use os scripts instalados no menu nativo).
2. Selecione `src/Universal Grid Brockmann.jsx`.
3. Escolha uma ou mais pranchetas na lista à esquerda.
4. Escolha um preset clássico (*6 col Suíço*, *12 col Avançado*, *Revista 2/3 colunas*, *Digital Mobile/Desktop*, *Regra dos Terços*) ou defina os valores manualmente.
5. Utilize o botão **📐 Ajustar Mancha ao Leading** para calibrar a altura modular em múltiplos inteiros da Baseline Grid.
6. Pré-visualize em tempo real com live sync e aplique o grid com guias nativas ou no Modo Estúdio (cores e espessuras preservadas).

---

## Recursos & Cirurgias Técnicas (v6.5.0 Gold Standard)

- **Modo Estúdio vs. Guias Nativas do AI**: Checkbox opcional para converter em guias nativas (`line.guides = true`) ou manter o Modo Estúdio recomendado (`line.guides = false`), preservando 100% da hierarquia visual de espessuras (`0.35pt` vs. `0.20pt`), cores de tema (Ciano, Magenta, Laranja, Dark Mode) e camada travada defensivamente.
- **Camadas Não-Imprimíveis por Padrão**: Toda camada de grid ou preview gerada tem `layer.printable = false` forçado, assegurando que limites de mancha gráfica vermelha e rótulos editoriais nunca saiam impressos em provas ou PDFs de gráfica.
- **Blindagem contra Crash na Baseline Grid**: Validação estrita de leading mínimo (`>= 2pt`) e teto rígido de 600 linhas por prancheta, impedindo loops infinitos em documentos de grandes dimensões.
- **Cores de Baseline Dinâmicas (CMYK / RGB)**: Geração de cores suaves calibradas para o espaço de cor ativo do documento (`CMYKColor` vs `RGBColor`).
- **Ajuste Matemático Canónico de Müller-Brockmann (Snap to Baseline)**: Botão `📐 Ajustar Mancha ao Leading` que calcula a altura modular ideal (`rowH`), alinha o `Gutter V` (1x ou 2x leading) e calibra a margem inferior para que cada módulo e a base da mancha gráfica coincidam perfeitamente com a grelha tipográfica.
- **Rótulos Editoriais Ilimitados**: Suporte algorítmico a mais de 26 colunas (`A..Z, AA, AB...`), preenchimento explícito com a cor do tema (`gc`) e proteção de coordenadas para pranchetas sem margem.
- **Persistência de Tema e Sincronização Inteligente de Live Preview**: O dropdown de cores é salvo e restaurado em favoritos e recentes (`corTema`), e qualquer alteração válida de parâmetro no diálogo atualiza o preview na prancheta em tempo real caso ativo.
