<p align="center">
  <img src="public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  Planner pessoal auto-hospedado em que agentes de IA trabalham com você por <b>Skill + CLI + API</b>, sem MCP.<br>
  Eles leem o que você liberou, sugerem mudanças que você aprova e registram o que fizeram. Tudo fica num arquivo SQLite no seu servidor.
</p>

<p align="center">
  <b>Português</b> ·
  <a href="docs/i18n/README.en.md">English</a> ·
  <a href="docs/i18n/README.es.md">Español</a> ·
  <a href="docs/i18n/README.fr.md">Français</a> ·
  <a href="docs/i18n/README.it.md">Italiano</a> ·
  <a href="docs/i18n/README.ru.md">Русский</a> ·
  <a href="docs/i18n/README.zh.md">中文</a> ·
  <a href="docs/i18n/README.la.md">Latine</a>
</p>

<p align="center">
  <a href="https://github.com/mateuspestana/sapucahy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/mateuspestana/sapucahy/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Licença AGPL-3.0" src="https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-1d2622">
  <img alt="Node 26" src="https://img.shields.io/badge/node-26-266450">
</p>

![Hoje, no tema claro](docs/screenshots/pt/hoje-light-1366.png)

## O que é

O Sapucahy organiza projetos, fichas (tarefas), coleções com campos próprios, dependências entre fichas e blocos de tempo na agenda. Ele roda no seu servidor, com uma pessoa dona da instância. Funciona inteiro sem IA. Quando você quiser ajuda de um agente (Claude Code, Codex, um bot no Telegram, um script em cron), crie um token para ele na tela **Agentes** e escolha, Space por Space, o que esse token pode fazer.

O nome vem da sapucaia, árvore da Mata Atlântica. A estrela do logo é uma carambola.

## Por que sem MCP

O Model Context Protocol é a forma mais comum de ligar um app a um agente hoje. Notion, Todoist, Asana e Trello mantêm servidores MCP oficiais hospedados. O Sapucahy faz outra escolha, que se apoia em três peças simples:

1. **API REST** com OpenAPI 3.1 (`/api/v1/openapi.json`), esquemas de entrada e de resposta, `Idempotency-Key` e controle de versão por registro.
2. **CLI** `sapucahy`, dois arquivos Node sem dependências de npm, com saída em tabela para pessoas e `--json` para agentes.
3. **Skill** (`skills/sapucahy`), um `SKILL.md` curto com referências que o agente só abre quando precisa. Ela ensina quando usar cada comando, como tratar 409 e por que sugerir antes de escrever.

O que isso traz na prática:

- O cliente não precisa rodar nenhum processo extra. Qualquer agente com shell usa a CLI; qualquer bot com HTTP usa a API.
- A skill só ocupa contexto quando o assunto aparece. Um servidor MCP costuma carregar as definições das suas ferramentas logo no início da sessão.
- As regras ficam no servidor: permissões por Space e por operação, propostas com aprovação, histórico imutável, proveniência declarada (cliente, modelo e versão). Um agente mal configurado não consegue escapar delas, porque a CLI é só um cliente.
- Dá para auditar e depurar com `curl`.

O Obsidian também oferece uma CLI oficial (a partir do instalador 1.12), voltada a automação e integração com ferramentas externas.

## Como se compara

Conferido na documentação pública de cada produto em dezembro de 2026. Esses produtos mudam rápido; abra uma issue se algo ficou desatualizado.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Onde ficam os dados | Um arquivo SQLite no seu servidor | Nuvem do Notion | Nuvem da Doist | Nuvem da Atlassian / da Asana | Arquivos Markdown no seu disco |
| Auto-hospedagem | Sim (Docker Compose) | Não | Não | Não | App local; sincronização opcional |
| Como agentes se conectam | Skill + CLI + REST, um token por agente | Servidor MCP hospedado (OAuth) e API | Servidor MCP hospedado (OAuth) e API | Servidores MCP hospedados e API | CLI oficial; MCP por plugins da comunidade |
| O que o agente pode fazer | Definido por Space: `read`, `suggest`, `log` ou `write`. Sem `write`, toda mudança vira proposta que você aprova | O que a conta conectada pode | O que a conta conectada pode | O que a conta conectada pode | O que o plugin ou a CLI permitem |
| Equipes e colaboração | Não: um dono por instância | Sim | Sim | Sim | Limitada |
| Apps nativos e modo offline | Não: web responsiva, precisa do servidor | Sim (offline por aparelho desde 2025) | Sim | Sim | Sim |

Onde o Sapucahy vence: você controla onde os dados moram e o que cada agente pode ver e fazer. Áreas privadas (como Saúde) ficam invisíveis para qualquer token, e o histórico imutável guarda, em cada mudança, o agente, o cliente e o modelo que ele declarou. Onde ele não compete: trabalho em equipe, editor de páginas livre, apps nativos e uso offline. Se você precisa disso, um dos outros serve melhor.

## Recursos

| | |
|---|---|
| ![Quadro no tema escuro](docs/screenshots/pt/quadro-dark-1366.png) | ![Grafo de dependências](docs/screenshots/pt/grafo-dark-1366.png) |
| **Quadro** com arrastar por mouse ou toque; pelo teclado, o chip de status move a ficha | **Mapa** de dependências; clicar numa ficha acende o que vem antes e o que vem depois dela |
| ![Ficha aberta](docs/screenshots/pt/ficha-light-1366.png) | ![Revisão semanal](docs/screenshots/pt/revisao-light-1366.png) |
| **Ficha** com checklist, notas em Markdown, avanços e histórico | **Revisão semanal** guiada em sete etapas |
| ![Captura em linguagem natural](docs/screenshots/pt/captura-light-1366.png) | <img src="docs/screenshots/pt/hoje-dark-390.png" alt="Hoje no celular, tema escuro" width="260"> |
| **Captura** em linguagem natural, com chips descartáveis | **Celular**, tema escuro |

**Organização.** Spaces (áreas da vida) contêm projetos e subprojetos. Projetos contêm fichas e coleções. Uma coleção tem campos próprios (texto, número, seleção, data, URL, checkbox) e visões em tabela, quadro e calendário. Fichas têm status, responsável, prazo, data para cobrar retorno, próxima ação, checklist, notas em Markdown e prioridade do dia.

**Captura em linguagem natural**, sem IA, no navegador (tecla `C`) e na CLI:

```
Revisar contrato amanhã #Atlas @Bruno ! +pedir minuta
```

vira a ficha "Revisar contrato", com prazo amanhã, no projeto Atlas, responsável Bruno, prioridade de hoje e próxima ação "pedir minuta". Em português, o parser entende hoje, amanhã, depois de amanhã, dias da semana, "dia 20", 20/12, datas ISO, "em 3 dias", "daqui a 2 semanas", "próxima semana" e "fim do mês". Antes de salvar, cada pedaço reconhecido aparece como um chip que você pode descartar.

**Idiomas.** A interface existe em português, inglês, espanhol, francês, italiano, latim, russo e chinês. O seletor fica no rodapé da barra lateral e na tela de entrada; a paleta (`⌘K`) também troca a língua, e a escolha fica salva no navegador. Datas, plurais e dias da semana acompanham a língua, e a captura lê datas na língua escolhida:

| Língua | Datas que a captura entende |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

Trocar de língua não mexe no banco: status, nomes de telas e de blocos ficam guardados em português e só a exibição muda. A API, a CLI e a skill respondem em português. Na CLI, `--lang en` (ou `sapucahy config set lang en`) faz a captura ler datas em outra língua.

**Revisão semanal.** Uma tela em etapas: esvaziar a Entrada, projetos sem próxima ação, fichas paradas há mais de N dias, cobranças vencidas, prazos atrasados, próximos 7 dias e bloqueios com o que cada um segura no grafo. Concluir a revisão fica registrado no histórico.

**Avanços.** Cada ficha e cada projeto têm uma linha do tempo de avanços em Markdown. Um agente com o direito `log` anexa avanços sem poder mudar mais nada e sem passar por aprovação. É a forma de um agente dizer "fiz isto, falta aquilo" sem tocar na ficha.

**Dependências.** Fichas se ligam por "depende de", "gera" e "substitui". A própria ficha mostra o que ela espera e o que ela libera, e você liga outra ficha digitando o nome dela. O grafo em camadas (dagre) aparece em cada projeto, em cada Space e no Mapa da barra lateral, que junta todos os Spaces. Clicar numa ficha destaca a cadeia inteira dela e esmaece o resto. Fichas concluídas ficam escondidas até você pedir, e no celular as camadas descem em vez de irem para a direita.

**Recorrência.** Diária, semanal, mensal ou anual, com intervalo e data final. No modo "ao concluir", a próxima ficha nasce quando você conclui a atual. No modo "calendário", as próximas datas aparecem previstas mesmo com a anterior aberta.

**Calendário (.ics).** Feeds somente leitura, revogáveis, com escopo por Space, para assinar no Calendário do iPhone, do macOS, no Google Agenda ou no Thunderbird. Prazos viram eventos de dia inteiro, blocos de trabalho entram com horário e recorrências aparecem como "(prevista)".

**Importar CSV.** Assistente que lê exportações do Notion, Trello, Todoist ou de uma planilha (vírgula, ponto e vírgula ou tab), sugere o mapeamento das colunas e dos status, mostra uma prévia e importa tudo numa transação. Um botão desfaz a importação inteira, preservando as fichas que você editou depois.

**Teclado.** `⌘K` abre a paleta (busca e comandos), `C` captura, `?` mostra os atalhos, `g h`/`g e`/`g r`/`g m` vão para Hoje, Entrada, Revisão e Mapa, `j`/`k` percorrem linhas, `x` conclui, `1` a `7` mudam o status.

**Visual.** Modo claro e escuro (automático ou fixo), tipografia Piazzolla nos títulos, transições curtas que respeitam `prefers-reduced-motion`, layout testado em 1366 e 390 px de largura. O teste ponta a ponta roda o axe nas telas principais nos dois temas.

## Arquitetura

```mermaid
flowchart LR
  subgraph Clientes
    B[Navegador<br/>React 19]
    C[CLI sapucahy<br/>+ Skill]
    H[Bot HTTP]
    K[App de calendário]
  end
  subgraph Servidor["Servidor (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migrações)]
  end
  B -- cookie de sessão --> A
  C -- token Bearer --> A
  H -- token Bearer --> A
  K -- /cal/TOKEN.ics --> A
  A --> S
```

Tudo é um registro (`records`: Space, projeto, coleção, ficha, bloco, ligação, visão, avanço) guardado como JSON validado por zod. Cada alteração gera um evento imutável (triggers do SQLite impedem `UPDATE` e `DELETE` em `events`). Escritas usam `BEGIN IMMEDIATE`, conferem a `version` do registro e aceitam `Idempotency-Key`, de modo que repetir uma requisição incerta não duplica nada.

### O fluxo de um agente

```mermaid
sequenceDiagram
  participant G as Agente (CLI + Skill)
  participant A as API
  participant D as Dono (navegador)
  G->>A: GET /context/{projeto}
  A-->>G: fichas abertas, dependências, avanços
  G->>A: POST /propose (id, version, mudança) + Idempotency-Key
  A-->>G: proposta pendente
  D->>A: aprova na tela Sugestões
  A-->>A: aplica e grava evento "Sugeriu · Dono aprovou"
  G->>A: POST /log "Fiz X, falta Y"
  A-->>G: avanço registrado (direito log, sem aprovação)
  G->>A: GET /history?since=SEQ
```

## Início rápido (Docker)

Requisitos: Docker com Compose e um proxy HTTPS na frente (Caddy, Tailscale Serve, Cloudflare Tunnel ou outro).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # defina ORIGIN e OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Abra o endereço de `ORIGIN`, cole o código de ativação (`cat ~/.config/sapucahy/setup`) e escolha a senha. O código só vale enquanto não existe conta.

Por padrão a porta fica presa em `127.0.0.1:3110`. Exemplo com Caddy:

```
planner.exemplo.com {
  reverse_proxy 127.0.0.1:3110
}
```

## Desenvolvimento local

Requer Node 26 (o servidor usa `node:sqlite` e `crypto.argon2Sync`, que não existem em versões anteriores).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # cria data-demo/ com dados fictícios e imprime a senha
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` roda os testes unitários e de integração (vitest). `npm run e2e` sobe um servidor temporário, popula os dados de demonstração e percorre a interface no Chromium com Playwright, nos temas claro e escuro, em 1366 e 390 px, com verificação do axe. O e2e precisa da CLI empacotada (`ops/package.sh`); defina `CHROMIUM_PATH` para usar um Chromium do sistema.

`npm run seed:demo -- data-demo en` cria a demonstração em outra língua, e `npm run screenshots` refaz as capturas deste README nas oito línguas, em `docs/screenshots/<língua>/`.

## Configuração

| Variável | Padrão | Para quê |
|---|---|---|
| `ORIGIN` | (obrigatória no Compose) | Endereço público exato. Define cookie `__Host-` com HTTPS, a checagem de Origin e o `servers` do OpenAPI |
| `OWNER_NAME` | `Proprietário` | Nome que aparece no histórico ("Sugeriu · Nome aprovou") |
| `PRIVATE_AREAS` | `Saúde` | Títulos de Spaces/projetos que nascem privados, separados por vírgula; acentos e maiúsculas não importam |
| `PLANNER_TZ` | `America/Sao_Paulo` | Fuso das datas civis: hoje, prazos, recorrências |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Onde o Compose publica a porta |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | Arquivo com o código de ativação do primeiro acesso |
| `DATA` | `data` (`/data` na imagem) | Pasta do banco, fora do Docker |

## Agentes

1. Em **Agentes**, crie um token, dê um nome e escolha os direitos por Space:

   | Direito | Permite |
   |---|---|
   | `read` | consultar fichas, contexto, grafo, histórico e revisão |
   | `suggest` | enviar propostas, que esperam sua aprovação |
   | `log` | anexar avanços; não altera nenhum outro campo |
   | `write` | aplicar mudanças direto (`--direct`) |

   O token aparece uma vez. Guarde num arquivo com permissão 600.

2. Instale a CLI e a skill:

   ```sh
   ops/package.sh                          # gera sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.exemplo.com
   sapucahy config set tokenFile ~/.config/sapucahy/meu-agente.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # ou a pasta de skills do seu agente
   sapucahy whoami
   ```

3. Peça ao agente algo como "retome o projeto Orion e me diga a próxima ação". A skill orienta o resto.

Sem shell? Use a API direto:

```sh
curl -s https://planner.exemplo.com/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: Meu bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"ID-DA-FICHA","text":"Rodei a coleta; 3 fontes falharam."}'
```

Erros chegam como `{"error": "mensagem"}`. 401: token inválido. 403/404: fora do escopo. 409: a versão mudou, releia antes de tentar de novo. 422: corpo inválido.

## CLI

```
sapucahy today                     o dia: prioridades, atrasos, cobranças, agenda
sapucahy next --project ID         próximas ações por prazo
sapucahy review                    revisão semanal
sapucahy context --project ID      retomar um projeto
sapucahy capture "TEXTO"           captura em linguagem natural (--raw desliga)
sapucahy capture "TEXTO" --lang en  datas em outra língua (ou config set lang)
sapucahy log ID "TEXTO"            registrar avanço
sapucahy done ID                   propor conclusão (--direct aplica)
sapucahy archive ID                propor arquivamento (some das listas; desfaz no histórico)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     sempre sugestão
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help COMANDO
```

Sem opções, a saída é uma tabela legível. `--json` devolve JSON compacto e `--pretty`, JSON indentado.

## API e calendário

- `GET /api/v1/openapi.json`: contrato completo, com esquemas de resposta.
- `GET /api/v1/history?since=SEQ&limit=N`: leitura incremental.
- `GET /api/v1/review?stale=14`: dados da revisão.
- `POST /api/v1/import` e `POST /api/v1/import/{lote}/undo`: importação (só o dono).
- `GET /cal/{token}.ics`: feed de calendário. O endereço aparece uma vez ao criar o feed em **Agentes** e pode ser revogado.

## Backup e restauração

`ops/deploy.sh` faz backup antes de cada atualização, marca a imagem anterior como `sapucahy:previous` e instala um timer do systemd que roda `ops/backup.sh` todo dia.

- `ops/backup.sh`: cópia consistente do SQLite (via `backup.mjs`, sem rede) com manifesto e retenção de 7 diários, 4 semanais e 3 mensais.
- `ops/restore-test.sh`: restaura o último backup numa pasta temporária e verifica integridade e contagens.
- `ops/offsite.sh --destino-aprovado`: envia a pasta de backups com `restic` (defina `RESTIC_REPOSITORY` e `RESTIC_PASSWORD_FILE`).
- `ops/smoke.sh`: recria o contêiner e confere que os dados persistem.

Para voltar à versão anterior: `RELEASE=previous docker compose up -d`.

## Segurança

- Senha com argon2id; sessão em cookie `HttpOnly`, `SameSite=Strict` e `__Host-` sob HTTPS; 10 tentativas de login por minuto.
- Escritas pelo navegador exigem `Origin` igual a `ORIGIN`; escritas por agentes exigem token Bearer (guardado como hash).
- CSP `default-src 'self'`, sem scripts externos; Markdown passa por DOMPurify.
- Contêiner somente leitura, sem capabilities, `no-new-privileges`, porta presa em `127.0.0.1`.
- Áreas privadas e tudo abaixo delas somem para agentes e para feeds de calendário.
- O planner trata texto vindo de agentes como dado. A skill instrui o agente a fazer o mesmo com texto vindo do planner, contra injeção de instruções.

Encontrou uma falha? Abra uma issue sem detalhes e peça um canal privado.

## Limites e próximos passos

- Uma pessoa por instância. Agentes são muitos; donos, um.
- A interface atualiza ao focar a janela e após cada ação; ainda não há atualização em tempo real (SSE).
- Ainda não é um PWA instalável com uso offline.
- Pensado para uso pessoal. A cada consulta o servidor lê todos os registros do SQLite e filtra pelas permissões em memória, o que é simples e rápido em escala pessoal, mas não foi medido com volumes grandes.

## Licença

[AGPL-3.0](LICENSE). Se você oferece uma versão modificada como serviço na rede, precisa disponibilizar o código-fonte dela aos usuários.

Feito por Matheus C. Pestana.
