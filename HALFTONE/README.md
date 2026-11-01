# Halftone Pro — v2.0.0 Studio Edition

> Gerador de retículas e meio-tom (*halftone*) vetorial puro para Adobe Illustrator a partir de vetores planos, gradientes lineares/radiais ou imagens rasterizadas.

---

## 📋 Como Usar

1. Selecione um ou mais objetos (caminhos com cor sólida, gradiente ou imagem *RasterItem*) no Adobe Illustrator.
2. Acesse **Arquivo → Scripts → Outro Script...** (`Ctrl + F12` / `Cmd + F12`) e selecione `src/Halftone.jsx`.
3. Escolha o **Padrão de Grade**, a **Geometria do Ponto**, o **Espaçamento**, os limites **Mín/Máx** e o **Ângulo de Rotação**.
4. Visualize no canvas interativo da janela ou marque **Preview na Prancheta** e clique em **✓ Gerar Halftone**.

---

## 💎 Destaques Técnicos (v2.0.0 Studio Edition)

- **Grade Hexagonal Equilátera Real**: Passo vertical trigonométrico ($dy = \text{step} \times \frac{\sqrt{3}}{2}$) com deslocamento alternado de meio passo, gerando padrão favo de mel uniforme.
- **6 Geometrias Vetoriais**:
  - *Círculos (Pontos)*
  - *Quadrados*
  - *Losangos (Diamonds)*
  - *Linhas (Scanlines)*
  - *Anéis Vazados (Rings)*
  - *Cruzes Técnicas*
- **Cálculo Fiel de Luminância em `SpotColor` (Pantone)**: Inspeciona a luminância real da cor base do *Spot* (`c.spot.color` em RGB, CMYK ou Gray) ponderada pelo fator de matiz (*tint*), garantindo que amostras Pantone claras gerem pontos proporcionais à sua luminosidade real.
- **Otimização Extrema para `CompoundPath`**: Unifica centenas de elementos compatíveis em um único caminho composto, reduzindo o peso do arquivo e preparando a saída para plotters de recorte, serigrafia e corte a laser.
- **Engenharia Defensiva (ECC)**:
  - Suporte a números decimais com vírgula ou ponto em todos os controles.
  - Camada temporária `_HALFTONE_PREVIEW_TEMP` não-imprimível e autolimpante no fechamento ou cancelamento.
