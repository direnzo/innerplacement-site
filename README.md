# Inner Placement — site v2

Site da Inner Placement, estático, fora do WordPress: Astro 7 + Tailwind CSS 4 + Alpine.js.
No ar em <https://innerplacement.com.br/> desde 09/11/2026.

O site atual em WordPress (clone Docker, melhorias de SEO/GEO/performance, deploy em produção)
fica no repositório `innerplacement`, que será congelado quando esta versão entrar no ar.

## Comandos

- `npm install`
- `npm run dev` — servidor local
- `npm run build` — gera o site estático em `dist/` (é o conteúdo de `dist/` que sobe para a hospedagem)
- `python3 tools/versao-teste.py` — gera `teste/index.html`, a versão de testes num arquivo só
- `node --experimental-strip-types tools/compartilhamento.mts` — gera as imagens de compartilhamento em `public/og/` (rodar de novo quando mudar título ou ilustração de uma página)
- `llms.txt` (índice) e `llms-full.txt` (texto das páginas de serviço + FAQ + blog) são gerados em `dist/` no fim de cada build por `tools/llms.mts` (chamado em `astro.config.mjs`); não há cópia em `public/`
- `python3 tools/build-v2-teste.py` — depois do `npm run build`, gera `dist-v2-teste/` (e `.zip`) para a subpasta `/v2-teste/`: links com prefixo, `noindex, nofollow` em todas as páginas, sem canonical e sem o `.htaccess` de produção. É o que sobe para `~/innerplacement/v2-teste/` no servidor (a raiz do site é `~/innerplacement`, não `public_html`)
- `node tools/migracao/migrar-blog.mjs` — migração única dos posts do WordPress (já feita em 01/10; rodar de novo sobrescreve edições). `npm install` em `tools/migracao/` antes
- `tools/publicar-producao.sh [--simular]` — build + backup no servidor (`~/backups-producao/`) + envio para a raiz + conferência das páginas; roda sozinho no GitHub Actions a cada commit na `main`
- `node --experimental-strip-types tools/bing/indexacao.mts [--simular]` — confere pela API do Bing Webmaster Tools o rastreamento das páginas do sitemap e pede indexação das pendentes; roda toda segunda no GitHub Actions (`.github/workflows/bing-indexacao.yml`, segredo `BING_WEBMASTER_API_KEY`). Detalhes em `docs/presenca-externa.md`, seção 1.1
- `tools/publicar-v2-teste.sh [--simular]` — (fora de uso desde a troca de 09/11/2026) build + variante + backup no servidor (`~/backups-v2-teste/`) + envio só para `v2-teste/` + conferência das páginas online. Exige a chave `inner-v2` destravada (comando no topo do script). O mesmo script roda sozinho no GitHub Actions a cada commit na `main` (`.github/workflows/publicar.yml`), com uma chave de publicação própria guardada nos segredos do repositório

## Onde mexer

- Conteúdo é literal da documentação funcional aprovada pelos sócios, em `src/data/`.
- Texto dos botões principais: `src/data/site.ts`, constantes `CTA` (pessoa física) e `CTA_EMPRESA` (fechamento das páginas de empresa)
- Menu e rodapé por público: `src/data/site.ts`, lista `publicos`. Páginas por público em `src/pages/para-sua-empresa/` e `src/pages/para-voce/`
- Política de privacidade: `src/pages/politica-de-privacidade.astro` — texto migrado do WordPress em 02/10/2026 (era um link externo). Aviso de cookies (LGPD): `src/components/CookieConsent.astro`, em todas as páginas via `Base.astro`; guarda a escolha em localStorage, sem servidor. O link "Preferências de cookies" no rodapé reabre o aviso
- Perguntas frequentes (fonte única da home, do FAQ e das perguntas no fim das páginas de programa): `src/data/faq.ts`
- Depoimentos: `src/data/depoimentos.json` (dados, editáveis pelo painel) e `src/data/depoimentos.ts` (montagem das seções e, em `depoimentosHome`, a lista usada na home). Vídeo: link do YouTube no campo `video`; o player só carrega no clique (youtube-nocookie). Na home, os três depoimentos são fixos (Gisele em destaque, Gustavo e Christian), em `src/pages/index.astro`.
- Blog: um arquivo Markdown por post em `src/content/blog/<endereço>.md` (esquema em `src/content.config.ts`), capas em `public/blog/imagens/`. Os posts ficam na raiz (`/<endereço>/`), como no WordPress
- Painel de conteúdo: `/admin` (Sveltia CMS, `public/admin/config.yml`) edita blog e depoimentos direto no GitHub; cada publicação vira commit na `main`
- Logos de clientes e autorização de marca: `src/data/site.ts`, lista `logos`
- Tokens da marca: `src/styles/global.css`
- Redirecionamentos 301 das URLs do WordPress: `public/.htaccess`

## Estrutura

| Pasta | O que é | Versionado |
| --- | --- | --- |
| `src/` | Código-fonte Astro: `pages/` (10 páginas), `components/`, `layouts/`, `data/` (conteúdo), `styles/`, `scripts/` | sim |
| `src/content/blog/` | Posts do blog em Markdown | sim |
| `public/` | Arquivos servidos como estão (`favicon.svg`, `.htaccess`, `enviar.php`, `admin/`, `blog/imagens/`, `robots.txt`) | sim |
| `.github/workflows/` | Publicação automática da `/v2-teste/` a cada commit na `main` | sim |
| `build/v0.9/` | Site compilado v0.9, exportado do Claude Desktop em 29/09: 10 páginas (inclui `/obrigado/`), links na raiz do domínio, `.htaccess` com 301 das URLs do WordPress, `robots.txt` bloqueando tudo e `noindex` (ainda é teste). Referência para conferir que a fonte reproduz o que foi exportado | sim |
| `imagens/` | Peças de ilustração **aprovadas**, no padrão `inner-<código>-<assunto>-v<n>.png` + `.txt` com prompt e ferramenta | sim |
| `imagens/pendente/` | Peças geradas aguardando aprovação | não |
| `imagens/exploracao/` | Gerações descartadas e o registro da conversa de aprovação | não |
| `imagens/apoio/` | Kit oficial da marca (SVGs, fotos da equipe) copiado do Drive | não |
| `docs/guia-imagens.md` | Guia canônico de geração de imagens (74 peças, códigos H/P/G, prompts, checklist) | sim |
| `docs/plano-ilustracao.md` | Abordagem híbrida (SVG da marca + IA só para atmosfera), divisão em 5 blocos e estado de cada um | sim |
| `docs/ilustracao/` | Propostas em SVG de cada bloco, aguardando escolha | sim |
| `tools/ilustracao/` | Geradores das ilustrações em SVG a partir do kit (`node --experimental-strip-types tools/ilustracao/<bloco>.mts`); `sincronizar.py` atualiza as cópias aprovadas em `imagens/` | sim |
| `tools/versao-teste.py` | Gera a versão de testes num HTML único a partir de `dist/` | sim |
| `tools/navegador.mjs` | Driver do Chromium para conferir animações, rolagem e hover em tempo real (`HOVER=1` para telas com mouse) | sim |
| `tools/imagem/` | Acabamento das imagens com `sharp` (WebP, AVIF, PNG, SVG). Rodar `npm install` na pasta | sim |
| `referencia-v2-teste/` | Espelho do HTML publicado em `/v2-teste/`, só para consulta | não |
| `iqa/` | Cópia de segurança do código do IQA, aplicação à parte em iqa.innerplacement.com.br; não é publicada com o site (`docs/iqa.md`) | sim, sem credenciais |
| `docs/README-original-desktop.md` | README como veio da sessão do Claude Desktop | sim |

## Fluxo de trabalho

- `main` é sempre o estado estável.
- Cada frente de trabalho em uma branch própria (`imagens/rodada-3`, `pagina/outplacement`…), com merge na `main` ao concluir.
- Nenhuma imagem entra em `imagens/` sem aprovação explícita; o `.txt` ao lado registra prompt e ferramenta.

## Pendências

### Antes de publicar em produção (vindas da fonte)

- Formulário: `public/enviar.php` envia como o WordPress fazia (para `contato@innerplacement.com.br`, remetente e assunto iguais; registro em `~/inner-mensagens/` no servidor). Na `/v2-teste/` o e-mail sai para o `destino_teste` de `~/inner-formulario.php` no servidor (configurado em 01/10 para `contato@innerplacement.com.br`, com "[teste]" no assunto); sem ele, a mensagem fica só registrada. P13 resolvida: o destino é `contato@innerplacement.com.br` (confirmado pelo dono, que testou o envio com sucesso).
- Vídeos de depoimento: o site usa os vídeos oficiais do canal por produto. Next Level pessoa física: Alessandra Benevides (`aGko5WDhzfc`), Thiago Celso (`hUHq-XQ4REs`) e Luciano Silva (`NN5R0YdessA`). Platinum pessoa física: cliente sem identificação nominal (`9MprmieKSDE`). Outplacement empresarial: Fabíola Dotta (`BnlNnPS8aZs`) e Ricardo Mazzei (`bFoSEb7KJyM`). Fabíola foi autorizada com o vídeo atual em 07/12/2026.
- Gisele, Vinícius e Rafael continuam em texto: os campos `video` permanecem vazios em `src/data/depoimentos.json` até receberem links aprovados.
- Blog: migrado para a v2 em 01/10 (9 posts). No deploy na raiz, acrescentar 301 para `/profissionais/`, `/category/*`, `/depoimento/*` e `/author/*` em `public/.htaccess`.
- Painel `/admin`: acesso por token do GitHub, um por editor ("Entrar com token"). Como gerar, entregar e revogar: `docs/painel-admin.md`.
- Política de privacidade: revisada em 02/10/2026 para a LGPD (bases legais, categorias de cookies, compartilhamento com o Google, prazo de guarda, os 9 direitos do art. 18, canal da ANPD). A seção 10 usa o canal contato@innerplacement.com.br como texto provisório (09/11/2026), até os sócios definirem o encarregado de dados (DPO).
- Analytics e tags: ligado o mesmo contêiner do Google Tag Manager que o site atual usa (`GTM-ND356DQM`, em `src/data/site.ts`), com o Consent Mode do Google — só mede com a permissão dada no aviso de cookies, por categoria (Estatísticas/Marketing). Mantém o histórico do Analytics ao trocar de site. Verificar no Google Search Console, depois do deploy em produção, se a verificação de propriedade (hoje provavelmente pelo próprio Tag Manager) segue valendo.
- SEO/GEO: `sitemap-index.xml` gerado automaticamente (`@astrojs/sitemap`; o site antigo tinha pelo Yoast, a v2 não tinha nenhum). `public/robots.txt` com a mesma política do site antigo: libera os rastreadores de IA (GPTBot, ClaudeBot, PerplexityBot etc.). O bloco `User-agent: AdsBot` do site antigo saiu em 28/11/2026: o Google só reconhece `AdsBot-Google`, então ele não bloqueava nada, e bloquear o certo reprovaria as páginas de destino do Google Ads. `llms.txt` e `llms-full.txt` gerados no build por `tools/llms.mts` (índice + texto das páginas de serviço + FAQ + blog), no padrão que o WordPress tinha, com os endereços novos. Metatags `geo.*` (São Paulo) e `twitter:site` adicionadas, no padrão do site antigo.
- Logos: a documentação v2 reduziu aos três da home (Mosaic, BCG, Santillana).
- Quem somos: página da v2 com o conteúdo da página do WordPress (`src/data/socios.ts`, fotos em `src/assets/equipe/` otimizadas pelo `<Image>` do Astro), aprovada em 01/10.
- Indexação: a fonte já está pronta para produção (só `/obrigado/` tem `noindex`, sem `robots.txt`). O build `build/v0.9/` tem `robots.txt` bloqueando tudo e `noindex` na home porque foi preparado como teste — não reaproveitar esses dois arquivos no deploy final.

### Imagens

1. **Blocos 1 a 4 concluídos** com a abordagem híbrida (`docs/plano-ilustracao.md`): as peças do site são SVG desenhado a partir do kit. Os 8 PNGs aprovados antes no ChatGPT ficam em `imagens/` só como referência; nenhum está no site. A P-03 em PNG (`imagens/pendente/`) foi superada pela versão em SVG.
2. **Bloco 5 concluído:** topos das demais páginas (P-05 a P-09) e imagens de compartilhamento (G-03, G-05, em `public/og/`).
3. **Capas dos outros vídeos (G-02):** usar a moldura `inner-H06-moldura-video-v1` sobre a miniatura de cada vídeo, quando as URLs chegarem.

## Estado das imagens

Desde 29/09 as ilustrações seguem a abordagem híbrida, por blocos: ver `docs/plano-ilustracao.md`.

| Código | Peça | Status |
| --- | --- | --- |
| H-01 | Hero | aprovada: v4 em SVG no site (v3 do ChatGPT fica só como referência) |
| H-02/H-03 | Caminhos | aprovadas: discos em SVG no site (o PNG do ChatGPT fica só como referência) |
| H-04 | Por que a Inner, transição | aprovada: v1 em SVG (passagem) no site; o PNG antigo fica como referência |
| H-05 | Por que a Inner, crescer | aprovada: v1 em SVG (organograma) no site |
| H-06 | Capa de vídeo | aprovada: capa v2 em SVG no site e moldura v1 para quando houver miniatura |
| H-21 a H-23 | Ícones dos números | aprovados: calendário, multidão, rosca |
| M-01 | Diagrama do método (redesenho) | aprovado, animado com a rolagem |
| F-01 a F-04 | Formas de fundo das seções | aprovadas |
| T-* (13) | Ícones junto aos títulos (home, programas, Depoimentos, FAQ) | aprovados; `src/components/ComIcone.astro` |
| G-01 | Fechamento | aprovada: v2 em SVG (a conversa) no site; o PNG v1 fica como referência |
| H-09 | Perguntas, ícone do título | aprovada (balões) |
| H-10 | Manifesto | aprovada (oval lapidado com a rolagem) |
| P-01 | Transição e Recolocação | aprovada: topo v2 em SVG no site; o PNG v1 fica como referência |
| P-02 | Desenvolvimento de Carreira | aprovada: topo v2 em SVG no site; o PNG v1 fica como referência |
| P-03 | Desenvolvimento de Executivos | aprovada: topo v1 em SVG no site (a proposta em PNG do ChatGPT foi superada) |
| P-04 | Outplacement | aprovada: topo v1 em SVG no site |
| P-05 a P-09 | Depoimentos, FAQ, Manifesto, Contato, Agradecimento | aprovadas: v1 em SVG no site |
| P-10 | Quem somos | aprovada: topo v1 em SVG (os três sócios) |
| P-12 a P-14 | Para sua empresa, Para você, Executive Alignment | aprovadas: v1 em SVG no site (bloco 6) |
| G-03, G-05 | Imagens de compartilhamento | aprovadas: `public/og/<página>.jpg` (`tools/compartilhamento.mts`) |
