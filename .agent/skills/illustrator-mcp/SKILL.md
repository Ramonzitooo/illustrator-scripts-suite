---
name: illustrator-mcp
description: Guia de conexão, inspeção e testes automatizados com o Adobe Illustrator Beta via Model Context Protocol (MCP). Use para consultar documentos abertos, capturar previews visuais (PNG), verificar paletas de cores (Swatches), inspecionar hierarquia de camadas/objetos e executar preflight QA.
---

# Adobe Illustrator MCP — Guia de Integração e Testes

Este módulo integra o **Adobe Illustrator (Beta)** diretamente ao ambiente de IA através do protocolo **Model Context Protocol (MCP)** sobre HTTP local (`http://127.0.0.1:18412/v1/mcp`).

---

## 1. Status da Conexão

- **Host**: `127.0.0.1`
- **Porta**: `18412`
- **Endpoint**: `/v1/mcp`
- **Protocolo**: `Streamable HTTP / JSON-RPC 2.0`
- **Ferramentas Nativas Disponíveis**: 47 ferramentas

---

## 2. Configurações por Ferramenta de IA

### A. Antigravity (`~/.gemini/config/mcp_config.json`)
Configurado com suporte duplo (HTTP nativo e ponte STDIO via `mcp-remote`):
```json
{
  "mcpServers": {
    "illustrator": {
      "serverUrl": "http://localhost:18412/v1/mcp",
      "headers": {
        "Authorization": "Bearer <TOKEN>"
      }
    },
    "IllustratorMCP": {
      "$typeName": "exa.cascade_plugins_pb.CascadePluginCommandTemplate",
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "http://localhost:18412/v1/mcp",
        "--header",
        "Authorization: Bearer <TOKEN>"
      ],
      "env": {}
    }
  }
}
```

### B. Claude Code CLI
Execute no terminal:
```bash
claude mcp add --transport http --header "Authorization: Bearer <TOKEN>" --scope user illustrator http://localhost:18412/v1/mcp
```

### C. Cursor (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "illustrator": {
      "url": "http://localhost:18412/v1/mcp",
      "headers": {
        "Authorization": "Bearer <TOKEN>"
      }
    }
  }
}
```

---

## 3. Principais Ferramentas Disponíveis para Testes

| Ferramenta | Finalidade | Aplicação nos Scripts |
| :--- | :--- | :--- |
| `CapturePreview` | Captura renderização PNG do canvas ou prancheta em tempo real | Validar visualmente o resultado do script em 8ms |
| `GetSwatches` | Lê todas as paletas e cores do documento ativo | Testar leitura e mapeamento de cores no `Color Shuffler` |
| `GetCanvasStructure` | Mapeia árvore de camadas e contagem de nós | Verificar se grupos e camadas (`BentoGrid`, `QR Codes`) foram criados corretamente |
| `FindObjects` | Busca objetos por cor, tipo, espessura e bounds | Validar distribuição matemática de cores e proporções |
| `RunPreflightChecks` | Inspeção de QA profissional (cores, fontes, bleed, objetos fora da prancheta) | Garantir conformidade para impressão e exportação |
| `ListDocuments` | Lista documentos abertos, perfis de cor e pranchetas | Detectar contexto antes de executar qualquer script |
| `SelectObjects` | Seleciona objetos específicos via UUID | Automatizar seleção de vetores para testes unitários |
