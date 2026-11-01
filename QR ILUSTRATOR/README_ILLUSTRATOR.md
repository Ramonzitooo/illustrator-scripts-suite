# Gerador QR Pro — Adobe Illustrator Script v4.0

Script profissional em ExtendScript para Adobe Illustrator que gera códigos QR vetoriais puros de alta fidelidade para design gráfico, comunicação visual e pré-impressão.

---

## 🚀 Novidades da Versão 4.0

- **Suporte Nativo a CMYK (K=100% Puro)**: Detecção automática do espaço de cor do documento. No modo CMYK, utiliza preto de canal único (`C:0 M:0 Y:0 K:100`), evitando o registro incorreto e o borrado do preto composto (*Rich Black*) em impressão offset ou digital.
- **Caminhos Compostos (*Compound Paths*)**: Unificação dos módulos em um único caminho vetorial. Deixa o documento leve, fácil de colorir com um clique e 100% pronto para plotters de recorte e corte a laser.
- **Formatos Modernos de Módulos**: Escolha entre **Quadrados Clássicos**, **Cantos Arredondados** ou **Círculos / Pontos**.
- **Olhos Clássicos Protegidos**: Mantém os três padrões de localização (*Finder Patterns*) com leitura garantida por qualquer aplicativo de câmera.
- **Fundo Transparente**: Opção para gerar apenas os módulos vetoriais, sem a caixa branca de fundo.
- **Novo Tipo: Evento (iCalendar / VEVENT)**: Cria eventos de calendário compatíveis diretamente com Apple Agenda e Google Agenda.
- **Importação Direta de Logotipo**: Selecione arquivos vetoriais ou imagens (`.ai`, `.eps`, `.svg`, `.png`, `.jpg`), com auto-redimensionamento e opção de badge de proteção central.
- **Centralização Inteligente**: Posicionamento automático no centro exato da prancheta ativa (*Active Artboard*).
- **Modo Lote (CSV) com Legendas**: Insira legendas editáveis abaixo de cada QR code do lote e controle número de colunas e espaçamento.
- **Memória de Preferências**: Suas configurações favoritas (tamanho, cores, estilos) ficam salvas automaticamente para a próxima execução.

---

## 📋 Como Usar

### Instalação

1. Mantenha o arquivo `gerador_qr_illustrator.jsx` em uma pasta acessível (ou na pasta de Scripts do Illustrator: `Presets/Scripts`).
2. No Adobe Illustrator: **Arquivo → Scripts → Outro Script...** (Ctrl+F12 / Cmd+F12).
3. Selecione `gerador_qr_illustrator.jsx`.

### Uso Básico

1. Abra ou crie um documento no Illustrator.
2. Execute o script.
3. Selecione o **Tipo de Conteúdo** desejado.
4. Preencha os campos específicos.
5. Ajuste tamanho (mm), margem, formato dos módulos e cores (CMYK ou RGB conforme seu documento).
6. Clique em **Gerar QR Code**.

---

## 🎯 Tipos de QR Suportados

| Tipo | Entrada / Campos | Formato do Payload |
|------|------------------|-------------------|
| **WhatsApp** | Telefone com DDI + DDD | `https://wa.me/5511987654321` |
| **URL** | Endereço Web | `https://seusite.com.br` |
| **PIX** | Chave, Beneficiário, Cidade, Valor | Payload EMV / BR Code com CRC16 |
| **Wi-Fi** | SSID, Senha, Segurança, Oculta | `WIFI:T:WPA;S:Rede;P:Senha;;` |
| **Contato** | Nome, Telefone, E-mail, Empresa | `BEGIN:VCARD` (vCard 3.0) |
| **E-mail** | Destinatário, Assunto, Mensagem | `mailto:dest@email.com?subject=...` |
| **SMS** | Telefone, Mensagem | `smsto:11987654321:Texto` |
| **Telefone** | Telefone com DDI + DDD | `tel:+5511987654321` |
| **Local** | Latitude e Longitude | `geo:-23.550520,-46.633308` |
| **Evento** | Título, Início, Fim, Local, Pauta | `BEGIN:VCALENDAR` (iCal / VEVENT) |
| **Texto** | Texto livre ou caracteres especiais | String bruta UTF-8 |

---

## ⚙️ Configurações & Personalização

### Aparência e Vetorização
- **Tamanho (mm)**: Largura e altura final do QR Code.
- **Margem (módulos)**: Zona de silêncio ao redor (padrão: 4 módulos conforme ISO).
- **Estilo Módulos**:
  - *Quadrados (Padrão)*: Módulos tradicionais retangulares.
  - *Arredondados*: Cantos suaves e modernos.
  - *Círculos / Pontos*: Efeito pontilhado refinado.
- **Cores Adaptativas**:
  - Em documentos **CMYK**: Preset rápido para *Preto Puro 100% K*, *Branco*, etc.
  - Em documentos **RGB**: Paleta RGB completa (0-255).
- **Fundo Transparente**: Desativa o quadrado de fundo.
- **Caminho Composto (*Compound Path*)**: Ativado por padrão para facilitar a edição em massa e corte em plotter.

### Logotipo
- **Reservar centro**: Aumenta o nível de correção de erro para **ECL H** (30% de redundância) e abre a área central.
- **Recorte**: Círculo, Quadrado Arredondado ou Sem Badge (vazado).
- **Carregar Logo**: Importa e centraliza seu arquivo vetorial ou imagem proporcionalmente.

---

## 📦 Modo Lote (Batch CSV)

Gere dezenas ou centenas de QR Codes automaticamente distribuídos em grade:

1. Marque **Ativar Modo Lote**.
2. Clique em **Carregar CSV...** e escolha seu arquivo `.csv`.
3. Ajuste o número de **colunas na grade** e o **espaçamento em mm**.
4. Marque **Adicionar legenda em texto sob o QR** para identificar cada código.
5. Clique em **Gerar QR Code**.

### Modelo de CSV (`exemplo_lote.csv`):
```csv
WhatsApp,11987654321
PIX,chave@email.com
URL,https://example.com
Email,contato@empresa.com
WiFi,MinhaRede|Senha123|WPA
Contato,Ramon Cavalcanti|11999998888|contato@empresa.com|Studio Design
Telefone,1133334444
SMS,11987654321|Olá!
Local,-23.550520|-46.633308
Evento,Conferência Tech|2026-04-25|São Paulo|Abertura oficial
Texto,Código especial: PROMO2026
```

---

## 🔧 Especificações Técnicas

- **Linguagem**: ExtendScript (ES3/ES5 compatível com motor Adobe ScriptUI).
- **Compatibilidade**: Adobe Illustrator CC 2019 até 2025+ (Windows e macOS).
- **Motor QR**: ISO/IEC 18004 com modos de bytes, cálculo BCH e Reed-Solomon (versões 1 a 20).
- **Saída**: Vetor nativo puro (caminhos, caminhos compostos e texto editável).

---

**Desenvolvido por**: Ramon Cavalcanti  
**Versão**: 4.0.0 Pro  
