# API REST

Base `/api/v1` no endereço HTTPS configurado. O contrato completo, com esquemas de entrada e de resposta, está em `GET /api/v1/openapi.json` (autenticado).

Cabeçalhos:

- `Authorization: Bearer TOKEN` do agente.
- `Content-Type: application/json` em todo POST.
- `Idempotency-Key: UUID` única por intenção de escrita; reutilize-a ao repetir.
- `X-Client` identifica o cliente; `X-Model` e `X-Model-Version` são opcionais e vão para o histórico como declaração. Codifique com `encodeURIComponent`.

Leitura:

- `GET /session` precisa devolver `logged: true`; inclui `owner`, `timezone` e `version`.
- `GET /records?type=task&parent=ID&q=texto&status=Bloqueado`
- `GET /context/{id}` (inclui `updates`, os avanços mais recentes), `GET /graph/{id}`, `GET /proposals`
- `GET /history?since=SEQ&limit=N`: cursor incremental pelo campo `seq`.
- `GET /review?stale=14`: revisão semanal.
- `GET /occurrences?from=AAAA-MM-DD&to=AAAA-MM-DD`: previsões de recorrências (até 366 dias).
- `GET /skill`: arquivos desta skill na versão do servidor.

Escrita:

- `POST /log` `{"parent":"ID","text":"Markdown"}`: avanço (direito `log` ou `write`).
- `POST /propose`: sugestão. `POST /changes`: aplica, se autorizado.
  - Criar: `{"type":"task","data":{"title":"Revisar","parent":"UUID","status":"A fazer"}}`
  - Atualizar: `{"type":"task","id":"UUID","version":3,"data":{"next":"Ligar para Ana"}}`
  - Um resultado com `state: "pending"` aguarda o proprietário.

Campos úteis da ficha: `status` (lista em `statuses` no OpenAPI), `due` e `follow` (AAAA-MM-DD), `next`, `owner`, `priority` (data do dia em que é prioridade), `checklist` (até 200 itens `{text, done}`; a edição substitui a lista inteira), `repeat`, `extra` (campos da coleção).
