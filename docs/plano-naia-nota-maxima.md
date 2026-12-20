# Plano: nota máxima no AI Readiness Check da naia

Criado em 20/12/2026. Relatório público: https://naia.today/ai-readiness-check/innerplacement.com.br
(o resultado fica em cache por 7 dias; use "Forçar cache" na página para medir de novo depois de cada fase).

Regra deste plano: só entra o que é verdadeiro e funciona. Nenhum arquivo anuncia capacidade que o site não tem,
nenhum dado é inventado, e texto novo visível ou para IAs passa pela aprovação do dono (texto do site passa pelos sócios).

## 1. Onde estamos

| Data | Nota | O que mudou |
| --- | --- | --- |
| 20/12/2026, manhã | 74 | Diagnóstico inicial |
| 20/12/2026, 13:19 | 81 | Datas no schema (frescor 33 → 100) e servidor MCP |
| 20/12/2026, 13:32 | 80 | Server Card no caminho da SEP-1649 e api-catalog (agentes 36 → 43), autocomplete (automação 75 → 100), Wikidata apagada fora do sameAs (entidade 82 → 40) |

Notas por check na leitura das 13:19:

| Check | Nota | Situação |
| --- | --- | --- |
| Arquivos de agentes | 36 | Falta agents.json e Agent Card; Server Card no caminho pedido entrou às 13:30 |
| Prontidão para automação | 75 | 1 de 4 campos com autocomplete; corrigido às 13:30 |
| SEO base | 80 | Title (55 caracteres), description (141), canonical e Open Graph corretos; a causa não aparece na leitura pública |
| Entidade e autoridade | 82 | Contava a Wikidata, que foi apagada em 29/11/2026; deve cair depois da correção |
| Bloqueio de crawlers | 85 | Nenhum bot bloqueado; a naia não confirma WAF por leitura pública |
| Dados estruturados | 92 | 8 tipos detectados; ações genéricas |
| Renderização inicial | 92 | 13 mil caracteres no HTML inicial |
| HTML semântico | 94 | 1 H1, 17 tags semânticas |
| Acessibilidade de imagens | 100 | |
| Frescor de conteúdo | 100 | |

Fora da nota, mas listados pela naia: Markdown para agentes e cabeçalhos Link (não medidos na leitura pública;
o relatório técnico do painel pago mede), API catalog, Agent skills, WebMCP, agents.json, Agent Card.
Citabilidade por bloco: 56/100 (sinal estrutural, fora da nota).

## 2. Fase B: código no site (Claude implementa, DiRenzo aprova e publica)

Cada item numa branch própria, testado localmente (PHP 8.3, Apache 2.4 com o `.htaccess`) e conferido em produção.

| # | Item | Por que é legítimo | Esforço | Texto novo? |
| --- | --- | --- | --- | --- |
| B1 | **API REST de leitura** (`/api/v1/programas`, `/perguntas`, `/artigos`, `/contato`), em PHP, com **OpenAPI 3.1**, e então **`/.well-known/agents.json`** apontando para ela; o `api-catalog` ganha o `service-desc` da OpenAPI | O agents.json pede uma superfície OpenAPI real; com a API ela existe. Mesmos dados do MCP (`mcp-dados.json`) | 1 dia | Descrições das rotas |
| B2 | **Agent Skills**: `/.well-known/agent-skills/index.json` (RFC da Cloudflare, v0.2.0) com uma skill `SKILL.md` que ensina um agente a consultar a Inner pelo MCP, pela API e pelo llms.txt | A skill descreve o que já existe; digest SHA-256 gerado no build | Meio dia | Sim, a skill inteira |
| B3 | **Markdown para agentes**: o build gera um `.md` por página (do mesmo HTML publicado, como o llms-full.txt) e o `.htaccess` entrega o `.md` quando o pedido traz `Accept: text/markdown`, com `Vary: Accept` | Mesmo conteúdo da página, em outro formato | 1 dia | Não |
| B4 | **Cabeçalhos Link** na home: `rel="api-catalog"`, llms.txt e Server Card | Só aponta para arquivos que existem | 2 horas | Não |
| B5 | **WebMCP**: as mesmas ferramentas de leitura registradas por `document.modelContext.registerTool()` em `src/scripts/app.ts`, só quando o navegador oferece a API | Experimental no Chrome (origin trial); sem custo para quem não tem a API | Meio dia | Descrições (as mesmas do MCP) |
| B6 | **Investigar SEO base (80) e dados estruturados (92)** antes de mexer: rodar o relatório técnico completo no painel da naia (pago) ou pedir à naia a regra exata | Sem a causa, qualquer mudança é chute | 1 hora + leitura | Depende |

Cuidados de produção comuns a B1 a B5: CSP do `.htaccess` (script novo exige hash), ModSecurity e LiteSpeed da
HostGator (testar POST, `Accept` e cabeçalhos Link no servidor real), e `docs/mcp.md` atualizado.

## 3. Fase C: Agent Card (A2A), decisão do dono

O Agent Card (`/.well-known/agent-card.json`; a naia pede `/.well-known/a2a/agent-card`) descreve um agente que
conversa pelo protocolo A2A. Só faz sentido com um agente real. Opções:

1. **Não publicar** (recomendado por enquanto): a Inner não oferece atendimento por agente.
2. **Agente determinístico**: responde perguntas com busca no FAQ e nas páginas, sem LLM. Barato, mas limitado.
3. **Agente com LLM**: responde com base no conteúdo do site. Tem custo por uso, exige chave de API guardada no
   servidor, moderação, limite de uso e menção na Política de Privacidade (LGPD). Precisa de aprovação dos sócios.

## 4. Fase D: autoridade fora do site (sócios e DiRenzo)

- **Wikidata** (o maior ganho disponível hoje: entidade caiu de 82 para 40 quando o item apagado saiu do sameAs, em
  20/12/2026; não recolocar o link morto para recuperar a nota): o item Q142326210 foi apagado em 29/11/2026 por falta de notabilidade. Um item novo só se sustenta com
  fontes independentes e confiáveis sobre a Inner (matérias em veículos de imprensa, publicações setoriais, eventos).
  Antes de recriar, juntar pelo menos duas ou três fontes assim. Quando existir, volta ao `sameAs`
  (`src/data/site.ts` e `Base.astro`).
- **Perfis oficiais coerentes**: mesmo nome ("Inner Placement"), descrição e link do site no LinkedIn, Instagram,
  Facebook, YouTube e Perfil da Empresa no Google.
- **Menções e citações externas**: entrevistas, artigos assinados pelos sócios em veículos de RH e carreira,
  participação em eventos. Isso não aparece na nota técnica, mas é o que faz as IAs citarem a marca.

## 5. Fase E: conteúdo (sócios aprovam)

- **Citabilidade** (fora da nota): respostas do FAQ que começam com "Depende do movimento" ou sem resposta direta
  na primeira frase pontuam baixo. Proposta: primeira frase que responde a pergunta, sem mudar o sentido. Precisa de
  aprovação, porque o FAQ é texto literal aprovado.
- **Data visível de atualização** nas páginas de programa e no FAQ (o schema já tem as datas).

## 6. Expectativa honesta

- A nota 100 depende de pesos que a naia não publica. Itens como "Bloqueio de crawlers" dependem de uma verificação
  de firewall que a leitura pública não faz, então podem não chegar a 100 por mais que o site esteja certo.
- Sem a Fase C (Agent Card), "Arquivos de agentes" provavelmente fica abaixo de 100.
- A nota mede prontidão, não resultado: não prova que as IAs citam a Inner. Para isso, acompanhar as menções nas
  respostas das IAs (naia Autopilot, plano pago) e o tráfego vindo de IAs no Analytics.

## 7. Ordem sugerida

1. Medir de novo hoje (efeito da publicação das 13:30).
2. B4 e B3 (rápidos, sem texto novo).
3. B1 (API e agents.json) e B2 (skill), com o texto aprovado pelo dono.
4. B6 (investigar SEO base e dados estruturados).
5. B5 (WebMCP), se o Chrome mantiver a API.
6. Fases D e E em paralelo, com os sócios.
7. Fase C só com decisão dos sócios.
