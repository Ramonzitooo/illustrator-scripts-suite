# Block Text (Texto Blocado) — v3.0.0 Master Edition

> Alinhador e escalonador tipográfico modular para Adobe Illustrator: iguala múltiplos *text frames* à mesma largura horizontal com ritmo vertical exato, auto-encaixe em caixa guia, alternância de cores e conversão em curvas.

---

## 📋 Como Usar

1. No Adobe Illustrator, selecione **2 ou mais Text Frames** (*Point Text*) — opcionalmente inclua **1 retângulo guia** na seleção para ativar o *Auto-Encaixe em Caixa Guia*.
2. Acesse **Arquivo → Scripts → Outro Script...** (`Ctrl + F12` / `Cmd + F12`) e selecione `src/BLOCK TEXT.jsx`.
3. Ajuste a **Largura do Bloco**, o **Espaçamento Vertical** (ou clique em **📐 Encaixar na Caixa Guia**), a paleta de cores e clique em **✓ Aplicar Texto Blocado**.

---

## 💎 Destaques Técnicos (v3.0.0 Master Edition)

- **Auto-Encaixe em Caixa Guia (*Fit to Bounding Box*)**: Quando a seleção inclui um caminho retangular junto aos textos, o script detecta a caixa guia automaticamente e calcula a largura e o espaçamento vertical exatos para que o bloco tipográfico preencha toda a altura e largura do retângulo sem distorcer a proporção das fontes.
- **Alternância Cromática Editorial & Swatches**:
  - Paletas integradas (*Editorial Dark & Gold*, *Cyberpunk Neon*, *Swiss Modern*, *Pastel Studio*, *Monocromático*).
  - **Amostras do Documento (*Swatches*)**: Lê diretamente as amostras do arquivo ativo, preservando inclusive cores globais e **Pantone (`SpotColor`)**.
- **Conversão em Curvas (`Create Outlines`)**: Opção para vetorizar todas as linhas em um clique após o blocamento, mantendo a posição exata no topo/esquerda.
- **Agrupamento Inteligente & Remoção da Guia**: Agrupa o bloco final automaticamente e permite remover o retângulo guia ao confirmar.
- **Engenharia Defensiva (ECC)**:
  - *Boundary Discipline*: aceita números decimais com vírgula ou ponto (`"250,5"` ou `"250.5"`).
  - *Live Preview Silencioso*: digitar valores intermediários não dispara alertas modais bloqueantes.
  - *Snapshot Atômico*: cancelar ou fechar a janela restaura 100% da escala, posição e cores originais de cada *text frame*.
