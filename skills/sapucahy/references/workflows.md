# Rotinas

Substitua os nomes em maiúsculas por valores reais e use --json. Gere uma chave UUID por intenção de escrita e preserve-a até confirmar o resultado.

- Retomar um projeto com `sapucahy context --project ID`. Consulte `sapucahy graph --item FICHA` para saber o que depende dele.
- Procure duplicatas com `sapucahy tasks list --project ID --q coleta`. Capture com `sapucahy capture "Revisar coleta sexta @Ana" --project ID --key UUID`; confira no retorno como o texto foi interpretado.
- Registre o que fez com `sapucahy log FICHA "Revisei 12 fontes; faltam as de 2019. Próximo: pedir acesso ao acervo."`. Use Markdown curto: o que mudou, evidência, próximo passo.
- Consulte a coleção com `sapucahy collections list --space SPACE`. Copie nomes, opções e tipos exatos. Em edições de extra, preserve os demais campos no objeto inteiro.
- Proponha uma nova ficha com `sapucahy create task --project ID --data '{"title":"Conferir fontes","status":"A fazer","collection":"COLECAO","extra":{"Revisado":false}}' --key UUID`.
- Atualize com `sapucahy propose update FICHA --record-version 3 --next "Confirmar amostra com Ana" --key UUID`. Use --owner apenas se souber o responsável. Registre prazo só se houver compromisso real.
- Crie subprojeto com `sapucahy create project --project PAI --data '{"title":"Coleta","template":"Pesquisa"}' --key UUID`.
- Relacione com `sapucahy create link --data '{"parent":"A","target":"B","relation":"depende de"}' --key UUID`. A depende de B. Outras relações possíveis são gera e substitui.
- Agende com `sapucahy create block --data '{"parent":"FICHA","start":"2027-03-01T13:00:00Z","end":"2027-03-01T14:00:00Z"}' --key UUID`. Preserve o prazo.
- Remova (apagar, desmarcar compromisso, excluir) com `sapucahy archive FICHA --key UUID`, só a pedido explícito. O Sapucahy não apaga: arquivar tira a ficha das listas e do calendário, leva junto os blocos de horário dela e preserva o histórico; o dono desfaz no navegador. Se vier 409 por vínculos, arquive antes o link de dependência (`sapucahy archive LINK`) ou pergunte. Para um compromisso que só mudou de data, altere o prazo e o bloco em vez de arquivar.
- Confira `sapucahy proposals list`. Depois da aprovação consulte `history --since SEQ` e releia a ficha.
- Na revisão semanal, rode `sapucahy review --json` e apresente cada etapa (Entrada, projetos sem próxima ação, fichas paradas, cobranças, prazos, bloqueios). Proponha próximas ações; não arquive nada sem pedido explícito.

Ao encerrar, resuma o que mudou, cite a evidência do resultado e registre a próxima ação pedida. Não invente datas, aprovação ou nomes.

## Repetições

Defina due e repeat na ficha. Use mode completion para gerar a próxima ao concluir ou calendar para prever datas mesmo quando a anterior está aberta. Use frequency daily, weekly, monthly ou yearly, interval inteiro de 1 a 365 e until opcional inclusivo. Para encerrar use {"repeat":null} na ficha que carrega a regra. Em completion, a regra passa para a próxima ficha. Em calendar, altere a original. Não crie fichas futuras manualmente em lote. Consulte `sapucahy occurrences --from 2027-01-01 --to 2027-01-31 --json` para previsões e tasks list para as fichas já geradas. Se o modo não estiver claro, pergunte se a próxima depende da conclusão.

## Checklist e status

Use apenas A fazer, Em andamento, Aguardando, Bloqueado, Em revisão, Concluído ou Cancelado. Filtre com `sapucahy tasks list --status "Em revisão" --json`. Para atualizar etapas, leia a ficha e envie a lista completa com a versão atual, preservando as outras etapas e a ordem. Exemplo de dados para --data: {"checklist":[{"text":"Conferir anexos","done":true},{"text":"Enviar documento","done":false}]}. Marcar itens nunca equivale a concluir a ficha. Nas recorrências os itens da próxima ficha começam desmarcados.
