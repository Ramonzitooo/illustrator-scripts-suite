# GEMINI.md — Documentação Técnica & Regras de Negócio
## Suíte de Scripts Profissionais para Adobe Illustrator

> Documento mestre de especificação técnica, regras de negócio, arquitetura de módulos, tecnologias e Design System para o ecossistema de scripts em ExtendScript do Adobe Illustrator.

---

### 1. Visão Geral do Projeto

A **Suíte de Scripts Adobe Illustrator** é um ecossistema de ferramentas avançadas desenvolvido para suprir lacunas históricas e limitações nativas do Adobe Illustrator. O projeto transforma o Illustrator em um ambiente de alta produtividade para estúdios de branding, design editorial, interfaces digitais (UI), padronagens vetoriais generativas e pré-impressão gráfica.

- **Autor**: Ramon Cavalcanti & Antigravity Suite
- **Linguagem**: ExtendScript (ECMAScript 3 / ES5 estrito)
- **Compatibilidade**: Adobe Illustrator CS6 até CC 2026 / Illustrator Beta (Windows e macOS)
- **Ambiente de Integração Ativo**: Adobe Illustrator Beta MCP (`http://127.0.0.1:18412/v1/mcp`)

---

### 2. Principais Recursos do Projeto (Catálogo Master)

A suíte é composta por 8 ferramentas de nível master/studio:

```mermaid
flowchart TD
    ROOT["SUÍTE DE SCRIPTS ILLUSTRATOR"] --> CS["1. Color Shuffler Ultra v3.0 Master\n(Harmonias, Gradientes 0°-360°, Anti-Clumping & Morfologia)"]
    ROOT --> BG["2. BentoGrid Generator v4.0 Master\n(Layouts Bento, Auto-Fit, Bordas Apple/Linear UI & Tokens)"]
    ROOT --> UB["3. Universal Grid Brockmann v6.0 Master\n(Grid Suíço, Baseline Grid Tipográfico & Rótulos Editoriais)"]
    ROOT --> GM["4. Guias de Margem Pro v3.0 Master\n(Margens, Sangria, Marcas de Corte Reais & Spreads)"]
    ROOT --> BT["5. Block Text v3.0 Master\n(Alinhamento Tipográfico por Largura, Encaixe em Caixa Guia & Curvas)"]
    ROOT --> HT["6. Halftone Pro v2.0 Studio\n(Retículas Hexagonais, Formas Geométricas & Compound Path)"]
    ROOT --> QR["7. Gerador QR Pro v4.5 Studio\n(Vetor Puro ISO 18004, PIX com CRC16, Lote CSV & CMYK K:100)"]
    ROOT --> NP["8. Nuvem de Palavras Pro v2.0 Master\n(Live Preview, Modo Logo Central, Fontes do Documento & Curvas)"]
```

#### 2.1. Color Shuffler Ultra (v3.0.1 Master Edition)
- **Caminho**: `COLOR SHUFFLER/src/Color-Shuffler.jsx`
- **Função**: Distribuição matemática e estocástica de cores em centenas de elementos vetoriais.
- **Destaques**:
  - Roda de cores com harmonias automáticas: *Análogas*, *Complementares*, *Split-Complementary*, *Tríade* e *Tétrada*.
  - Rampa Monocromática Perceptual: 3 a 12 degraus tonais com curvas *Equilibrada*, *Luz (High-Key)* e *Sombra (Low-Key)*.
  - Gradiente Linear Contínuo em Ângulo Livre ($0^\circ\text{–}360^\circ$) via projeção escalar vetorial.
  - Dispersão Orgânica / Jitter ($0\%$ a $100\%$) para transições naturais.
  - Algoritmo *Anti-Clumping* (Graph-Coloring 2D) que impede vetores adjacentes de terem a mesma cor.
  - Morfologia 3D: Jitter de rotação ($\pm 5^\circ$ a $\pm 180^\circ$), jitter de escala ($\pm 5\%$ a $\pm 50\%$), opacidade variável e *Contorno Inteligente* (Auto-Shade $30\%$ mais escuro no traço).
  - Exportação direta da paleta gerada para o painel de Amostras (*Swatches*) do Illustrator.
  - Importador rápido de códigos HEX múltiplos (Coolors / Web).

#### 2.2. BentoGrid Generator (v4.5.1 Gold Standard Edition)
- **Caminho**: `BENTO GRID/src/BENTOGRID.jsx`
- **Função**: Geração algorítmica de layouts Bento Grid modernos para apresentações, websites e mídias sociais.
- **Destaques**:
  - Proteção atômica da camada final `"BentoGrid"` (agrupamento mestre não destrutivo, permitindo acumular múltiplos grids).
  - Encaixe real na seleção ativa (*Fit to Selection*) ancorando coordenadas no topo/esquerda.
  - Espessura de borda precisa de 1px UI (`strokeWidth = 1pt`) universal para todas as unidades (`px`, `pt`, `mm`, `cm`, `in`).
  - Suporte completo a Cores Globais e Amostras Pantone (`SpotColor` com fator de matiz/tint) com preservação de chapa.
  - Janela modal copiável de tokens CSS Grid e Tailwind (`Ctrl+A / Ctrl+C`) com posicionamento explícito (`col-start / row-start`).
  - Gestão compacta em grade de 2 colunas para até 16 células com remoção individual e limpeza garantida da camada de preview.

#### 2.3. Universal Grid Brockmann (v6.5.1 Gold Standard Edition)
- **Caminho**: `GRIDS/src/Universal Grid Brockmann.jsx`
- **Função**: Sistema modular de grades e mancha gráfica baseado nos cânones suíços de Josef Müller-Brockmann.
- **Destaques**:
  - *Baseline Grid* contínua com validação defensiva contra loops e teto anti-congelamento de 600 linhas.
  - Ajuste Matemático Canónico de Müller-Brockmann (*Snap to Baseline*): alinha altura de módulo, Gutter V e margem base para coincidência exata com o leading.
  - Modo Estúdio vs. Guias Nativas: preservação de cores temáticas (Ciano, Magenta, Laranja, Dark Mode) e espessuras hierárquicas (0.35pt e 0.20pt) em camadas travadas.
  - Camadas não-imprimíveis defensivas (`printable = false`) para evitar impressão acidental de limites e anotações.
  - Rótulos editoriais ilimitados (`A..Z, AA, AB...`) com preenchimento explícito e proteção em pranchetas sem margem.
  - Sincronização inteligente de Live Preview na prancheta com atualização instantânea ao alterar qualquer parâmetro.

#### 2.4. Guias de Margem Pro (v3.1.0 Master Edition)
- **Caminho**: `MARGENS/src/Guias-de-Margem.jsx`
- **Função**: Demarcação de margens internas, sangria (*bleed*) e marcas de corte profissionais.
- **Destaques**:
  - Marcas de corte reais (*Crop Marks*) nos 4 cantos da prancheta em fio fino (0.5pt) com recuo e sangria prontas para gráfica.
  - Suporte a Páginas Espelhadas (*Spreads / Facing Pages*), invertendo margens interna (lombada) e externa entre páginas pares e ímpares.
  - Presets históricos: Cânone Áureo / Van de Graaf (proporção 2:3:4:6), Golden Ratio ($\phi = 1.618$), Revista A4 e Cartão de Visita.
  - Live Preview na prancheta com camada temporária autolimpante.

#### 2.5. Block Text (v3.0.1 Master Edition)
- **Caminho**: `TEXTO BLOCADO/src/BLOCK TEXT.jsx`
- **Função**: Alinhador e redimensionador de múltiplos text frames para mesma largura horizontal com ritmo vertical rígido.
- **Destaques**:
  - Auto-Encaixe em Caixa Guia (*Fit to Bounding Box*): ao selecionar textos + um retângulo guia, calcula largura e espaçamento vertical exatos para preencher a área sem distorção.
  - Conversão em Curvas opcional (`Create Outlines`) em um clique.
  - Alternância harmônica de cores entre linhas com paletas editoriais ou amostras do documento.
  - Agrupamento automático e preservação da coordenada de âncora original.

#### 2.6. Halftone Pro (v2.0.1 Studio Edition)
- **Caminho**: `HALFTONE/src/Halftone.jsx`
- **Função**: Geração de retículas e meio-tom (*halftone*) vetorial a partir de gradientes, imagens ou vetores.
- **Destaques**:
  - Grade Hexagonal Equilátera real ($dy = \text{step} \times \frac{\sqrt{3}}{2}$) para padrão favo de mel uniforme.
  - 6 geometrias de ponto: Círculos, Linhas, Quadrados, Losangos (*Diamonds*), Anéis (*Rings*) e Cruzes.
  - Otimização extrema para *CompoundPath*, reduzindo em até 80% o peso do arquivo.
  - Live Preview com amostragem em ScriptUI canvas.

#### 2.7. Gerador QR Pro (v4.5.1 Studio Edition)
- **Caminho**: `QR ILUSTRATOR/src/gerador_qr_illustrator.jsx`
- **Função**: Criação de códigos QR vetoriais puros de nível industrial com certificação ISO 18004.
- **Destaques**:
  - 10 tipos de dados: PIX (Bacen com CRC16 automático), URL, Wi-Fi, vCard 3.0, Evento iCalendar, WhatsApp, SMS, E-mail, Telefone e Texto livre.
  - Padrão de cor CMYK preto puro (K:100%) para evitar registro borrado na impressão offset.
  - Encaixe automático na seleção atual (*Fit to Selection*).
  - Modo Lote CSV com geração automatizada de múltiplos códigos em grid e legendas editáveis.
  - Proteção central de logotipo com badge e correção de erro nível H (30%).

#### 2.8. Nuvem de Palavras Pro (v2.0.2 Master Edition)
- **Caminho**: `NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx`
- **Função**: Geração paramétrica e estocástica de nuvens de palavras tipográficas e vetorizadas na prancheta ativa.
- **Destaques**:
  - **Live Preview em Tempo Real**: Pré-visualização dinâmica na camada autolimpante `__Nuvem_Preview_Temp__` com cancelamento limpo ECC.
  - **Modo Logo Central (Zona Protegida)**: Detecção automática da seleção ativa com respiro configurável; palavras orbitam o logo sem colisão.
  - **Botão Re-Seed Estocástico**: Re-sorteia ângulos polares e distribuição na hora via `[ 🎲 Nova Distribuição ]`.
  - **Fontes do Documento em Destaque**: Lista famílias ativas do projeto no topo com estrela (`★`) para consistência de branding.
  - **Conversão em Curvas Automática**: Opção `Create Outlines` nativa para fechamento de arquivo direto para gráfica.
  - **Profundidade Editorial por Opacidade**: Mapeamento dinâmico de 100% nas líderes a 65% na cauda longa.
  - Trajetória em Espiral de Arquimedes ($x = x_0 + r \cos\theta, y = y_0 + r \sin\theta$), colisão AABB com padding e teto anti-freeze de 400 tentativas.
  - Dicionário de Stop Words em Português com mais de 250 termos, campo para exclusão de palavras extras e escala logarítmica.

---

### 3. Regras de Negócio & Engenharia Defensiva (ECC)

Todo o código da suíte é regido por regras inegociáveis de segurança e integridade vetorial:

#### 3.1. Reversibilidade Atômica & Proteção de Arte
- **Snapshot Pré-Execução**: Antes de qualquer modificação no documento, o script armazena um snapshot completo dos objetos (`tirarSnapshot()`) contendo cores, traços, opacidades, posições e transformações.
- **Cancelamento Limpo**: Se o usuário fechar ou cancelar o diálogo, a função `restaurarSnapshot()` reverte 100% dos objetos ao estado exato prévio. O arquivo nunca fica em estado intermediário.
- **Undo Atômico em 1 Passo (`Ctrl + Z`)**: Todas as ações confirmadas devem ser agrupadas de forma que um único toque no atalho nativo de desfazer reverta a operação inteira.

#### 3.2. Gestão Matemática de Unidades e Coordenadas
- **Unidade Interna do DOM**: O Adobe Illustrator opera internamente de forma exclusiva em **Pontos Tipográficos** ($1\text{ pt} = 1/72\text{ pol}$).
- **Fatores de Conversão Padrão**:
  - $\text{Milímetros (mm)} = 2.83464567\text{ pt}$
  - $\text{Centímetros (cm)} = 28.3464567\text{ pt}$
  - $\text{Polegadas (in)} = 72.0\text{ pt}$
  - $\text{Pixels (px)} = 1.0\text{ pt}$ (padrão 72 PPI da régua do Illustrator)
  - $\text{Picas (pc)} = 12.0\text{ pt}$
- **Geometria Cartesiana Clássica**: No DOM clássico do Illustrator (`geometricBounds`, `artboardRect`), **o eixo Y cresce para CIMA** (`top > bottom`).
  - Descer no layout exige subtração: $Y_{\text{novo}} = Y_{\text{topo}} - \text{altura}$.
  - Subir no layout exige adição: $Y_{\text{novo}} = Y_{\text{base}} + \text{margem}$.

#### 3.3. Proteção de Camadas e Hierarquia
- **Filtro Defensivo de Alvos**:
  ```javascript
  if (item.locked || item.hidden) continue;
  if (item.layer && (item.layer.locked || !item.layer.visible)) continue;
  ```
- **Remoção em Iteração Reversa**: Toda exclusão de elementos de coleções do DOM do Illustrator deve ser feita de forma decrescente para evitar perda de ponteiros de índice:
  ```javascript
  for (var i = layer.pageItems.length - 1; i >= 0; i--) {
      layer.pageItems[i].remove();
  }
  ```

#### 3.4. Rigor Pré-Impressão & Cor
- Documentos em espaço de cor CMYK devem respeitar objetos de cor `CMYKColor`, gerando pretos puros $C:0, M:0, Y:0, K:100$ em elementos técnicos (guias, marcas de corte, códigos de barras e QR codes) para evitar decalques indesejados na separação de chapas.

---

### 4. Módulos & Estrutura de Arquivos

A estrutura do repositório segue organização modular independente:

```
SCRIPTS ILLUSTRATOR/
├── .agent/
│   └── skills/
│       └── illustrator-mcp/
│           └── SKILL.md            # Integração MCP com o Illustrator Beta
├── BENTO GRID/
│   ├── src/
│   │   └── BENTOGRID.jsx           # Código-fonte v4.5.1 Gold
│   └── README.md
├── COLOR SHUFFLER/
│   ├── src/
│   │   └── Color-Shuffler.jsx      # Código-fonte v3.0.1 Master
│   └── README.md
├── GRIDS/
│   ├── src/
│   │   └── Universal Grid Brockmann.jsx # Código-fonte v6.5.1 Gold
│   └── README.md
├── HALFTONE/
│   ├── src/
│   │   └── Halftone.jsx            # Código-fonte v2.0.1 Studio
│   └── README.md
├── MARGENS/
│   ├── src/
│   │   └── Guias-de-Margem.jsx     # Código-fonte v3.1.0 Master
│   └── README.md
├── QR ILUSTRATOR/
│   ├── exemplos/
│   │   └── exemplo_lote.csv # CSV de testes para lote
│   ├── src/
│   │   └── gerador_qr_illustrator.jsx # Código-fonte v4.5.1 Studio
│   └── README.md
├── TEXTO BLOCADO/
│   ├── src/
│   │   └── BLOCK TEXT.jsx          # Código-fonte v3.0.1 Master
│   └── README.md
├── NUVEM DE PALAVRAS/
│   ├── src/
│   │   └── Nuvem-de-Palavras.jsx   # Código-fonte v2.0.2 Master
│   └── README.md
├── scratch/
│   └── test_syntax.js              # Analisador estático de sintaxe ES3
├── GEMINI.md                       # Especificação técnica mestre do projeto
└── README.md                       # Catálogo e instruções de execução
```

---

### 5. Tecnologias & Engenharia de Execução

| Tecnologia | Uso no Projeto | Benefício Técnico |
|---|---|---|
| **ExtendScript (ES3/ES5)** | Linguagem nativa dos arquivos `.jsx` | Compatibilidade universal de CS6 a CC 2026 em Windows e macOS sem necessidade de plugins ou runtimes externos. |
| **ScriptUI** | Interface visual gráfica modal | Janelas nativas da Adobe com campos numéricos, sliders em tempo real, painéis e canvas customizado. |
| **Illustrator Beta MCP** | Porta `18412` via JSON-RPC 2.0 | Conexão externa com 47 ferramentas nativas: inspeção de árvore (`GetCanvasStructure`), prints instantâneos (`CapturePreview`) e testes de pré-impressão (`RunPreflightChecks`). |
| **Node.js AST / VM Runner** | `scratch/test_syntax.js` | Testes automatizados que garantem que nenhum código contenha `let`, `const`, arrow functions ou template literals. |
| **Algoritmo Reed-Solomon** | Motor ISO 18004 no Gerador QR | Correção matemática de erros em 4 níveis (L 7%, M 15%, Q 25%, H 30%) em vetor puro sem dependência de APIs web. |
| **Hamilton-Hare Method** | Motor de cotas do Color Shuffler | Distribuição matemática exata de porcentagens inteiras sem arredondamentos imperfeitos. |
| **Projeção Escalar Contínua** | Gradiente Angular $0^\circ\text{–}360^\circ$ | Cálculo do produto escalar $\text{proj} = cx \cdot \cos\theta - cy \cdot \sin\theta$ para ordenação espacial livre. |
| **Espiral de Arquimedes & AABB** | Motor de empacotamento da Nuvem de Palavras | Trajetória polar contínua $r = a\theta$ com detecção de interseção de caixas delimitadoras e teto defensivo anti-freeze. |

---

### 6. Design System & Padrões de Interface (ScriptUI Tokens)

Para assegurar consistência ergonômica entre todas as janelas ScriptUI, a suíte utiliza um Design System padronizado:

#### 6.1. Espaçamentos & Layout Tokens
- **Margens da Janela Principal**: `margins = 14px`
- **Espaçamento entre Painéis**: `spacing = 10px` ou `12px`
- **Margens Internas dos Painéis (`panel`)**: `margins = [10, 12, 10, 10]px`
- **Altura Padrão dos Botões de Ação**: `preferredSize.height = 32px` ou `34px`
- **Largura Mínima da Janela de Diálogo**: `520px` a `580px` (evita quebra de linhas no macOS/Windows)

#### 6.2. Tipografia e Feedback Semântico
- **Fontes**: Tipografia padrão do sistema operacional gerenciada pelo ScriptUI.
- **Cabeçalhos de Status**: Fonte `Bold 11pt` ou estilizada.
- **Tokens Semânticos de Cores de Status**:
  - **Sucesso / Aprovado**: `[0.10, 0.65, 0.35, 1.0]` (Verde esmeralda)
  - **Alerta / Atenção**: `[1.00, 0.40, 0.15, 1.0]` (Laranja suave)
  - **Erro / Violação de Limite**: `[0.85, 0.20, 0.20, 1.0]` (Vermelho carmim)
  - **Texto Neutro Secundário**: `[0.45, 0.45, 0.50, 1.0]` (Cinza ardósia)

#### 6.3. Padrão de Barra Inferior de Ação
Toda janela ScriptUI segue a seguinte ordem canônica de controles na base:
1. `[x] Live Preview em tempo real` (à esquerda)
2. `Espaçador elástico` (`alignment = ['fill', 'fill']`)
3. `[ Cancelar ]` (`name: 'cancel'`, restaura snapshot e fecha com código 0)
4. `[ ✓ Aplicar / Executar ]` (`name: 'ok'`, confirma modificações com código 1)

---

### 7. Esquadrão Multiagente de Manutenção & Reparo

O ecossistema conta com 4 subagentes especializados prontos para serem invocados:

1. **`illustrator-architect`**: Arquiteto sênior de UX e geometria; traduz dores de design em especificações técnicas e planeja a interface ScriptUI.
2. **`illustrator-es3-core`**: Desenvolvedor master especializado em ExtendScript ES3 estrito, algoritmos de alto desempenho e manipulação vetorial.
3. **`illustrator-refactor-medic`**: Especialista em ressuscitar scripts legados/antigos, eliminar erros de camadas bloqueadas e injetar Live Preview e snapshot ECC.
4. **`illustrator-qa-mcp`**: Auditor de qualidade que roda analisadores de sintaxe em Node.js e inspeciona visualmente pranchetas ativas via Illustrator Beta MCP.
