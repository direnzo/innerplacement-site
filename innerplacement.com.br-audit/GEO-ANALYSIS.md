# Análise GEO: innerplacement.com.br (08/12/2026)

Base de comparação: `findings/geo.md` (09/11/2026). Leitura de produção, 30 URLs do sitemap. Nada foi alterado no site.

## 1. Nota

**65/100** (era 58). Estimativa por julgamento, não medição.

| Dimensão | Peso | 09/11 | 08/12 |
|---|---:|---:|---:|
| Citabilidade | 25% | 58 | 66 |
| Estrutura | 20% | 68 | 78 |
| Multimodal | 15% | 35 | 40 |
| Autoridade e marca | 20% | 38 | 45 |
| Acesso técnico | 20% | 85 | 90 |

## 2. Plataformas

Sem nota: não há ferramenta de medição nesta sessão.

- Relatório semanal de 06/12: marca em 0 de 2 execuções em IA, domínio citado 0 vezes.
- Busca do Claude Code em 08/12 (índice US, uma execução por consulta): Inner ausente em 3 de 3, inclusive na busca pelo nome. Dominam oHub, InfoMoney, Monitor Mercantil, Orientha, Stato, Connection HR.
- Search Console (06/11 a 03/12): "inner placement" em posição 1,1 a 1,4. O Google reconhece a marca; consultas não-marca quase sem cliques.

## 3. Acesso de robôs (User-Agent testado desta máquina)

Busca e citação: OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot e Applebot respondem 200.

Treino: GPTBot, ClaudeBot e Google-Extended respondem 200. CCBot responde **406** (ModSecurity), apesar de liberado no `robots.txt`.

Usuário: ChatGPT-User e Claude-User respondem 200.

## 4. llms.txt

`/llms.txt` e `/llms-full.txt` presentes. O primeiro não aponta para o segundo. Sem peso para o Google.

## 5. Marca fora do site

Continua sendo o principal limite. Wikipedia, Wikidata, Reddit, LinkedIn e YouTube não foram medidos de novo nesta rodada.

## 6. Citabilidade

- Resolvido: a página de outplacement para empresas abre com a definição de outplacement e do Transition.
- Aberto: o dado "86% recolocados, em média, em 4,5 meses" não aparece nela (pendente dos sócios).
- Aberto: estatísticas sem fonte confirmada ou descritas de forma diferente do estudo. Verificação e proposta em `proposta-estatisticas.md` (aguarda os sócios). O percentual de `sou-bom-no-que-faco…` é exemplo de currículo, não estatística.

## 7. Renderização

HTML estático, conteúdo disponível sem JavaScript. O problema das respostas com `display:none` não se repete.

## Desde 09/11

Resolvidos: definição na Transition, autoria com `Person` (10 posts; 2 como organização), descrições duplicadas, `lastmod` nos posts, imagens sem `alt`, URLs antigas com 301 e CSP da produção igual à do repositório (pendência alta de 01/12 no `ACTION-PLAN.md`).

## 8. Cinco ações de maior impacto

1. **Presença externa** (sócios): perfil no oHub, Reclame Aqui se houver quem responda, artigos assinados. Roteiro em `docs/presenca-externa.md`.
2. **Bing Webmaster Tools** (dono): não confirmei se foi feito.
3. **Números autorizados na página de outplacement** e página "Como escolher uma consultoria de outplacement" (aprovação dos sócios).
4. **Tirar `/busca/` do índice** (código, achado novo): está no sitemap, sem `noindex`, e repete o texto do site. Ajustar o filtro em `astro.config.mjs` e a meta da página.
5. **`VideoObject`** (código): há vídeos em `/depoimentos/`, `/para-voce/next-level/` e na página de outplacement, sem schema.

## 9. Schema

Presentes: `ProfessionalService`, `Service`, `FAQPage`, `BlogPosting`, `Person`, `BreadcrumbList`. Falta `VideoObject`, com título, miniatura e data reais de cada vídeo.

## 10. Reformatação (exige aprovação)

Tabela Platinum x Focus e parágrafo-resposta no início dos artigos. Já está em "Depende dos sócios" no `ACTION-PLAN.md`.

## Papel das redes sociais (mLabs ou Metricool)

Divulgar os posts ajuda a gerar visitas e menções. Não substitui fontes de terceiros.
