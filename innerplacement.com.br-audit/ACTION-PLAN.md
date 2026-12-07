# Plano de ação SEO: innerplacement.com.br

Atualizado em 01/12/2026. Base: `FULL-AUDIT-REPORT.md` (09/11/2026), com os códigos A e M, e relatório técnico do Naia (09/11/2026), com os códigos CORE, SEC e similares. O que já foi feito está no histórico do git.

## Retomada da auditoria — 01/12/2026

Verificação somente leitura do repositório e da produção. O HSTS de um ano e a CSP aplicada já estão no deploy; `/index.html`, `/blog/index.html`, `/contato/index.html` e `/sitemap.xml` redirecionam em um salto. A produção responde 200 na home com `Content-Security-Policy` e `Strict-Transport-Security: max-age=31536000`. O índice do sitemap inclui `<lastmod>2026-11-27</lastmod>`, e as URLs de posts têm `<lastmod>` individual (M8 implementado); páginas institucionais não têm data.

**Pendência alta na configuração servida:** os hashes da CSP enviados pela produção não correspondem aos scripts embutidos no build de 29/11. O cabeçalho público lista `TjxvZtPYCDOz1XI30cuCVEVEC3nk3gNzfdvOt2KHU+4=` e `9+0Kjq7mr+IC/ZYXlFVXytcAqJeRahQw/pCt9ZtgWIQ=`, enquanto `public/.htaccess` e `dist/.htaccess` listam `dD+3Z32AuLyvYlEc3lysZRamK9cAoy3qCDJTu2PhQ4Q=` e `i6X+zIVDHGsCqyMnR0hvxMh5vudLQWCgvJmtmnhL/wA=`. O workflow do GitHub para o commit `35c3b2f` concluiu com sucesso em 29/11 e o log registra o envio do `.htaccess`; portanto, o arquivo-fonte já está correto e um novo deploy idêntico não deve ser tratado como solução. A hipótese agora é uma regra herdada ou um cabeçalho definido no proxy/vhost. Conferir a configuração ativa da hospedagem, remover/substituir a CSP antiga e validar o cabeçalho público e o carregamento do GTM após o ajuste. O script de publicação agora exige que a política HTTP da home corresponda exatamente à política de `public/.htaccess`, para detectar CSP antiga ou duplicada.

## Depende dos sócios

| Item | Decisão | Como saber se falhou | Indicador |
|---|---|---|---|
| A4 | Acrescentar frase de definição em Next Level e Executive Alignment, como já feito na Transition | Sem ganho em consultas genéricas em 12 semanas | Consultas não-marca por página |
| M3 (parte) | Aprovar módulo "Leia também" nas páginas de programa (`findings/cluster.md`, seção 6) | Páginas de programa seguem sem link para posts | Links internos por página |
| M6 | Confirmar ou remover as fontes das estatísticas dos posts | Estatísticas sem fonte seguem no ar | Leitura dos posts |
| M11 | Unificar as duas versões do método e revisar posts antigos | Duas versões seguem no ar | Leitura das páginas |
| Conteúdo | Aprovar novos posts sobre outplacement executivo e Executive Alignment, que têm 0 posts de apoio (`findings/cluster.md`) | Hubs seguem sem satélites | Consultas não-marca por hub |
| Páginas-pilar | Aprovar "O que é outplacement", "Quanto custa e quanto dura" e "Outplacement x coaching x recolocação" | Consultas informativas seguem sem página de destino | Consultas não-marca por página |
| Perguntas da Naia (12/11/2026) | Levar "86% recolocados em 4,5 meses" e os outros 2 números autorizados à página de Outplacement; dizer se o atendimento é remoto, presencial ou ambos; aprovar a página "Como escolher uma consultoria de outplacement"; decidir se a Inner quer aparecer para demissão em massa (`findings/ia-visibilidade-2026-11-12.md`) | Inner segue fora das respostas das perguntas de alta aderência | Prompts ativos no painel da Naia |
| Formato dos posts e páginas finas | Aprovar parágrafo-resposta de 40 a 60 palavras no início dos artigos, listas, tabela Platinum x Focus e conteúdo para `/e-book/` e `/manifesto/` | Artigos seguem sem resposta direta no início | Trechos em destaque e citações em buscas por IA |

## Depende de servidor ou de contas

| Item | Ação | Como saber se falhou | Indicador |
|---|---|---|---|
| M4 | Pedir ao suporte da hospedagem uma exceção no ModSecurity para CCBot e Amazonbot, sem desligá-lo no domínio. Causa confirmada em 10/11/2026 pela página de erro. A conta não tem o recurso de ModSecurity no cPanel, e as regras só são legíveis com root. O User-Agent curto `Mozilla/5.0` também recebeu 406 em 10/11/2026: citar no chamado | `curl` com o User-Agent segue em 406 | Status em `/robots.txt` |
| M14 | Verificar o Perfil da Empresa no Google, com o mesmo NAP do site | Perfil sem vínculo com o site | `hasMap` e `sameAs` no schema |
| M16 | Revisar as tags no GTM e medir o INP real | Tarefas longas seguem acima de 450 ms | INP no CrUX |
| Fase 4 | Conectar credenciais gratuitas do Google às próximas auditorias | Auditoria sem dados reais | Search Console, CrUX e PageSpeed |
| Presença externa | Wikidata e menções em imprensa do setor, nessa ordem | Entidade sem corroboração externa | Citações em buscas por IA |
| Visibilidade em IA (12/11/2026) | Em 8 consultas de busca usada por IA, incluindo "Inner Placement consultoria carreira" e `innerplacement.com.br`, a marca não apareceu nenhuma vez. As respostas citam oHub, Reclame Aqui, artigos de opinião (Monitor Mercantil, Exame, InfoMoney) e marcas grandes (Stato Intoo, LHH, Korn Ferry, IBRA, Orientha, Thomas Case). IndexNow automático na publicação desde 12/11/2026. Roteiro e dados para cadastro em `docs/presenca-externa.md`. Ordem sugerida: Bing Webmaster Tools (alimenta ChatGPT e Copilot) com o sitemap; perfil no oHub nas categorias outplacement e recolocação, em SP e Curitiba; página da empresa no LinkedIn e no Reclame Aqui; artigos assinados pelos sócios em veículos de negócios | Marca segue ausente nas mesmas consultas em 8 semanas | Menções da marca nas consultas de `findings/ia-visibilidade-2026-11-12.md` |
| HTTP/2 | Pedir à hospedagem HTTP/2 (e Brotli, se houver), no mesmo chamado do M4; texto pronto em `docs/presenca-externa.md`. O servidor responde só em HTTP/1.1, o que o Lighthouse aponta no `/blog/` | `curl --http2` segue em 1.1 | `%{http_version}` |

## Agenda

| Quando | Ação |
|---|---|
| Concluído em 01/12/2026 | SEC-02: HSTS de 1 ano sem `includeSubDomains`, confirmado no cabeçalho de produção |
| Em investigação desde 01/12/2026 | SEC-03: CSP ativa, mas o cabeçalho público ainda traz hashes antigos embora o workflow tenha enviado o `.htaccess` correto. Conferir configuração herdada/proxy/vhost; o script de publicação agora falha se os hashes ativos não corresponderem ao build |
| Agora que a Fase 1 está no ar | Criar nova baseline de drift, mantendo a do WordPress |
| 04/01/2027 | Rever cliques não-marca, páginas indexadas e 404. Se houver queda, conferir antes as atualizações do Google no período |
| Antes de ativar campanhas | Rever o bloqueio de `AdsBot` no `robots.txt` |

## Descartado (não reabrir sem fato novo)

| Item | Motivo |
|---|---|
| M9 e PERF-07, CSS externo | Cerca de 14 KB comprimidos por página, com pedido bloqueante na primeira visita |
| M12 (parte), `/wp-content/uploads/*` | O Search Console só mostra links externos para a home |
| CIT-02 e CIT-08, reescrever a home para ganhar nota | O texto é literal da documentação aprovada, e só há três números autorizados |
| ACC-21, versão em Markdown | O site já tem `llms.txt` e `llms-full.txt`, e o ganho é incerto |
| ACC-23 e ACC-24, WebMCP e `/.well-known` | O site não tem busca, API nem servidor MCP para declarar |
