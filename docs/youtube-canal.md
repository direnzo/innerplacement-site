# Canal do YouTube: diagnóstico e proposta (07/12/2026)

Canal: https://www.youtube.com/@InnerPlacement (ID `UCJAzH5dNz2Q7MY-E0QIk_Rg`). Regras de texto: `docs/instrucoes-redes-sociais.md`.
Base dos textos novos: frases já aprovadas no site (home, FAQ, página de outplacement). **Nada desta proposta foi aplicado**,
exceto o que está em "Já feito".

## Já feito (07/12/2026)

- Banner novo (`teste/youtube/inner-youtube-banner-2560x1440.jpg`), marca d'água coral em todo o vídeo, link do WhatsApp.
- Aplicado com ok do dono: descrição do canal, palavras-chave, padrão de envio, guia Início com trailer
  (vídeo `9MprmieKSDE`), playlists renomeadas (Transition Platinum, Next Level), playlists GoFAST excluídas,
  títulos e descrições dos 9 vídeos, 4 posts (apresentação na aba Comunidade; enquete, depoimento da
  Fabíola com o vídeo e números na aba Posts).
- Descrições dos 6 depoimentos reescritas a partir da transcrição automática (`teste/youtube/transcricoes.md`,
  fora do git), cada uma com uma citação literal e o link da página do programa.
- **Não feito:** o vídeo da Fabíola (`BnlNnPS8aZs`) está marcado como "conteúdo para crianças", e é por isso
  que os comentários estão desativados. Trocar para "não é para crianças" é declaração do dono no Studio
  (Detalhes do vídeo → Público).

## Texto para a página Depoimentos do site (aplicado em 07/12/2026 no `depoimentos.json`, sem commit; falta conferir no áudio)

Os 6 vídeos já estão ligados em `src/data/depoimentos.json` (alteração local ainda não commitada). Pela regra
do arquivo, no formato vídeo o `texto` é a transcrição de um trecho da fala. Quatro estão vazios. Proposta de
trechos, tirados da legenda automática: **conferir ouvindo o vídeo** antes de usar, e com aprovação dos sócios
(texto novo no site).

| id | Proposta de `texto` | Proposta de `cargo` |
|---|---|---|
| `alessandra` | Eu realmente eu não precisava de uma trilha já desenhada, eu precisava cocriar com vocês. E eu entrei mais segura, me conhecendo mais em alguns aspectos. | (vazio, ela não diz no vídeo) |
| `luciano` | Trabalhamos sim a questão das competências e com ferramentas, com estratégias, metodologia. Contudo, chegou o momento que a gente começou a trabalhar coisas mais profundas, que é aí que eu acho que foi a virada da chave. | Head de Vendas e Operações, Brasil e Argentina |
| `ricardo` | […] essa parte humana mostrar que sim, é possível, que tá tudo bem, você vai se realocar […] Eu acho que foi muito humano da parte da empresa fazer isso por nós. | Analista tributário |
| `cliente-platinum` | Eu saí desse processo sendo um profissional melhor, mais segura e dominando melhor as minhas habilidades. Então eu fiquei mais consciente das habilidades que eu tenho. | (vazio) |

Observações:

- `cliente-platinum`: no vídeo a depoente diz o próprio nome (Gisele). No JSON já existe "Gisele Hinz,
  Superintendente de TI, Platinum". Se for a mesma pessoa e ela autorizar o nome, dá para unir os dois cartões.
- `fabiola`: o texto atual (doc. funcional) bate com a fala do vídeo (2:29 e 2:48). Nada a mudar.
- `thiago`: o texto atual não está no corte de 53 s do YouTube (deve vir da gravação completa). Alternativa
  que está no vídeo: "Coisas que eu destravei com as coisas que eu conheci sobre mim mesmo, sem dúvida, me
  ajudaram a fazer os movimentos que eu fiz recentemente."
- `programa` dos vídeos: o JSON usa "Platinum" e "Focus". O canal agora usa "Transition Platinum" e
  "Transition Focus". Alinhar é decisão de conteúdo.
- O nome "BHP" no cargo do Thiago cita empresa cliente; as instruções de marca só liberam Mosaic, BCG e
  Santillana. Confirmar se há autorização.

## Links externos nos posts (verificação do YouTube)

Para links clicáveis em posts, o YouTube pede a **verificação única por telefone** do canal: em
https://www.youtube.com/verify, escolher país, receber o código por SMS ou ligação e digitar. Só o dono faz
(o número e o código são dele). Depois disso, também ficam liberadas miniaturas personalizadas e vídeos com
mais de 15 minutos. Os posts já publicados mostram o link como texto; para ficarem clicáveis, editar ou
republicar depois da verificação.

## Diagnóstico

| Item | Hoje | Problema |
|---|---|---|
| Descrição do canal | "…consolidação na posição atual…", "100% personalizado as demandas", "mais de 15 anos", "mais de 1.500" | "posição" está na lista proibida; "100%" não é número autorizado; números fora da redação exata; falta crase em "às" |
| Guia "Início" | desligada | canal abre direto em Vídeos, sem trailer nem seções por tema |
| Palavras-chave | vazias | — |
| Padrões de envio | título e descrição vazios | cada vídeo novo começa do zero (link e assinatura esquecidos) |
| Playlist "Programa Platinum Inner Placement" | nome antigo | o programa hoje é Transition Platinum |
| Playlists "TCI GoFAST - Entrevistas/Currículos" | não listadas, 0 vídeos | "Go Fast" é termo proibido; vazias |
| Playlists em geral | sem descrição | — |
| Vídeo "Depoimento Focus Go Fast \| Ricardo" | "Go Fast"; descrição "Como é importante termos depoimentos…" | termo proibido; descrição não fala do vídeo |
| Vídeo "Depoimento Platinum \| Fabiola Dotta" | "Programa Platinum"; comentários desativados | nome antigo; grafia do site é "Fabíola" |
| Vídeo "Depoimento Platinum \| Como encontrar seu próximo passo…" | "Platinum"; "InnerPlacement" | nome antigo; grafia da marca |
| Vídeo "Depoimento Next Level \| Luciano Silva" | "programa de coaching para executivos… posição… posições" | termos fora do vocabulário; texto antigo |
| Vídeo "Depoimento Next Level \| Como Tiago se preparou…" | 85 caracteres; sem link no fim | passa dos 70; no site o depoente é "Thiago Celso": **confirmar se é a mesma pessoa** |
| Vídeo "Depoimento Next Level \| Novas responsabilidades…" | "InnerPlacement" | grafia da marca |
| Short "Networking executivo na transição: sua rede conhece você ou o seu cargo?" | "rede", "cargo" | dois termos proibidos no título |
| Short "Networking não começa quando você precisa dele" | "nova posição", "cargos"; sem link | termos proibidos |
| Short "Seu próximo passo na carreira…" | não listado; "InnerPlacement" | grafia da marca; decidir se publica |

## Proposta

### Descrição do canal (montada com frases aprovadas da home e da FAQ)

```text
A Inner Placement é uma consultoria que apoia executivos e empresas quando uma trajetória precisa avançar, ajustar-se ou fazer uma transição, com método, leitura cuidadosa e acompanhamento individual.

Atuamos em três movimentos: avançar, quando é preciso estar pronto para mais; ajustar, quando algo relevante precisa mudar; e transitar, quando um ciclo termina e o próximo movimento precisa ser construído.

Programas: Next Level, o Executive Alignment e Transition (Transition Platinum e Transition Focus).

Somos três sócios, Paula Oliveira, César Cordeiro e Débora Ereno.
+15 anos de experiência dos sócios
+1500 profissionais atendidos na história dos sócios

Todo movimento de carreira começa com uma conversa.
https://innerplacement.com.br/
```

### Palavras-chave

`Inner Placement, outplacement, transição de carreira, recolocação profissional, carreira executiva, desenvolvimento de líderes, Next Level, Transition, Executive Alignment`

### Padrão de envio (descrição)

```text
[duas ou três frases sobre o vídeo]

Conheça a Inner Placement: https://innerplacement.com.br/
Todo movimento de carreira começa com uma conversa.

#InnerPlacement #carreiraexecutiva #transicaodecarreira
```

### Guia "Início"

Ligar, com: trailer para quem não é inscrito = vídeo "Depoimento Platinum | Como encontrar seu próximo passo na carreira?"
(fala do método, 1:40); seções = Depoimentos, Programa Next Level, Conexões que movem, Shorts.

### Playlists

- "Programa Platinum Inner Placement" → **"Transition Platinum"**.
- "Programa Next Level Inner Placement" → **"Next Level"**.
- "TCI GoFAST - Entrevistas" e "TCI GoFAST - Currículos": **excluir** (vazias, não listadas). Exclusão não tem volta: só com ok.

### Vídeos (títulos; descrições seguem o padrão acima)

| Hoje | Proposta |
|---|---|
| Depoimento Focus Go Fast \| Ricardo | Depoimento Transition Focus \| Ricardo Mazzei |
| Depoimento Platinum \| Fabiola Dotta | Depoimento Transition Platinum \| Fabíola Dotta (e reativar comentários) |
| Depoimento Platinum \| Como encontrar seu próximo passo na carreira? | Depoimento Transition Platinum \| Como encontrar seu próximo passo? |
| Depoimento Next Level \| Como Tiago se preparou para chegar à maior multinacional do seu setor | Depoimento Next Level \| Como Tiago se preparou para o próximo passo |
| Networking executivo na transição: sua rede conhece você ou o seu cargo? | Network na transição: quem conhece você além da sua função? |
| Networking não começa quando você precisa dele | (título ok; trocar "nova posição"/"cargos" na descrição) |

Descrição do Luciano Silva (sem fala inventada):

```text
Luciano Silva conta como foi o Next Level da Inner Placement, o programa de desenvolvimento de carreira para executivos.

Conheça a Inner Placement: https://innerplacement.com.br/
Todo movimento de carreira começa com uma conversa.

#InnerPlacement #carreiraexecutiva #desenvolvimentodelideres
```

## Posts da Comunidade (rascunhos, nada publicado)

**1. Apresentação**

```text
Que movimento a sua carreira pede agora?

➜ Avançar, quando é preciso estar pronto para mais.
➜ Ajustar, quando algo relevante precisa mudar.
➜ Transitar, quando um ciclo termina e o próximo movimento precisa ser construído.

Neste canal, a Inner Placement compartilha depoimentos e reflexões sobre esses momentos decisivos.

Todo movimento de carreira começa com uma conversa: https://innerplacement.com.br/
```

**2. Enquete**

Pergunta: `Qual destes momentos descreve melhor a sua carreira hoje?`
Opções: `Avançar: estar pronto para mais` / `Ajustar: algo relevante precisa mudar` / `Transitar: encerrar um ciclo` / `Ainda estou avaliando`

**3. Depoimento (fala literal de `src/data/depoimentos.json`, com link do vídeo)**

```text
"Foi uma transição muito estruturada, importante para eu entender quem eu era e o que eu podia fazer."
Fabíola Dotta, Gerente de RH, sobre o Transition Platinum.

Assista ao depoimento completo: [link do vídeo]
```

**4. Números**

```text
+15 anos de experiência dos sócios
+1500 profissionais atendidos na história dos sócios
86% recolocados, em média, em 4,5 meses

Se a sua carreira está num momento decisivo, converse com a Inner Placement:
https://wa.me/5511984311675
```
