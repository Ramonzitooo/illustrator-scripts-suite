# Color Shuffler Ultra v3.0 Master Edition
### O Mais Avançado Sistema de Harmonias Cromáticas, Gradientes Contínuos & Morfologia Vetorial para Adobe Illustrator

> Script mestre em ExtendScript para Adobe Illustrator que combina teoria cromática matemática, gradientes espaciais em ângulo livre ($0^\circ\text{–}360^\circ$), coloração de grafos (*Anti-Clumping*) e morfologia vetorial 3D (rotação, escala, opacidade e smart-stroke) com Live Preview em tempo real e exportação direta para o painel de Amostras.

---

## 🎯 Por que a Master Edition existe?

No Adobe Illustrator, a ferramenta nativa **Recolor Artwork (Redefinir Cores da Arte)** foi concebida para remapear cores já existentes, falhando categoricamente quando todos os objetos de uma ilustração ou padronagem possuem a mesma cor de origem (ex: centenas de folhas, pétalas ou ícones pretos).

O **Color Shuffler Ultra v3.0 Master Edition** é a resposta definitiva de engenharia vetorial: um ecossistema completo que gera paletas harmônicas com rigor matemático, distribui cores no espaço geométrico com física estocástica, evita repetição de cores vizinhas (*graph-coloring*), aplica profundidade tridimensional com transformações e exporta o resultado diretamente para a biblioteca do documento.

---

## 💎 Os 5 Pilares de Funcionalidades da Versão 3.0 Master

```mermaid
flowchart TD
    subgraph INPUT ["1. ALVOS & SELEÇÃO"]
        IN1["Detecção Recursiva (N Vetores)"]
        IN2["Auto-Coleta de Prancheta/Documento"]
    end

    subgraph HARMONY ["2. MOTOR CROMÁTICO UNIVERSAL"]
        H1["Paletas Prontas (Frescatto, Botânica, Cyberpunk...)"]
        H2["Amostras do Documento (Pastas Swatches)"]
        H3["Harmonias Cromáticas (Análogas, Complementares, Tríades, Tétradas)"]
        H4["Monocromático Perceptual (3 a 12 degraus Luz & Sombra)"]
        H5["# Importador Rápido de HEX (Coolors / Web)"]
        H6["💾 Exportador para Painel Amostras (doc.swatchGroups)"]
    end

    subgraph SPATIAL ["3. ARRANJO ESPACIAL & GRAFOS"]
        S1["Aleatório Puro (Fisher-Yates)"]
        S2["Anti-Clumping (Zero Cores Vizinhas Repetidas)"]
        S3["Gradiente Linear Contínuo (Ângulo Livre 0° a 360°)"]
        S4["Gradiente Radial (Centroide ↔ Bordas)"]
        S5["Dispersão Orgânica / Jitter (0% a 100%)"]
    end

    subgraph MORPH ["4. MORFOLOGIA & PROFUNDIDADE 3D"]
        M1["Jitter de Rotação (±5° a ±180°)"]
        M2["Jitter de Escala (±5% a ±50%)"]
        M3["Profundidade 3D (Opacidade Variável)"]
        M4["Contorno Inteligente (Auto-Shade 30% mais escuro)"]
    end

    subgraph OUTPUT ["5. EXECUÇÃO & HISTÓRICO"]
        O1["Live Preview Instantâneo (app.redraw)"]
        O2["Histórico de Sementes (← Anterior / Próximo →)"]
        O3["Undo Atômico (Ctrl+Z em 1 Passo)"]
    end

    INPUT --> HARMONY
    HARMONY --> SPATIAL
    SPATIAL --> MORPH
    MORPH --> OUTPUT
```

---

### Pilar 1: Motor Cromático com Teoria Matemática das Cores
- **Harmonias Cromáticas Automáticas**:
  - *Análogas*: A partir da cor base, gera 5 tons adjacentes no círculo cromático ($\pm 25^\circ$).
  - *Complementares*: Cor base + cor diametralmente oposta ($180^\circ$) moduladas em luz, sombra e acento vibrante.
  - *Complementares Divididas (Split-Complementary)*: Contraste editorial rico em $150^\circ$ e $210^\circ$.
  - *Tríade Harmônica*: 3 vértices equidistantes ($120^\circ$) gerando energia equilibrada.
  - *Tétrada / Quadrado*: 4 cores a intervalos de $90^\circ$.
- **Monocromático Perceptual (Luz & Sombra)**:
  - Escolha $3, 5, 7, 9$ ou $12$ degraus tonais.
  - Curvas de contraste: *Equilibrada*, *Luz (High-Key)* ou *Sombra (Low-Key)*.
- **Importador Rápido de HEX (#)**:
  - Cole qualquer string com códigos hexadecimais (ex: `#0B2545, #E85D3F, #00A8B5` ou links do Coolors `https://coolors.co/0b2545-e85d3f-00a8b5`). O script extrai as cores instantaneamente.
- **Exportador para Painel Amostras (💾 Swatches)**:
  - Cria um novo grupo real de amostras no painel do Illustrator contendo todas as cores ativas da sessão para uso futuro.

---

### Pilar 2: Geometria Espacial & Coloração de Grafos
- **Gradiente Linear Contínuo (Ângulo Livre $0^\circ\text{–}360^\circ$)**:
  - Slider contínuo com botões de atalho ($0^\circ, 90^\circ, 45^\circ, 180^\circ, 270^\circ$).
  - Projeção trigonométrica vetorial $\text{proj} = cx \cdot \cos\theta - cy \cdot \sin\theta$.
- **Gradiente Radial & Radial Invertido**:
  - Ordenação por distância euclidiana ao centroide geométrico da seleção.
- **Dispersão Orgânica / Jitter ($0\%$ a $100\%$)**:
  - Modulação estocástica da ordem de transição. Em $0\%$, degradê mecânico perfeito; em $20\%\text{--}30\%$, transição suave e orgânica inspirada na natureza.
- **Anti-Clumping (Graph-Coloring)**:
  - Algoritmo que calcula proximidade entre elementos adjacentes e realiza permutações gananciosas (*greedy swaps*) para garantir que formas encostadas não repitam a mesma cor.

---

### Pilar 3: Morfologia Vetorial & Profundidade 3D
- **Jitter de Rotação (Opcional)**:
  - Variação angular estocástica individual (de $\pm 5^\circ$ a $\pm 180^\circ$).
- **Jitter de Escala (Opcional)**:
  - Variação dimensional relativa ao centro de cada objeto (de $\pm 5\%$ a $\pm 50\%$).
- **Profundidade 3D (Opacidade Variável)**:
  - Aplica transparência dinâmica modulada (ex: mínimo $60\%$ até $100\%$) criando efeito de sobreposição e profundidade atmosférica.
- **Contorno Inteligente (Smart Stroke Auto-Shade)**:
  - O traço do objeto recebe automaticamente uma versão $30\%$ mais escura e saturada da cor de preenchimento, conferindo acabamento de ilustração editorial clássica instantaneamente.

---

### Pilar 4: Experiência do Usuário & Engenharia Defensiva (ECC)
- **Live Preview Instantâneo**: Atualização fluida na tela do Illustrator à medida que parâmetros e sementes são ajustados.
- **Navegador de Sementes**: Botões `← Anterior` e `Próximo →` com rastreamento completo de variações geradas.
- **Cancelamento Atômico**: Restaura cores, traços, rotações, escalas e opacidades anteriores sem qualquer resíduo.
- **Undo em 1 Passo (`Ctrl + Z`)**: Ao confirmar, qualquer operação pode ser revertida com um único atalho nativo.

---

## 📋 Como Executar no Illustrator

1. Abra seu arquivo no Adobe Illustrator.
2. Selecione os objetos que deseja colorir (ou deixe desmarcado para auto-coleta de todos os vetores da prancheta).
3. Pressione **`Ctrl + F12`** (ou menu **Arquivo → Scripts → Outro script...**).
4. Selecione `COLOR SHUFFLER/src/Color-Shuffler.jsx`.
5. Ajuste a harmonia, a física espacial e os efeitos desejados no painel.
6. Clique em **"Aplicar Cores"** ou em **"Salvar Paleta Ativa no Painel Amostras"**.

---

## 🔧 Especificações Técnicas

- **Linguagem**: ExtendScript (100% estrito ES3/ES5 compatível).
- **Compatibilidade**: Adobe Illustrator CC 2019 a CC 2026 / Illustrator Beta (Windows e macOS).
- **Estruturas Matemáticas**:
  - Matriz HSB Perceptual com normalização cíclica de matiz $H \in [0, 1)$.
  - Algoritmo de Cotas de Resto Máximo (Hamilton/Hare) para proporções exatas.
  - Embaralhamento Fisher-Yates com complexidade temporal $O(N)$.
  - Projeção vetorial escalar em coordenadas bidimensionais cartesianas.
- **Padrão de Confiabilidade**: ECC Defensivo (Snapshot com reversão garantida).
