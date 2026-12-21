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
| 21/12/2026, 17:36 | 80 | WebMCP no `app.ts`: "Não detectado" (a naia só lê o HTML inicial) |
| 21/12/2026, 17:40 | 82 | WebMCP embutido no HTML: "Detectado" (agentes 43 → 50) |
| 21/12/2026, 17:50 | 83 | API REST com OpenAPI e agents.json: "Detectado" (agentes 50 → 57); a única ação pendente no check é o Agent Card |
| 21/12/2026, 18:06 | 84 | Agent Skills: "Detectado" (agentes 57 → 64), apesar de a naia listar o sinal como fora da nota |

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
| B1 | (feito em 21/12/2026, ver `docs/mcp.md`) **API REST de leitura** (`/api/v1/programas`, `/perguntas`, `/artigos`, `/contato`), em PHP, com **OpenAPI 3.1**, e então **`/.well-known/agents.json`** apontando para ela; o `api-catalog` ganha o `service-desc` da OpenAPI | O agents.json pede uma superfície OpenAPI real; com a API ela existe. Mesmos dados do MCP (`mcp-dados.json`) | 1 dia | Descrições das rotas |
| B2 | (feito em 21/12/2026, ver `docs/mcp.md`) **Agent Skills**: `/.well-known/agent-skills/index.json` (RFC da Cloudflare, v0.2.0) com uma skill `SKILL.md` que ensina um agente a consultar a Inner pelo MCP, pela API e pelo llms.txt | A skill descreve o que já existe; digest SHA-256 gerado no build | Meio dia | Sim, a skill inteira |
| B3 | **Markdown para agentes**: o build gera um `.md` por página (do mesmo HTML publicado, como o llms-full.txt) e o `.htaccess` entrega o `.md` quando o pedido traz `Accept: text/markdown`, com `Vary: Accept` | Mesmo conteúdo da página, em outro formato | 1 dia | Não |
| B4 | **Cabeçalhos Link** na home: `rel="api-catalog"`, llms.txt e Server Card | Só aponta para arquivos que existem | 2 horas | Não |
| B5 | **WebMCP** (feito em 21/12/2026, script embutido no `Base.astro`, ver `docs/mcp.md`): as mesmas ferramentas de leitura registradas por `document.modelContext.registerTool()`, só quando o navegador oferece a API | Experimental no Chrome (origin trial); sem custo para quem não tem a API | Meio dia | Descrições (as mesmas do MCP) |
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

- **Wikidata**: é o maior ganho disponível hoje (entidade caiu de 82 para 40 quando o item apagado saiu do `sameAs`,
  em 20/12/2026). Nunca recolocar o link morto para recuperar a nota. Roteiro completo na seção 4.1.
- **Perfis oficiais coerentes**: mesmo nome ("Inner Placement"), descrição e link do site no LinkedIn, Instagram,
  Facebook, YouTube e Perfil da Empresa no Google.
- **Menções e citações externas**: entrevistas, artigos assinados pelos sócios em veículos de RH e carreira,
  participação em eventos. Isso não aparece na nota técnica, mas é o que faz as IAs citarem a marca.

### 4.1 Wikidata: recadastro válido

**O que aconteceu.** O item Q142326210 ("Inner Placement") foi criado em 28/11/2026. No mesmo dia, às 22:35 UTC,
o editor EggRoll97 pediu a exclusão com o motivo "Does not meet the notability policy"; o item estava sem descrição.
O administrador Saroj apagou em 29/11/2026, sem discussão (registro em
`Wikidata:Requests for deletions/Archive/2026/11/29`, seção Q142326210).

**A regra (Wikidata:Notability, lida em 20/12/2026).** Um item é aceito se cumprir pelo menos um de três critérios:

1. Ter ao menos um sitelink válido para uma página da Wikipédia, Wikivoyage, Wikisource, Wikiquote, Wikinews,
   Wikibooks, Wikispecies, Wikiversity ou Wikimedia Commons. Arquivo (o logotipo enviado ao Commons) **não conta**;
   categoria do Commons sozinha também não, salvo exceções que não se aplicam.
2. Referir-se a uma entidade claramente identificável que possa ser descrita com **referências sérias e públicas**.
3. Atender a uma necessidade estrutural (ser preciso para enriquecer afirmações de outros itens).

Para a Inner, o caminho é o **critério 2**. O primeiro item caiu porque não mostrava essas referências. Um item
novo nas mesmas condições cai de novo e pode deixar o nome marcado para exclusão rápida.

**Passo 1. Juntar as fontes (sócios e DiRenzo).** Sem este passo, não recadastrar.

| Tipo de fonte | Conta para notabilidade? | Exemplos |
| --- | --- | --- |
| Matéria, entrevista ou citação da Inner em veículo independente (imprensa geral, RH, carreira, negócios) | **Sim, é o que mais pesa** | Reportagem que cita a Inner Placement ou um sócio falando pela Inner |
| Página de evento de terceiros com a Inner ou os sócios como palestrantes | Ajuda | Programação de congresso, webinar de associação de RH |
| Registro público da empresa (CNPJ na Receita Federal, Junta Comercial) | Ajuda a identificar, não basta sozinho | Comprovante de inscrição do CNPJ |
| Site próprio, LinkedIn, Instagram, release pago | **Não**, são fontes da própria empresa | |

Meta mínima: **duas ou três fontes independentes** que descrevam a Inner (não só mencionem de passagem), com URL
pública e data. Registrar cada uma numa tabela: veículo, título, data, URL, o que diz sobre a Inner.

**Pesquisa feita em 20/12/2026** (buscas na web pelo nome da empresa, pelo domínio e pelos três sócios):

| Encontrado | Tipo | Serve para a Wikidata? |
| --- | --- | --- |
| Registro do CNPJ 54.973.810/0001-53, "INNER PLACEMENT DESENVOLVIMENTO E CARREIRA LTDA", sócios desde 02/05/2024 (visto no agregador Casa dos Dados; a fonte oficial é o comprovante da Receita Federal) | Registro público | Só para identificar (CNPJ, nome, sede); não prova notabilidade |
| Site próprio, blog, LinkedIn da empresa e dos sócios | Fonte da própria empresa | Não |
| Site da S100 (empresa irmã) com o perfil da Débora e do Cesar | Fonte ligada aos sócios | Não |
| Blog de Vera Boeing citando Débora Ereno, mas pela DSLH Desenvolvimento Humano, de Curitiba | Fonte independente, sobre outra empresa | Não |
| Nenhuma matéria, entrevista ou página de evento de terceiros sobre a Inner Placement | | |

Conclusão: **hoje não há fonte independente publicada sobre a Inner**. Recadastrar agora repetiria a exclusão.
Achado lateral: existe uma "Inner Placement | Seminare & Coaching" na Alemanha (innerplacement.de), e um agregador
(ZoomInfo) já mistura nomes entre as duas. A descrição do item, quando existir, precisa desambiguar
("consultoria brasileira…"), e o `sameAs` do site ajuda os motores a separar as entidades.

**Como gerar as fontes (sócios, com apoio de DiRenzo e Claude):**

1. **Imprensa de carreira e negócios**: oferecer os sócios como fonte para pautas de transição de carreira,
   outplacement e sucessão (editorias de carreira de jornais e revistas de negócios, portais de RH). O que conta é a
   matéria citar a Inner Placement pelo nome, com o sócio falando pela empresa.
2. **Eventos de RH**: palestras em congressos e encontros de associações de RH (a página do evento lista a Inner
   e o palestrante).
3. **Cases com clientes**: se o cliente aceitar, um case publicado pelo próprio cliente (por exemplo, o programa
   de líderes citado no LinkedIn da Inner) é fonte de terceiros. Só com autorização expressa do cliente.
4. **Artigos assinados** pelos sócios em veículos de terceiros (contam menos que matéria, mas ajudam).

Guardar cada fonte publicada na tabela do Passo 1. Com duas ou três que descrevam a Inner, seguir para o Passo 2.

**Passo 2. Pedir orientação antes de publicar.** Postar em `Wikidata:Requests for new items` (ou no Project chat)
com as fontes, perguntando se o item seria aceito. Declarar o conflito de interesse: quem edita trabalha para a
Inner. Isso evita repetir a exclusão e cria um registro público de boa-fé.

**Passo 3. Restaurar em vez de recriar.** Com o aval da comunidade, pedir em `Wikidata:Requests for undeletion` a
restauração do Q142326210, explicando o motivo da exclusão e apresentando as fontes novas. Restaurar mantém o mesmo
identificador e o histórico; recriar do zero, com o nome já apagado uma vez, chama mais atenção.

**Passo 4. Conteúdo do item (Claude prepara, DiRenzo publica com a conta dele).** Só afirmações que as fontes
sustentam, cada uma com referência (`P854` URL da referência e `P813` data de acesso). Conferir cada código de
propriedade e de item na própria Wikidata na hora de editar.

| Campo | Valor | Fonte |
| --- | --- | --- |
| Rótulo pt e en | Inner Placement | Site, CNPJ |
| Descrição pt / en | Texto factual curto (ex.: "consultoria brasileira de desenvolvimento de carreira"), aprovado pelo dono | Site |
| Apelido | InnerPlacement | Site |
| `P31` (instância de) | empresa / empresa de consultoria (escolher o item mais específico existente) | Fontes independentes |
| `P17` (país) | Brasil | CNPJ |
| `P159` (sede) | São Paulo | CNPJ, site |
| `P856` (site oficial) | https://innerplacement.com.br/ | Site (a naia confere esse vínculo de volta) |
| `P571` (fundação) | Só com data documentada | CNPJ ou fonte independente |
| `P6204` (CNPJ) | Número do CNPJ | Receita Federal |
| `P154` (logotipo) | O arquivo já enviado ao Wikimedia Commons | Commons |
| `P4264`, `P2003`, `P2013` e o identificador do YouTube | Perfis oficiais da lista `redes` em `src/data/site.ts` | Perfis |

Não fazer: criar itens para os sócios sem fontes próprias, usar texto promocional na descrição, editar com contas
diferentes, recriar o item várias vezes.

**Passo 5. Depois de aceito.** Esperar o item ficar estável (sem pedido de exclusão aberto) e então:
devolver `WIKIDATA` em `src/data/site.ts` e no `sameAs` de `Base.astro`, conferir no Commons que o logotipo
continua lá e aponta para o item, rodar o check da naia com "Forçar cache".

**Responsáveis.** Sócios: indicar e conseguir as fontes (imprensa, eventos). DiRenzo: conta na Wikidata, pedidos de
orientação e de restauração, edição final. Claude: montar a tabela de fontes, o texto dos pedidos e o conteúdo do
item com as referências, e fazer a volta ao `sameAs`.

**Prazo realista.** Depende das fontes. Com elas em mãos, uma a duas semanas entre pedir orientação, restaurar e
confirmar. Sem fontes independentes, o caminho é primeiro gerar presença externa (Fase D, itens abaixo).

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
6. Fases D e E em paralelo, com os sócios; na Wikidata, seguir a ordem da seção 4.1 (fontes, orientação, restauração).
7. Fase C só com decisão dos sócios.
