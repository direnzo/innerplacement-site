# MCPs do Google para SEO e GEO

Esta configuração conecta o VS Code aos dados do Inner Placement sem colocar credenciais no Git.

## O que foi configurado

- `google-analytics`: servidor oficial `googleanalytics/google-analytics-mcp` `1.1.0`, em modo stdio e somente leitura.
- `google-search-console`: servidor local `tools/mcp-google/search_console_mcp.py`, também somente leitura, usando diretamente as APIs oficiais.
- Propriedade padrão: `https://innerplacement.com.br/`.
- A configuração do VS Code expõe somente consultas, inspeção e leitura de sitemaps.
- As credenciais OAuth ficam fora do repositório em `~/.config/innerplacement-mcp/`, com permissão `0600`.
- A organização bloqueia a criação de chaves de service account; por isso a autenticação usa OAuth de usuário e não enfraquece essa política.

O PageSpeed Insights/Lighthouse não ganhou outro MCP porque esta sessão já usa Chrome DevTools/Lighthouse. Um segundo conector repetiria a mesma medição e acrescentaria uma API key sem vantagem para o fluxo atual. A propriedade ainda não possui dados de Core Web Vitals suficientes no Search Console, então o resultado de campo pode continuar como "nenhum dado" mesmo com um MCP.

## Estado configurado no Google Cloud

Projeto: `skilful-rite-517023-p3`.

APIs ativas:

- Google Analytics Admin API
- Google Analytics Data API
- Google Search Console API

Aplicativo OAuth:

- nome: `Inner Placement MCP`
- tipo: interno da organização
- cliente: `Inner Placement MCP Desktop`

Arquivos locais protegidos:

```text
~/.config/innerplacement-mcp/oauth-client.json
~/.config/innerplacement-mcp/google-adc.json
~/.config/innerplacement-mcp/google-gsc-adc.json
```

`oauth-client.json` identifica o cliente OAuth. `google-adc.json` guarda a autorização `analytics.readonly`; `google-gsc-adc.json` guarda `webmasters.readonly`. Nenhum desses arquivos deve ser copiado para o repositório, mensagens ou serviços de terceiros.

## Permissões mínimas

### Google Analytics 4

A conta `webmaster@innerplacement.com.br` autorizou apenas `analytics.readonly`. A propriedade é `properties/426672142`, na conta `accounts/301832508`. O servidor oficial não recebe `--allow-write`.

### Search Console

A mesma conta autorizou apenas `webmasters.readonly`. A propriedade usada pelo MCP é `https://innerplacement.com.br/`, para a qual a conta é proprietária. O servidor local não implementa métodos de escrita.

A allowlist local expõe somente:

- propriedades e permissões;
- Search Analytics por consulta, página e dimensões disponíveis na API;
- status de sitemaps;
- inspeção de URL e estado de indexação.

Ela não expõe envio ou exclusão de sitemaps, adição/remoção de propriedade, solicitação de indexação ou escrita no GA4.

## Validar no VS Code

1. Reinicie o VS Code ou abra o seletor de servidores MCP.
2. Ative `google-analytics` e `google-search-console`.
3. Peça primeiro `get_account_summaries` e `list_sites`.
4. Confirme que aparece somente a propriedade/autorização esperada.
5. Consulte dados tradicionais com `query_search_analytics` ou `top_queries`.

Limitação importante: a API do Search Console ainda não substitui o relatório beta de grupos de IA. Consulte a interface do Search Console para os grupos/recursos de IA e a API/MCP para consultas, páginas, cliques, impressões, CTR, posição, dispositivos e países disponíveis publicamente.

## Testes úteis de GEO

- Cruzar os dez maiores pares página/consulta tradicionais de 28 dias.
- Comparar páginas com aumento de impressão e CTR em queda.
- Inspecionar URLs das páginas comerciais recém-publicadas.
- Conferir sitemap, canonical, indexação e rich results.
- Cruzar landing pages com sessões, eventos de WhatsApp e conversões do GA4.
- Repetir a análise a cada 28 dias, usando períodos fechados equivalentes.

## Renovar a autorização OAuth

Quando o token expirar ou for revogado, repita o login com o cliente Desktop e salve o arquivo ADC correspondente com permissão `0600`. O consentimento deve continuar limitado a `analytics.readonly` para GA4 e `webmasters.readonly` para Search Console.

Valide depois:

```bash
GOOGLE_APPLICATION_CREDENTIALS="$HOME/.config/innerplacement-mcp/google-gsc-adc.json" \
  "$HOME/.local/share/innerplacement-mcp/oauth-login/bin/python" \
  tools/mcp-google/search_console_mcp.py --check-auth
```

## Rollback

Remova `.vscode/mcp.json` para desconectar os servidores. Para remover também os executáveis e credenciais locais:

```bash
rm -rf "$HOME/.local/share/innerplacement-mcp"
rm -rf "$HOME/.local/bin/innerplacement-mcp"
rm -rf "$HOME/.config/innerplacement-mcp"
```

Revogue também as autorizações do aplicativo `Inner Placement MCP` no painel de segurança da Conta Google. A conta de serviço criada durante a tentativa inicial não recebeu chave, mas permanece sem uma credencial utilizável; ela pode ser removida pelo administrador se não houver uso futuro.
