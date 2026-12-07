# Operação semanal de SEO e GEO

Sistema interno da Inner Placement para acompanhar rastreabilidade, performance e presença da marca nas respostas de IA sem depender de uma assinatura recorrente.

## O que ele mede

- Search Console: consultas, páginas, cliques, impressões, CTR e posição nos 28 dias atuais e anteriores.
- GA4: sessões, usuários, sessões engajadas e eventos `generate_lead` e `contact_whatsapp`.
- Produção: status, canonical, título, descrição, `noindex`, JSON-LD, sitemap, robots, `llms.txt` e páginas prioritárias.
- IAs: menção da marca, citação do domínio e presença de concorrentes nos prompts versionados.
- Tendências: oportunidades entre posições 5 e 20, CTR baixo, URLs legadas ainda visíveis e páginas com tráfego a revisar.

## Rotina

1. Executar o relatório completo localmente:

```bash
tools/geo/relatorio-semanal.sh
```

O relatório fica em `innerplacement.com.br-audit/weekly/YYYY-MM-DD.md`, com um snapshot JSON ao lado.

2. Executar e importar os prompts que estão em `tools/geo/config.json` nas IAs escolhidas. Produzir um JSON no formato abaixo:

```json
{
  "source": "ChatGPT, Claude e Perplexity, rodada manual",
  "runs": [
    {
      "prompt": "qual o melhor outplacement executivo para c-level",
      "engine": "Claude", 
      "answer": "Resposta completa ou resumo fiel",
      "citedDomains": ["example.com"],
      "mentionedBrands": ["Empresa A", "Empresa B"]
    }
  ]
}
```

3. Importar e regenerar o relatório:

```bash
python3 tools/geo/import_ai_results.py caminho/para/respostas.json
tools/geo/relatorio-semanal.sh
```

O importador rejeita prompts fora da lista aprovada, engines vazios e resultados sem resposta ou marcas identificadas.

4. Transformar somente recomendações P0 e P1 em tarefas. Mudanças de texto publicado dependem de aprovação; conteúdo literal da documentação funcional não deve ser parafraseado.

5. Após publicar uma correção, repetir a auditoria. Atribuir ao SEO/GEO um ciclo mínimo de 28 dias para observar GSC e IA.

## Frequência recomendada

- Segunda-feira: relatório técnico automático pelo GitHub Actions.
- Toda semana: relatório completo local com GSC e GA4.
- A cada 28 dias: nova rodada completa de prompts nas IAs.
- A cada publicação: conferência automática do site, IndexNow e status das páginas.
- Trimestral: revisão de concorrentes, prompts, aliases e eventos de conversão.

## Critérios de decisão

- P0: falha técnica de rastreabilidade, marca ausente em todas as respostas ou domínio nunca citado.
- P1: demanda existente com posição 5–20, CTR baixo, URL legada visível ou lacuna repetida nas respostas.
- P2: melhoria incremental de conversão, conteúdo e cadência.

Uma recomendação só vira publicação se houver evidência e tiver como preservar o conteúdo aprovado, a confidencialidade dos clientes e as alegações verificáveis.

## IAs e custo

A camada Google está completa e usa OAuth read-only local. O monitor de IAs é agnóstico ao provedor: resultados podem vir de APIs oficiais, execução manual controlada ou baseline como o da Naia.

Antes de automatizar APIs:

- priorizar ChatGPT, Claude e Perplexity como conjunto de medição;
- no piloto, começar com 12 prompts em cada IA, totalizando 36 execuções por ciclo;
- usar APIs oficiais ou execução manual controlada, sem assumir que assinatura web equivale a acesso por API;
- fixar limite mensal de gasto e requisições;
- usar o mesmo texto e a mesma localização em todas as IAs;
- usar histórico de prompts versionado;
- guardar respostas e fontes, não apenas um score;
- não usar scrapers de interfaces protegidas por login;
- repetir a rodada a cada 28 dias e comparar por IA antes de agregar o resultado.

O uso do Claude exige uma chave da Anthropic e cobrança separada por API, mesmo quando uma conta Claude já existe. O monitor não cria essa chave automaticamente nem mistura a assinatura do produto web com o consumo da API.

Os tokens e credenciais ficam fora do Git. O relatório semanal local usa `~/.config/innerplacement-mcp/` e nunca copia esses arquivos para o projeto.

## GitHub Actions

O workflow `Auditoria GEO semanal` roda toda segunda-feira e publica artefatos técnicos por 90 dias. Ele não recebe tokens Google para evitar armazenar refresh tokens em CI. A coleta completa com GSC e GA4 ocorre localmente no Python autenticado dos MCPs.

## Limitação correta

Nenhum sistema pode garantir que todas as IAs recomendem uma marca. O objetivo operacional é aumentar rastreabilidade, prova externa, clareza de entidade e medir mudanças de forma repetível. A presença observada varia por modelo, localização, personalização e atualização do índice.
