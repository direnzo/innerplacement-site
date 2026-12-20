# Servidor MCP (só leitura)

Desde 20/12/2026 (diagnóstico naia de 20/12: "Arquivos de agentes" 29/100). Deixa assistentes de IA consultarem o
conteúdo que o site já publica, por MCP. Não grava nada, não recebe dados pessoais e não envia mensagens.

| Endereço | O que é |
| --- | --- |
| `https://innerplacement.com.br/mcp` | Endpoint MCP (Streamable HTTP, só POST, resposta JSON, sem sessão) |
| `/mcp/server-card`, `/.well-known/mcp.json` e `/.well-known/mcp/server-card.json` | Server Card (mesmo arquivo, `application/mcp-server-card+json`) |
| `/.well-known/api-catalog` | Catálogo de APIs (RFC 9727, `application/linkset+json`) apontando para o MCP |
| `/.well-known/ai-catalog.json` | AI Catalog que anuncia o Server Card (descoberta por domínio) |

Arquivos: `public/mcp.php` (servidor), `public/.well-known/mcp.json` e `ai-catalog.json`, regras no `public/.htaccess`.
Os dados (`mcp-dados.json`) são gerados a cada build por `tools/llms.mts`, das páginas publicadas, de `src/data/` e do
blog: ficam sempre iguais ao site. **Texto novo** só nas descrições das ferramentas e em `INSTRUCOES` (`mcp.php`).

Ferramentas: `listar_programas` (filtro `publico`: empresa/profissional), `buscar_perguntas_frequentes` (`termo`),
`buscar_artigos` (`termo`, `limite`), `quem_somos`, `manifesto`, `contato`.

Versões do protocolo: 2026-07-28 (sem handshake; `server/discover`; cabeçalhos conferidos contra o corpo) e as
legadas 2025-11-25, 2025-06-18 e 2025-03-26 (`initialize`). Ao mudar as versões, atualizar `mcp.php` e o Server Card.
Ao mudar ferramentas de forma incompatível, subir `VERSAO_SERVIDOR` e o `version` do Server Card juntos.

## Conferir

```bash
curl -s -X POST https://innerplacement.com.br/mcp -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
npx @modelcontextprotocol/inspector   # Transport: Streamable HTTP, URL https://innerplacement.com.br/mcp
```

Testado antes da publicação com o SDK oficial 1.32.3 (era legada) e o `@modelcontextprotocol/client` 2.6.0 com
`versionNegotiation` em `auto` e `pin: 2026-07-28`, no PHP 8.3 e num Apache 2.4 com este `.htaccess`.
