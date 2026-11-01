# Guias de Margem Pro — v3.0.0 Master Edition

> Script ExtendScript profissional para criação de guias de margem, sangria (*bleed*), marcas de corte reais (*crop marks*) e páginas espelhadas (*spreads*) no Adobe Illustrator.

---

## 📋 Como Usar

1. Abra seu documento no **Adobe Illustrator**.
2. Acesse **Arquivo → Scripts → Outro Script...** (`Ctrl + F12` / `Cmd + F12`) e selecione `src/Guias-de-Margem.jsx`.
3. Escolha o escopo (**Prancheta Ativa** ou **Todas as Pranchetas**).
4. Selecione um **Preset Clássico** ou defina margens e sangria manualmente (suporta separador decimal com vírgula ou ponto).
5. Ative **Live Preview** para inspecionar na prancheta em tempo real e clique em **✓ Aplicar Guias**.

---

## 💎 Destaques Técnicos (v3.0.0 Master Edition)

- **Marcas de Corte Reais (*Crop Marks*) Independentes**: Gera traços de corte profissionais nos 4 cantos da prancheta em fio fino (`0.5pt`), em preto puro CMYK (`K:100%`) ou RGB (`0,0,0`), funcionando mesmo quando as guias visuais de sangria estão desmarcadas.
- **Páginas Espelhadas (*Spreads / Facing Pages*)**: Inverte automaticamente as margens interna (lombada) e externa entre pranchetas pares e ímpares para projetos editoriais, revistas e livros.
- **Presets Históricos & Comerciais**:
  - *Cânone Editorial Van de Graaf* (proporção clássica `2:3:4:6`)
  - *Proporção Áurea / Golden Ratio* ($\phi = 1.618$)
  - *Revista / Editorial A4*
  - *Cartão de Visita (Segurança)*
  - *Margem Comercial 10mm* e *5mm*
  - *Web / Social Media (10%)*
- **Modo Acumulativo ou Substitutivo**: A opção *Substituir guias existentes na camada* permite limpar a camada `"Guias de Margem"` ou acumular múltiplos conjuntos de guias.
- **Engenharia Defensiva (ECC)**:
  - Camada temporária `_GUIAS_PREVIEW_TEMP` marcada com `printable = false` e removida automaticamente ao cancelar ou fechar a janela (`w.onClose`).
  - Conversão matemática exata entre `mm`, `cm`, `pt`, `px`, `in` e `pc`.
