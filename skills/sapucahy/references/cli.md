# CLI

Requer Node 26. Instale a CLI empacotada pelo proprietário (`npm install -g ./sapucahy-VERSÃO.tgz`) ou rode `node cli.mjs` a partir do repositório.

## Configuração

A configuração fica em `~/.config/sapucahy/config.json` (ou `$XDG_CONFIG_HOME/sapucahy`), com permissão 600:

```sh
sapucahy config set url https://planner.exemplo.com
sapucahy config set tokenFile ~/.config/sapucahy/agente.token
sapucahy config set client "Claude Code"
sapucahy config set model "nome-do-modelo"      # opcional
sapucahy config show                             # o token aparece mascarado
```

Variáveis de ambiente têm precedência: `SAPUCAHY_URL`, `SAPUCAHY_TOKEN` (injetado por gerenciador de segredos), `SAPUCAHY_TOKEN_FILE`, `SAPUCAHY_CLIENT`, `SAPUCAHY_MODEL`, `SAPUCAHY_MODEL_VERSION`. Não há URL padrão: aponte só para uma instância confiável.

`scripts/check-connection.sh` valida a conexão sem imprimir segredos. `sapucahy skill install --dir PASTA` baixa esta skill na versão do servidor.

## Saída

Sem opções, listagens saem em tabela legível. `--json` devolve JSON compacto (use em automação), `--pretty` devolve JSON indentado. `--data -` lê o corpo JSON da entrada padrão.

## Comandos

| Comando | Uso |
|---|---|
| `whoami` | agente, cliente declarado e direitos por Space |
| `spaces/projects/collections/tasks/records list` | `--space ID`, `--project ID`, `--q texto`, `--status "Em revisão"` |
| `context --project ID` | retomada de projeto |
| `today`, `next [--project ID]`, `review [--stale 14]` | rotinas diárias e semanais |
| `capture "TEXTO" [--project ID] [--lang CÓDIGO] [--raw]` | captura em linguagem natural |
| `log ID "TEXTO"` | avanço em Markdown numa ficha ou projeto |
| `done ID` | propõe (ou aplica com `--direct`) o status Concluído |
| `archive ID` | propõe (ou aplica com `--direct`) o arquivamento; os blocos de horário da ficha vão junto |
| `create TIPO --data JSON` | task, project, collection, link, block ou update |
| `update ID --record-version N [campos]` | altera; sem `--direct` vira proposta |
| `propose update ID ...` | sempre sugestão, mesmo com `write` |
| `proposals list` | estados das sugestões deste agente |
| `graph --item ID` | vizinhos no grafo de dependências |
| `occurrences --from AAAA-MM-DD --to AAAA-MM-DD` | previsões de recorrências |
| `history [--since SEQ] [--limit N] [--agent ID] [--client X] [--model X] [--from ISO] [--to ISO]` | eventos autorizados |

Datas de prazo usam AAAA-MM-DD no fuso do planner (o servidor informa em `whoami`/`/session`). Horários de blocos usam UTC ISO 8601.

## Captura em linguagem natural

`sapucahy capture "Revisar contrato sexta #Atlas @Bruno ! +pedir minuta"` cria a ficha "Revisar contrato" com prazo na próxima sexta, no projeto Atlas, responsável Bruno, prioridade de hoje e próxima ação "pedir minuta".

- Datas: hoje, amanhã, depois de amanhã, dias da semana ("sexta", "na próxima terça"), "dia 20", 20/12, 2027-01-15, "em 3 dias", "daqui a 2 semanas", "próxima semana", "fim do mês".
- `#Projeto` ou `#"Nome com espaço"`, `@Pessoa` ou `@"Nome Sobrenome"`, `!` isolado para prioridade, `+` para a próxima ação (até o fim do texto).
- `--raw` grava o texto literal, sem interpretar.
- As datas são lidas em português por padrão. `--lang en|es|fr|it|la|ru|zh` (ou `sapucahy config set lang en`, ou `SAPUCAHY_LANG`) lê datas em outra língua: `tomorrow`, `mañana`, `demain`, `domani`, `cras`, `завтра`, `明天`.
