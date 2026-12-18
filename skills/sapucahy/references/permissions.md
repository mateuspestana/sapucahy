# Permissões e erros

Direitos são concedidos por Space e valem para os descendentes. Projetos privados (e tudo dentro deles) nunca aparecem para agentes.

| Direito | Permite |
|---|---|
| `read` | consultas, contexto, grafo, histórico, revisão |
| `suggest` | enviar propostas; o proprietário aprova ou rejeita no navegador |
| `log` | anexar avanços (`sapucahy log`); não altera nenhum outro campo e não passa por aprovação |
| `write` | aplicar mudanças com `--direct` |

`propose` sempre cria sugestão. Só o proprietário aprova, importa CSV, materializa ocorrências e gerencia feeds de calendário.

Erros chegam como `{"error": "mensagem"}` com o status HTTP:

- **401**: token inválido ou revogado. Pare e peça reconfiguração por canal seguro.
- **403/404**: fora do escopo ou inexistente. Informe e não tente contornar.
- **409**: a versão mudou. Releia, compare a intenção com o estado novo e peça decisão se houver conflito.
- **422**: corpo inválido. Confira esquema, campos, datas e relações em `/api/v1/openapi.json`.
- **Rede caiu**: confira `proposals list` ou `history --since` antes de repetir com a mesma chave.
