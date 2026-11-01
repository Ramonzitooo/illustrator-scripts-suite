# Gerador QR Pro — v4.5.0 Gold Standard Edition

> Gerador de códigos QR vetoriais puros (ISO/IEC 18004) em ExtendScript para Adobe Illustrator, projetado para pré-impressão offset/digital, embalagens, crachás em lote e comunicação visual.

---

## 🚀 Destaques da Versão 4.5 Gold Standard

- **Blindagem de Payload PIX (Norma EMVCo / BACEN)**:
  - Sanitização automática de diacríticos/acentos para ASCII puro nos campos de beneficiário e cidade.
  - Suporte a valores monetários com vírgula ou ponto (`"50,90"` ou `"50.90"`) e cálculo `CRC16-CCITT` inviolável.
- **Preservação de Cores Especiais (`SpotColor` / Pantone)**:
  - Ao escolher uma amostra do documento (*Swatches*), preserva a referência nativa `SpotColor` nos módulos do QR Code, mantendo a chapa de separação Pantone intacta na saída para gráfica.
- **Preto Puro CMYK (`C:0 M:0 Y:0 K:100`)**:
  - Em documentos CMYK, gera códigos em canal único K:100% por padrão, evitando erro de registro em impressão offset.
- **Encaixe Automático na Seleção (*Fit to Selection*)**:
  - Se houver um objeto selecionado na prancheta, permite encaixar e posicionar o QR Code exatamente nas coordenadas e dimensões da seleção.
- **Modo Lote CSV com *Master Group* e Coordenadas Globais Exatas**:
  - Leitura forçada em `UTF-8` com remoção de BOM `\uFEFF` e detecção automática de linha de cabeçalho.
  - Agrupamento atômico em `QR_Lote_Master` para desfazer (`Ctrl+Z`) todo o lote em um único passo e posicionamento preciso das legendas abaixo de cada código.
- **Memória Persistente de Preferências Independente**:
  - Salva e restaura cores customizadas (`customFg`, `customBg`), estilo de módulo, tamanho e margem via arquivo JSON de configuração.

---

## 🎯 11 Tipos de Conteúdo Suportados

| Tipo | Campos | Padrão Gerado |
|---|---|---|
| **WhatsApp** | Telefone (DDI+DDD) + Mensagem | `https://wa.me/...` |
| **URL** | Endereço Web | `https://...` |
| **PIX** | Chave, Nome, Cidade, Valor, TxID | Payload EMVCo BR Code + `CRC16` |
| **Wi-Fi** | SSID, Senha, Autenticação (`WPA`/`WEP`), Oculta | `WIFI:T:WPA;S:...;P:...;;` |
| **Contato** | Nome, Telefone, E-mail, Empresa, Cargo, Site | `BEGIN:VCARD` (`vCard 3.0`) |
| **E-mail** | Destinatário, Assunto, Corpo | `mailto:...` |
| **SMS** | Telefone, Mensagem | `smsto:...` |
| **Telefone** | Telefone com DDI+DDD | `tel:+...` |
| **Local** | Latitude, Longitude | `geo:lat,lng` |
| **Evento** | Título, Início, Fim, Local, Descrição | `BEGIN:VCALENDAR` (`VEVENT`) |
| **Texto** | Texto Livre | UTF-8 direto |

---

## 📋 Como Usar

1. No Adobe Illustrator, acesse **Arquivo → Scripts → Outro Script...** (`Ctrl + F12` / `Cmd + F12`).
2. Selecione `src/gerador_qr_illustrator.jsx`.
3. Escolha o tipo de conteúdo ou ative o **Modo Lote (CSV)** (veja exemplo em [`exemplos/exemplo_lote.csv`](exemplos/exemplo_lote.csv)).
4. Configure tamanho em `mm` (aceita vírgula ou ponto), estilo de módulos (*Quadrados*, *Arredondados* ou *Pontos*), cores e logotipo central opcional.
5. Clique em **Gerar QR Code**.
