# Nuvem de Palavras Pro (v2.0.0 Master Edition)

> Gerador paramétrico e estocástico de nuvens de palavras tipográficas e vetorizadas no Adobe Illustrator, com Live Preview em tempo real, Modo Logo Central com zona de exclusão protegida, leitura de fontes do documento, empacotamento em Espiral de Arquimedes, colisão AABB e conversão em curvas.

---

## 1. Visão Geral

O **Nuvem de Palavras Pro v2.0** transforma o Adobe Illustrator em uma estação avançada de tipografia generativa e arte editorial. Desenvolvido sob os princípios da **Engenharia Defensiva (ECC)** e **Karpathy (Primeiros Princípios)**, o script elimina o fluxo "às cegas" por meio de **Live Preview em tempo real** e introduz o **Modo Logo Central**, permitindo que marcas, ícones e ilustrações centrais sirvam de núcleo para a distribuição das palavras sem sobreposição.

---

## 2. Recursos Principais (Master Edition)

### 2.1. Live Preview Dinâmico & Re-Seed Estocástico
- **Live Preview na Prancheta**: Visualize as alterações de tipografia, tamanho, rotação, respiro e cores instantaneamente em uma camada temporária autolimpante (`__Nuvem_Preview_Temp__`).
- **Cancelamento Atômico (ECC)**: Ao clicar em *Cancelar* ou teclar `Esc`, a pré-visualização é removida na hora, mantendo o documento 100% idêntico ao estado prévio.
- **Botão `[ 🎲 Nova Distribuição (Re-Seed) ]`**: Re-sorteia os ângulos polares e sementes estocásticas com 1 clique, gerando novas variações de composição sem precisar fechar e reabrir o diálogo.

### 2.2. Modo Logo Central & Zona de Exclusão Protegida
- **Detecção Automática da Seleção**: Se você selecionar um logotipo, ícone ou grupo vetorial antes de abrir o script, ele é detectado automaticamente como o núcleo central.
- **Ancoragem Geométrica ao Centroide do Logo**: A espiral de Arquimedes inicia sua semeadura a partir do centro do logotipo.
- **Barreira de Colisão Inegociável**: O logotipo é inserido na lista de obstáculos com uma **Margem de Respiro do Logo** configurável (ex: 15 pt a 30 pt). Nenhuma palavra penetra o espaço da sua marca, criando uma órbita tipográfica perfeita ao redor do símbolo.

### 2.3. Tipografia Inteligente & Fontes do Documento
- **★ Fontes Usadas no Documento**: O script escaneia o documento ativo e posiciona as famílias tipográficas já em uso no topo do seletor, garantindo consistência imediata com a identidade visual do projeto.
- **Lista Curada do Sistema**: Lista até 120 fontes do sistema (Myriad, Montserrat, Helvetica, Futura, etc.) com renderização rápida e sem congelamento do ScriptUI.
- **Conversão em Curvas Automática (`Create Outlines`)**: Opção para vetorizar nativamente todas as palavras ao confirmar a geração (`tf.createOutline()`), deixando a arte pronta para gráfica ou corte a laser.

### 2.4. Escalas & Profundidade Editorial
- **Escala Logarítmica vs. Linear**:
  - *Logarítmica (Recomendada)*: Suaviza a discrepância entre a palavra líder e termos secundários, garantindo harmonia visual:
    $$\text{size} = \text{minSize} + (\text{maxSize} - \text{minSize}) \cdot \frac{\ln(\text{freq}) - \ln(\text{minFreq})}{\ln(\text{maxFreq}) - \ln(\text{minFreq})}$$
  - *Linear*: Relação estrita e proporcional à frequência absoluta.
- **Profundidade por Opacidade**: Mapeia palavras líderes em 100% de opacidade e suaviza gradualmente os termos de apoio para 65%–80%, criando contraste de planos e hierarquia de leitura.
- **Rotação Ortogonal**: Alternância harmônica entre 0° (horizontal) e 90° (vertical com 25% de probabilidade).

### 2.5. Tokenização & Dicionário de Stop Words em Português
- Dicionário nativo com mais de 250 termos em português (artigos, preposições, conjunções, pronomes, formas verbais comuns e advérbios).
- Preservação estrita de acentos da língua portuguesa (`Á, À, Â, Ã, É, Ê, Í, Ó, Ô, Õ, Ú, Ç`).
- **Campo de Palavras Extras a Excluir**: Permite digitar termos específicos separados por vírgula (ex: `CLIENTE, 2026, R$`) para filtragem personalizada na hora.

---

## 3. Instruções de Execução

1. Abra ou crie um arquivo no **Adobe Illustrator**.
2. *(Opcional)* Selecione seu logotipo ou ícone na prancheta caso deseje usá-lo como núcleo central.
3. Acesse: **Arquivo → Scripts → Outro Script...** (`Ctrl + F12` no Windows / `Cmd + F12` no macOS).
4. Selecione:
   ```
   NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx
   ```
5. Experimente parâmetros no Live Preview, clique em **🎲 Nova Distribuição** para testar variações e confirme em **✓ Gerar Definitivo**.

---

## 4. Engenharia Defensiva & Especificações

| Critério | Especificação Técnica |
|---|---|
| **Linguagem** | ExtendScript ES3 estrito (compatível com CS6 até CC 2026). |
| **Camada Definitiva** | `"Nuvem de Palavras"` encapsulada no `"Grupo Nuvem de Palavras"`. |
| **Camada de Preview** | `"__Nuvem_Preview_Temp__"` (autolimpante, zero lixo no arquivo). |
| **Teto Anti-Freeze** | 400 tentativas por palavra para evitar loops infinitos. |
| **Padrão de Cor** | Suporte a CMYK (K:100% ou separação) e RGB, com leitura direta de *Swatches*. |
