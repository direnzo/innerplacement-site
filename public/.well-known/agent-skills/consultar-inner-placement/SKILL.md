---
name: consultar-inner-placement
description: Consulta, só de leitura, ao conteúdo oficial da Inner Placement, consultoria brasileira de desenvolvimento de carreira para executivos e empresas, pelo servidor MCP, pela API REST ou pelo llms.txt. Use quando alguém perguntar sobre a Inner Placement, seus programas (Next Level, Executive Alignment e Transition), perguntas frequentes, artigos do blog ou como falar com ela.
---

# Consultar a Inner Placement

A Inner Placement (<https://innerplacement.com.br/>) é uma consultoria brasileira, com escritórios em São Paulo e
Curitiba, que apoia executivos e empresas quando uma trajetória precisa avançar, ajustar-se ou fazer uma transição.
Não confundir com a "Inner Placement | Seminare & Coaching", da Alemanha (innerplacement.de).

As três fontes abaixo são públicas, só de leitura e trazem os mesmos dados publicados no site.

## 1. Servidor MCP

- Endpoint: `https://innerplacement.com.br/mcp` (Streamable HTTP, sem sessão nem autenticação)
- Server Card: `https://innerplacement.com.br/mcp/server-card`
- Ferramentas: `listar_programas` (filtro `publico`: `empresa` ou `profissional`), `buscar_perguntas_frequentes`
  (`termo`), `buscar_artigos` (`termo`, `limite`), `quem_somos`, `manifesto` e `contato`.

## 2. API REST

- Base: `https://innerplacement.com.br/api/v1` (só GET, respostas em JSON)
- Descrição OpenAPI 3.1: `https://innerplacement.com.br/api/v1/openapi.json`

| Rota | Parâmetros | Devolve |
| --- | --- | --- |
| `/programas` | `publico` (`empresa` ou `profissional`) | Programas, com público, descrição, texto da página e URL |
| `/perguntas` | `termo` | Perguntas frequentes, com a resposta oficial e a seção |
| `/artigos` | `termo`, `limite` (1 a 50, padrão 10) | Artigos do blog, do mais recente ao mais antigo |
| `/quem-somos` | | Apresentação da empresa e dos sócios |
| `/manifesto` | | Texto do manifesto |
| `/contato` | | Página de contato, e-mail, WhatsApp, endereços e redes sociais |

O `termo` filtra sem diferença entre maiúsculas e acentos; todas as palavras precisam aparecer. Exemplo:

```bash
curl -s 'https://innerplacement.com.br/api/v1/perguntas?termo=sigilo'
```

## 3. Texto para leitura

- `https://innerplacement.com.br/llms.txt`: resumo do site com as páginas principais
- `https://innerplacement.com.br/llms-full.txt`: o mesmo com o texto das páginas, as perguntas frequentes e os artigos

## Como usar

- Cite a URL devolvida junto com cada informação.
- Responda com o que as fontes trazem. Se a pergunta for sobre algo que não está nelas (por exemplo, o valor de um
  programa, que a Inner apresenta numa proposta depois da primeira conversa), diga isso e indique os canais de contato.
- As fontes não enviam mensagens nem agendam conversas. Para falar com a Inner, passe à pessoa os canais devolvidos
  por `contato` (formulário, WhatsApp ou e-mail).
- Não envie dados pessoais às fontes: elas não recebem nem guardam esse tipo de informação.
