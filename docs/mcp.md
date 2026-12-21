# Servidor MCP (só leitura)

Desde 20/12/2026 (diagnóstico naia de 20/12: "Arquivos de agentes" 29/100). Deixa assistentes de IA consultarem o
conteúdo que o site já publica, por MCP. Não grava nada, não recebe dados pessoais e não envia mensagens.

| Endereço | O que é |
| --- | --- |
| `https://innerplacement.com.br/mcp` | Endpoint MCP (Streamable HTTP, só POST, resposta JSON, sem sessão) |
| `/mcp/server-card`, `/.well-known/mcp.json` e `/.well-known/mcp/server-card.json` | Server Card (mesmo arquivo, `application/mcp-server-card+json`) |
| `/.well-known/api-catalog` | Catálogo de APIs (RFC 9727, `application/linkset+json`) apontando para o MCP e para a OpenAPI da API REST |
| `/api/v1/…` | API REST só de leitura (GET, JSON), com os mesmos dados do MCP (seção abaixo) |
| `/api/v1/openapi.json` | Descrição OpenAPI 3.1 da API REST |
| `/.well-known/agents.json` | agents.json 0.1.0 (Wildcard): um fluxo por rota da API, apontando para a OpenAPI |
| `/.well-known/agent-skills/index.json` | Índice de Agent Skills (RFC de descoberta v0.2.0), gerado no build, com a skill `consultar-inner-placement` |
| `/.well-known/ai-catalog.json` | AI Catalog que anuncia o Server Card (descoberta por domínio) |

Arquivos: `public/mcp.php` (servidor), `public/consulta.php` (consultas comuns ao MCP e à API), `public/.well-known/mcp.json` e `ai-catalog.json`, regras no `public/.htaccess`.
Os dados (`mcp-dados.json`) são gerados a cada build por `tools/llms.mts`, das páginas publicadas, de `src/data/` e do
blog: ficam sempre iguais ao site. **Texto novo** só nas descrições das ferramentas e em `INSTRUCOES` (`mcp.php`).

Ferramentas: `listar_programas` (filtro `publico`: empresa/profissional), `buscar_perguntas_frequentes` (`termo`),
`buscar_artigos` (`termo`, `limite`), `quem_somos`, `manifesto`, `contato`.

Versões do protocolo: 2026-07-28 (sem handshake; `server/discover`; cabeçalhos conferidos contra o corpo) e as
legadas 2025-11-25, 2025-06-18 e 2025-03-26 (`initialize`). Ao mudar as versões, atualizar `mcp.php` e o Server Card.
Ao mudar ferramentas de forma incompatível, subir `VERSAO_SERVIDOR` e o `version` do Server Card juntos.

## API REST e agents.json

Desde 21/12/2026 (B1 do `docs/plano-naia-nota-maxima.md`). `public/api.php` responde em GET as rotas `programas`
(`publico`), `perguntas` (`termo`), `artigos` (`termo`, `limite`), `quem-somos`, `manifesto` e `contato`, sob
`/api/v1/`. Devolve **o mesmo JSON do `structuredContent` do MCP**: as duas portas usam `consultar()` de
`public/consulta.php`. Erros: 400 com `{"erro": "..."}`, 405 para métodos que não sejam GET/HEAD/OPTIONS; rota
desconhecida cai no 404 do site. `Cache-Control: public, max-age=600`, CORS aberto, `X-Robots-Tag: noindex`.

`public/api/v1/openapi.json` e `public/.well-known/agents.json` são arquivos estáticos, com as descrições das
ferramentas do MCP. **Ao mudar uma ferramenta no `mcp.php`** (nome, parâmetro, descrição, formato da resposta),
atualizar também a rota em `api.php`, a OpenAPI e o fluxo correspondente no agents.json (o `operationId` de cada ação
do agents.json precisa existir na OpenAPI).

Testado em 21/12/2026 num Apache 2.4 local com este `.htaccess` (sem a regra de HTTPS): as 8 consultas da API iguais
ao `structuredContent` do MCP, respostas válidas contra os esquemas da OpenAPI, agents.json válido contra o esquema
oficial (`agentsJson.schema.json` do repositório wild-card-ai/agents-json), e o `/mcp` com as mesmas respostas de
antes da separação do `consulta.php` (11 casos, byte a byte).

```bash
curl -s 'https://innerplacement.com.br/api/v1/artigos?termo=lideranca&limite=3'
```

## Agent Skills

Desde 21/12/2026 (B2 do plano naia). A skill `public/.well-known/agent-skills/consultar-inner-placement/SKILL.md`
ensina um agente a consultar a Inner pelo MCP, pela API e pelo llms.txt (texto aprovado pelo dono em 21/12/2026). O
índice `/.well-known/agent-skills/index.json` é gerado a cada build pela integração `agentSkills` do
`astro.config.mjs`: `name` e `description` vêm do cabeçalho do SKILL.md, e o `digest` é o sha256 dos bytes publicados.
O build falha se o `name` não for igual ao nome da pasta. O `.htaccess` serve o SKILL.md como `text/markdown`.
**Ao mudar ferramenta, rota ou endereço**, atualizar também o SKILL.md (texto novo passa pelo dono).

## WebMCP (no navegador)

Desde 21/12/2026, um script embutido no fim do `src/layouts/Base.astro` registra as mesmas ferramentas no agente de IA
do navegador, por `document.modelContext.registerTool()` (ou `navigator.modelContext`, nome antigo). Fica no HTML, e
não no `app.ts`, porque a naia só lê o HTML inicial (no `app.ts` ela marcou "Não detectado"). Ele lê a lista em
`tools/list` do `/mcp` e repassa cada chamada a `tools/call`: mudar uma ferramenta no `mcp.php` já muda o WebMCP.
Todas vão com `readOnlyHint: true`. Sem a API no navegador, nenhum pedido é feito ao `/mcp`. **Qualquer mudança no
script muda o hash exigido no CSP** (`public/.htaccess`); o build avisa qual é.

Testado em 21/12/2026 no Chromium 153 (que já traz a API): as 6 ferramentas aparecem em `getTools()` e
`executeTool()` devolve os dados do `/mcp`; sem a API, a página não chama o `/mcp`. Para conferir num navegador com a
API, no console da página: `(await document.modelContext.getTools()).map((t) => t.name)`.

## Conferir

```bash
curl -s -X POST https://innerplacement.com.br/mcp -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
npx @modelcontextprotocol/inspector   # Transport: Streamable HTTP, URL https://innerplacement.com.br/mcp
```

Testado antes da publicação com o SDK oficial 1.32.3 (era legada) e o `@modelcontextprotocol/client` 2.6.0 com
`versionNegotiation` em `auto` e `pin: 2026-07-28`, no PHP 8.3 e num Apache 2.4 com este `.htaccess`.
