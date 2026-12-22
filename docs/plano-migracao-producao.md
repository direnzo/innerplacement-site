# Plano de migração para produção e rollback

Rascunho de 21/10/2026, revisado em 08/11/2026 depois da documentação funcional v2. Para execução **depois** do retorno dos sócios sobre a `/v2-teste/`. **Troca executada em 09/11/2026 às 18:06.** WordPress guardado em `~/innerplacement-wp-ANTIGO-20261109`, sem apagar por pelo menos 30 dias (até 09/12/2026). Conferência: 44 de 45 URLs dos sitemaps e 34 de 35 do Search Console; HTTPS, www, domínios alternativos, HSTS, compressão, PHP e bots corretos.
Legenda: **[repo]** confirmado no repositório; **[público]** confirmado em 08/11/2026 por requisições HTTP de leitura ao site no ar; **[servidor]** confirmado em 08/11/2026 por leitura no servidor (resultado na seção 3.1).

## 1. Situação de partida

- Hospedagem cPanel (usuário `s100c354`). O WordPress ocupa a raiz do site, `~/innerplacement`, e a versão de teste vive em `~/innerplacement/v2-teste/` **[repo: `tools/publicar-v2-teste.sh`]**.
- O build de produção (`npm run build` → `dist/`) já sai com caminhos na raiz e `public/robots.txt`, `llms.txt`, `.htaccess` com os 301 e o GTM ligado. A variante `/v2-teste/` é derivada dele (`tools/build-v2-teste.py`) **[repo]**.
- O workflow `.github/workflows` publica a `/v2-teste/` a cada commit na `main`. **Ele precisa ser desligado antes da troca** (passo 1) e só religado já reapontado (passo 7), senão um commit, inclusive do painel `/admin`, envia uma cópia noindex para dentro da raiz nova.
- O e-mail (MX) e o DNS **não mudam**: o domínio continua na mesma hospedagem, só o conteúdo da pasta muda.
- A `/v2-teste/` fica dentro da pasta do WordPress e **herda o `.htaccess` da raiz**. O que funciona nela (PHP, compressão, HTTP→HTTPS) não prova que vai funcionar depois da troca, quando esse `.htaccess` deixa de valer.
- O DNS do domínio é administrado no Cloudflare, mas sem proxy: as respostas vêm direto do servidor (`server: Apache`, sem `cf-*`, IP `50.116.86.93`) **[público]**. A troca de pasta não mexe no DNS.

## 2. Estratégia: troca de pasta (rollback em segundos)

Em vez de apagar o WordPress e copiar a v2 por cima, preparar a v2 numa pasta ao lado e **renomear**:

```
~/innerplacement          (WordPress, no ar)
~/innerplacement-v2-novo  (v2 pronta, conferida)
  mv ~/innerplacement ~/innerplacement-wp-ANTIGO-<data>
  mv ~/innerplacement-v2-novo ~/innerplacement
rollback: os dois mv ao contrário
```

Confirmado **[servidor]**: `innerplacement.com.br` é domínio adicional do cPanel com raiz em `~/innerplacement`, sem site nenhum dentro dela. Os subdomínios `iqa.` e `teste.` têm pastas próprias fora dela, e o único cron da conta é do `iqa`. A pasta atual tem permissão `750` com grupo `nobody`, que o usuário não consegue atribuir: a pasta nova fica com `755`, como a `/v2-teste/`. O ensaio do passo 5 confirma que ela é servida assim.

## 3. Pré-requisitos (nada disso mexe no ar)

1. Documentação v2 e FAQ revisado aplicados em 08/11/2026 **[repo]**. Falta o retorno dos sócios sobre a `/v2-teste/`, e a `main` precisa estar estável, com build de produção sem erro.
2. CNPJ preenchido em 08/11/2026; seção 10 com texto provisório (canal contato@) aprovado em 09/11/2026, até definirem o **encarregado de dados (DPO)** na política de privacidade (`src/pages/politica-de-privacidade.astro`).
3. Respostas dos sócios recebidas em 09/11/2026 e aplicadas: nome "Inner Placement"; "o Executive Alignment"; "No Transition"; versão longa do que a empresa acompanha; sem relatório final; quatro dimensões e ilustração do Manifesto mantidas; Vinícius Conde com Transition Platinum; 86% e rodapé liberados, com base e período em registro interno; no máximo duas perguntas por página de programa.
   - Sem campanhas ativas no Google Ads (dono, 09/11/2026).
   - **Podem entrar depois da troca:** vídeos (Gisele, Rafael, Fabíola editado) e depoimento da Alessandra.
4. Levar para a v2 o que hoje vem da raiz do WordPress **[servidor]**. Tudo que for do `.htaccess` entra em `public/.htaccess`, no repositório: a publicação automática sobrescreve o arquivo no servidor, e a `/v2-teste/` não usa esse arquivo.
   - **HTTP→HTTPS: obrigatório.** Hoje vem do bloco "Really Simple Security" do `.htaccess` do WordPress e some na troca.
   - **www→sem www: obrigatório.** Hoje só o WordPress faz: um arquivo estático em `https://www.` responde 200 sem redirecionar.
   - **Handler e diretivas de PHP:** copiar literalmente os blocos gerados pelo cPanel (`# php -- BEGIN cPanel-generated handler`, PHP 8.2 lsapi, e `# BEGIN cPanel-generated php ini directives`). O PHP da linha de comando é 8.3, então sem o handler a versão do site pode mudar.
   - **Compressão e cache:** hoje vêm do bloco do WP Rocket. Escrever versão enxuta para a v2 (`mod_deflate`; `mod_expires` com HTML sem cache e `_astro/`, fontes e imagens com cache longo).
   - Os itens acima e o `Options -Indexes` já estão em `public/.htaccess` (08/11/2026), testados em Apache local com HTTPS. No servidor, a confirmação é o ensaio do passo 5.
   - **Copiar para a pasta nova e proteger do `--delete`:** `.user.ini` e `php.ini` (têm uma mitigação de segurança aplicada pela hospedagem em 20/10/2026) e `.well-known/` (renovação do SSL).
   - **Não precisam ir:** não há `cgi-bin/`, `ads.txt` nem arquivo de verificação do Google na raiz. Os blocos de Imagify, Wordfence e WordPress morrem com o WordPress.
5. `.htaccess` da v2 testado em Apache 2.4 local em 08/11/2026, com o build da `main` (`f3cc2da`), contra as 45 URLs atuais dos sitemaps do WordPress: 44 corretas e `/locations.kml` em 404, como previsto em `docs/mapa-redirecionamentos.md`. Repetir no passo 3 com o `.htaccess` mesclado.
6. Página de erro: `src/pages/404.astro` criada em 08/11/2026, ligada por `ErrorDocument 404 /404.html` **[repo]**.
7. Regerar os derivados no commit final, se o texto mudar: `tools/llms.mts` e `tools/compartilhamento.mts`.
8. Sitemap antigo: `/sitemap_index.xml` (Yoast) tem 301 para `/sitemap-index.xml` em `public/.htaccess` **[repo]**.

### 3.1 Resultado das leituras no servidor (08/11/2026)

| Pergunta | Resultado |
| --- | --- |
| Raiz do domínio | `~/innerplacement`, domínio adicional (a conta principal é `s100.com.br`, em `public_html`) |
| Outros sites dentro dela | nenhum, só a `/v2-teste/` |
| Domínios alternativos (`winnerplacement.com.br`, `inner-placement.com.br` etc.) | apontam para a conta e hoje redirecionam para o site; a origem não foi identificada, por isso entram na conferência da seção 6 |
| Tamanho | 28 GB, dos quais 27 GB são `wp-content/uploads/backwpup` (19 backups do plugin, com dump do banco; responde 403 na web) |
| Espaço | 75 GB livres no disco, compartilhado e 96% ocupado |
| Tarefas agendadas | só a do `iqa`, que não depende desta pasta |
| IQA (`iqa.innerplacement.com.br`) | pasta própria (`~/iqa`) e banco separado do WordPress: não é afetado pela troca nem pela etapa da seção 9 |

## 4. Backups (pontos de rollback)

Feitos no dia, antes de qualquer mudança, e **guardados fora da pasta que será trocada**:

| Backup | Como | Guardar |
| --- | --- | --- |
| Arquivos do WordPress | `tar czf ~/backups/wp-raiz-<ts>.tgz --exclude=innerplacement/wp-content/uploads/backwpup --exclude=innerplacement/error_log -C ~ innerplacement` (cerca de 1 GB) | servidor (`chmod 700`), pasta fora da raiz pública, e cópia na máquina do dono |
| Banco do WordPress | `wp db export` ou phpMyAdmin | servidor + cópia local; **por ≥ 30 dias** |
| Formulários já recebidos | tabela `wpbv_e_submissions` (leads do Elementor) e `~/inner-mensagens/` | cópia local; contém dados pessoais, **não** vai para o repositório |

O backup completo pelo cPanel não entra: geraria mais de 27 GB num disco 96% ocupado, por causa do BackWPup. A pasta inteira continua intacta depois da troca, só renomeada; o BackWPup para de rodar com o WordPress e os arquivos dele ficam como cópia extra até a etapa da seção 9.

A tabela de envios do Elementor guarda os contatos do formulário antigo: exportá-la antes de congelar o WordPress.

## 5. Passo a passo

1. **Congelar conteúdo e desligar a publicação automática.** Combinar com os sócios um horário sem edição no painel `/admin` nem no WordPress. `git pull` para trazer o que o painel gravou na `main`. **Desabilitar o workflow** "Publicar v2-teste" no GitHub (Actions): enquanto estiver desligado, edições do painel não vão ao ar.
2. **Build de produção** no commit final: `npm run build`. Conferir que `dist/` tem `.htaccess`, `robots.txt` sem `Disallow: /` geral, `sitemap-index.xml`, e que só `/obrigado/` tem `noindex`.
3. **Ensaiar os 301** com o `.htaccess` já mesclado: subir `dist/` no Apache local (`/usr/sbin/apache2`, com configuração própria numa pasta temporária, `AllowOverride All`) e rodar as URLs de `docs/mapa-redirecionamentos.md` com `curl`. O PHP do `enviar.php` só se confirma no servidor (seção 6).
4. **Enviar para `~/innerplacement-v2-novo`** (rsync do `dist/`, mais o que o inventário do passo 3.4 mandou preservar). Nada muda no ar ainda.
5. **Repetir o ensaio no servidor**, com o build final, no subdomínio `teste.innerplacement.com.br` (`~/teste.innerplacement.com.br`, sem DNS público e com `robots.txt` bloqueando tudo). É o único jeito de testar o `.htaccess` novo sem o do WordPress por cima. Enviar `dist/` com filtro que protege `.well-known/`, copiar `.user.ini` e `php.ini` e testar com `curl --resolve teste.innerplacement.com.br:80:50.116.86.93`. Sem DNS não há certificado e o HTTPS cai em outro site do servidor: testar por HTTP, com uma cópia temporária do `.htaccess` sem a linha `RewriteCond %{HTTPS} !=on [OR]`, e restaurar o arquivo no fim.
   Ensaio feito em 08/11/2026: páginas, 301 (44 de 45 URLs, `/locations.kml` em 404), www, página 404, compressão, cache, bloqueio de listagem e PHP 8.2 corretos; o HTTP→HTTPS respondeu certo antes da cópia temporária. Não cobriu o envio real do formulário (seção 6) nem a permissão `755` da pasta nova.
   Conferir também: arquivos presentes, permissões (`D755/F644`), `~/inner-formulario.php` intacto e que **`destino_teste` não vale em produção** (o `enviar.php` só usa `destino_teste` na `/v2-teste/`) **[repo]**.
6. **Troca**, no horário combinado, com o dono presente. Daqui em diante, **não rodar o deploy do repositório do WordPress** (`~/projetos/innerplacement`): ele escreveria na raiz nova.
   `mv ~/innerplacement ~/innerplacement-wp-ANTIGO-<data> && mv ~/innerplacement-v2-novo ~/innerplacement`
7. **Reapontar a publicação automática**: merge da branch `deploy/publicacao-raiz` (`tools/publicar-producao.sh` e o workflow), **só depois da troca**. O script recusa rodar se houver `wp-config.php` na raiz, envia `dist/` sem a variante noindex e protege `.well-known/`, `.user.ini`, `php.ini` e `error_log` do `--delete`. Só religar o workflow (desligado no passo 1) depois disso e de um `--dry-run` conferido.
8. **Limpar caches**: o Cloudflare só faz o DNS, sem cache na frente do site **[público]**; purgar só se o proxy for ligado. O cache do WP Rocket some com a pasta antiga.
9. **Retirar a `/v2-teste/`** (já não existe depois do `mv`, pois estava dentro da pasta antiga). Se quiser manter uma cópia de testes, mover para outro lugar com `noindex`.

## 6. Verificação logo após a troca

Automática (`curl`, sem efeito colateral):
- as URLs principais respondem 200, inclusive os hubs e as cinco páginas de programa; cada 301 do mapa responde 301 para o destino certo;
- `http://` e `www.` redirecionam para `https://innerplacement.com.br/`, inclusive em arquivo estático; o HTML e o CSS saem comprimidos; `winnerplacement.com.br` e `inner-placement.com.br` continuam chegando ao site;
- `robots.txt`, `sitemap-index.xml`, `llms.txt` abrem; apenas `/obrigado/` tem `noindex`;
- `/e-book/` e o PDF abrem; assets `_astro/*` respondem 200; HTTPS sem aviso de conteúdo misto.

Com o dono:
- enviar o formulário de contato **e** o do e-book (cai na caixa da Inner: avisar antes);
- aceitar/recusar o aviso de cookies e conferir, no Tag Assistant ou no Analytics em tempo real, que o GTM `GTM-ND356DQM` só mede com o consentimento;
- abrir no celular e no desktop; clicar nos botões de WhatsApp.

## 7. Search Console e Analytics (dia 0 a 14)

- Search Console: confirmar que a propriedade continua verificada (a verificação provavelmente é pelo próprio GTM, ver README); **enviar `sitemap-index.xml`** e remover o `sitemap_index.xml` antigo; solicitar indexação da home, dos dois hubs e das cinco páginas de programa; acompanhar "Páginas" e erros 404 por 2 semanas.
- Conferir canonical das páginas novas e se Googlebot e OAI-SearchBot não estão bloqueados (Orientações do Q&A, item 10). O `robots.txt` da v2 libera os dois **[repo]**, mas o servidor tem um filtro que recusa alguns User-Agents com 406 **[público]**: testar por ele também, não só pelo `robots.txt`.
- Analytics: conferir que os dados continuam no mesmo contêiner (histórico preservado).
- Cada URL antiga com tráfego que ficou sem 301 vira 404: revisar o relatório de 404 e acrescentar regras.

### 7.0 Performance de referência (Lighthouse 12.8, simulação de celular, na `/v2-teste/`, 08/11/2026)

Sem o Tag Manager, que a `/v2-teste/` não carrega. Home: performance 84, LCP 3,4 s. Para sua empresa: 96, LCP 2,3 s. Next Level (empresa): 82, LCP 2,7 s, CLS 0,20. FAQ: 94, LCP 2,5 s. Post: 89, LCP 1,8 s, CLS 0,19. A nota de SEO sai baixa ali só porque a `/v2-teste/` é `noindex`. Repetir na raiz depois da troca, já com o Tag Manager.

Depois da fonte hospedada no site e do contraste (08/11/2026), em servidor local, comparando com a mesma medição local de antes: home no celular 73 → 95 (CLS 0,22 → 0), home no computador 89 → 100, Next Level (empresa) 80 → 99 (CLS 0,20 → 0). Os valores locais servem só para comparar entre si.

### 7.1 Medição: o que o contêiner faz (versão 24, lida em 08/11/2026) e o que os dados mostram

- **Analytics** `G-669R79ZWTE` e **Google Ads** `AW-17293202267`. Conversões: "Envio Form" ao carregar `/obrigado` e "Clique Whatsapp" ao carregar `/whatsapp`; a segunda é a única marcada como principal no Analytics (45 eventos em 2026). As duas páginas existem na v2. O formulário do e-book não passa por `/obrigado` e não conta como conversão.
- **Antes da troca, o dono remove do contêiner as tags de Hotjar e Navegg** (decisão de 08/11/2026): elas carregavam sem pedir consentimento e não constam da Política de Privacidade. Conferir depois em `https://www.googletagmanager.com/gtm.js?id=GTM-ND356DQM`, procurando `hotjar` e `navdmp`.
- **Linha de base do Search Console (16 meses até 06/11/2026):** 257 cliques, 3.872 impressões; "inner placement" responde por 115 cliques. Home 199 cliques, Quem somos 42, `/empresa/` 8.
- **O Analytics caiu de cerca de 7 a 35 usuários por semana para 1 a 5 a partir da semana 37 de 2026**, enquanto o Search Console seguiu estável. Hipótese, não confirmada: o GTM movido para web worker (Partytown) no WordPress em 09/2026. Para comparar depois da troca, usar as semanas 1 a 36.
- Com o aviso de cookies, quem não aceita deixa de ser contado por inteiro: uma queda de números no Analytics depois da troca é esperada e não indica perda de tráfego; o Search Console é a referência.

### 7.2 Formulários e e-mail (09/11/2026)

O envio real falhou na primeira tentativa: o `.com.br` fica em roteamento Local no cPanel (decisão do modelo híbrido) e não havia caixa contato@ no servidor. Corrigido com um encaminhador para o endereço `.test-google-a.com` do grupo; envio do formulário de contato confirmado pelo dono. Devoluções com o mesmo erro em 10/09 e 29/09 indicam que avisos do formulário antigo podem não ter chegado: os 55 envios estão no backup do banco.

## 8. Rollback

| Quando | Ação | Tempo |
| --- | --- | --- |
| Algo grave logo após a troca | `mv ~/innerplacement ~/innerplacement-v2-falhou && mv ~/innerplacement-wp-ANTIGO-<data> ~/innerplacement`; manter o workflow desligado | segundos |
| Problema só no `.htaccess` | restaurar o `.htaccess` anterior (cópia guardada no passo 5.4) | segundos |
| Pasta antiga já apagada | restaurar o `tar` e o banco do passo 4 (ou o backup do cPanel) | dezenas de minutos |

Regra: **não apagar `~/innerplacement-wp-ANTIGO-<data>` nem o dump do banco por pelo menos 30 dias** e só depois que o Search Console e o Analytics estiverem estáveis.

## 9. Eliminar o WordPress (só depois da janela de segurança)

**Feito em 22/12/2026** (passo 2, parte do servidor). Antes: registro da instalação removido do Softaculous pelo dono
(sem apagar pasta nem banco; ele ainda apontava para o caminho antigo `/home2/s100c354/innerplacement`, que hoje seria
a raiz do site novo), backup do site novo em `~/backups-producao/antes-softaculous-20261222-120505.tar.gz` e dump final
do banco (81 tabelas, com os leads do Elementor) em `~/backups/wp-banco-final-20261222-120925.sql.gz`, copiado para
`~/backups/inner-wp/` no WSL. Apagados: `~/innerplacement-wp-ANTIGO-20261109` (28 GB, 27 GB do BackWPup), o banco
`s100c354_wp272` e o usuário `s100c354_wp272`. Ficaram: `~/backups/` no servidor (dumps de 09/11 e 22/12 e
`wp-raiz-20261109-180322.tgz`, 610 MB). O s100.com.br (`~/public_html`, banco `s100c354_wp657`) não foi tocado;
s100, Inner e IQA responderam igual antes e depois. No mesmo dia: chave `~/.ssh/innerplacement` revogada no servidor
(retirada do `authorized_keys`, backup `authorized_keys.backup-20261222-123146`), repositório `innerplacement`
arquivado no GitHub e `ip_wp` desligado (o Docker Desktop não estava rodando; os volumes locais ficaram).
Seção 9 concluída.


1. 30 dias sem rollback, Search Console estável, leads antigos exportados. Copiar para fora do servidor o backup mais recente do BackWPup, se quiser guardá-lo: os 27 GB saem junto com a pasta.
2. Apagar a pasta antiga e o banco do WordPress no cPanel; revogar a chave antiga `~/.ssh/innerplacement` (sem senha, do repositório do WordPress) e desligar o clone Docker `ip_wp` em `~/projetos/innerplacement`.
3. Arquivar o repositório `innerplacement` (manutenção) no GitHub.

## 10. Riscos conhecidos

| Risco | Mitigação |
| --- | --- |
| `--delete` do rsync na raiz apagar `.well-known`, `.user.ini` ou `php.ini` | filtros de proteção; ensaiar com `--dry-run` |
| PHP do `enviar.php` não rodar por falta do bloco do cPanel no `.htaccess` | mesclar o bloco (passo 3.4) e testar o envio no dia |
| 301 errados ou ausentes derrubarem posições | mapa em `docs/mapa-redirecionamentos.md`, teste com `curl` e vigília de 404 por 2 semanas |
| Analytics contar duas vezes ou parar | mesmo contêiner GTM; conferir no tempo real |
| HTTP→HTTPS, www, compressão ou PHP pararem ao sair o `.htaccess` do WordPress | item 3.4 em `public/.htaccess`, ensaio do passo 5 e conferência da seção 6 |
| Links externos para arquivos em `wp-content/uploads/` passarem a 404 | conferir no Search Console, antes da troca, os mais linkados, e criar 301 ou copiar os que importarem |
| Publicação automática enviar cópia noindex para a raiz nova | workflow desligado no passo 1 |
| Dados pessoais dos formulários antigos perdidos | exportar `wpbv_e_submissions` e `~/inner-mensagens/` antes |
