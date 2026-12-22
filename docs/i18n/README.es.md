<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  Planificador personal autoalojado en el que agentes de IA trabajan contigo mediante <b>Skill + CLI + API</b>, sin MCP.<br>
  Leen lo que autorizas, sugieren cambios que tú apruebas y registran lo que hicieron. Todo queda en un archivo SQLite en tu servidor.
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <a href="README.en.md">English</a> ·
  <b>Español</b> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.la.md">Latine</a>
</p>


![Hoy, tema claro](../screenshots/es/hoje-light-1366.png)

## Qué es

Sapucahy organiza proyectos, fichas (tareas), colecciones con campos propios, dependencias entre fichas y bloques de tiempo en la agenda. Corre en tu servidor y tiene una sola persona dueña. Funciona por completo sin IA. Cuando quieras ayuda de un agente (Claude Code, Codex, un bot de Telegram, un script en cron), crea un token en la pantalla **Agentes** y elige, Space por Space, qué puede hacer.

El nombre viene de la sapucaia, un árbol de la Mata Atlántica brasileña. La estrella del logo es una carambola.

## Por qué sin MCP

El Model Context Protocol es hoy la forma más común de conectar una app con un agente. Notion, Todoist, Asana y Trello mantienen servidores MCP oficiales alojados. Sapucahy toma otro camino con tres piezas sencillas:

1. **API REST** con OpenAPI 3.1 (`/api/v1/openapi.json`), esquemas de entrada y de respuesta, `Idempotency-Key` y control de versión por registro.
2. **CLI** `sapucahy`, dos archivos de Node sin dependencias de npm, con tablas para personas y `--json` para agentes.
3. **Skill** (`skills/sapucahy`), un `SKILL.md` corto con referencias que el agente abre solo cuando las necesita. Enseña cuándo usar cada comando, cómo tratar un 409 y por qué sugerir antes de escribir.

En la práctica:

- El cliente no ejecuta ningún proceso adicional. Cualquier agente con shell usa la CLI; cualquier bot con HTTP usa la API.
- La skill solo ocupa contexto cuando el tema aparece. Un servidor MCP suele cargar las definiciones de sus herramientas al inicio de la sesión.
- Las reglas viven en el servidor: permisos por Space y por operación, propuestas con aprobación, historial inmutable y procedencia declarada (cliente, modelo y versión). Un agente mal configurado no puede saltárselas, porque la CLI es solo un cliente.
- Todo se puede auditar y depurar con `curl`.

Obsidian también ofrece una CLI oficial (desde el instalador 1.12) para automatización e integración con herramientas externas.

## Comparación

Verificado en la documentación pública de cada producto en diciembre de 2026. Estos productos cambian rápido; abre un issue si algo quedó desactualizado.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Dónde están los datos | Un archivo SQLite en tu servidor | Nube de Notion | Nube de Doist | Nube de Atlassian / Asana | Archivos Markdown en tu disco |
| Autoalojamiento | Sí (Docker Compose) | No | No | No | App local; sincronización opcional |
| Cómo se conectan los agentes | Skill + CLI + REST, un token por agente | Servidor MCP alojado (OAuth) y API | Servidor MCP alojado (OAuth) y API | Servidores MCP alojados y API | CLI oficial; MCP con plugins de la comunidad |
| Qué puede hacer un agente | Definido por Space: `read`, `suggest`, `log` o `write`. Sin `write`, todo cambio es una propuesta que apruebas | Lo que pueda la cuenta conectada | Lo que pueda la cuenta conectada | Lo que pueda la cuenta conectada | Lo que permita el plugin o la CLI |
| Equipos y colaboración | No: una persona dueña por instancia | Sí | Sí | Sí | Limitada |
| Apps nativas y uso sin conexión | No: web adaptable, necesita el servidor | Sí (sin conexión por dispositivo desde 2025) | Sí | Sí | Sí |

Donde gana Sapucahy: tú decides dónde viven los datos y qué puede ver y hacer cada agente. Las áreas privadas (como Salud) son invisibles para cualquier token, y el historial inmutable guarda en cada cambio el agente, el cliente y el modelo declarado. Donde no compite: trabajo en equipo, edición libre de páginas, apps nativas y uso sin conexión. Si necesitas eso, otra herramienta te servirá mejor.

## Funciones

| | |
|---|---|
| ![Tablero, tema oscuro](../screenshots/es/quadro-dark-1366.png) | ![Grafo de dependencias](../screenshots/es/grafo-dark-1366.png) |
| **Tablero** con arrastre por ratón o táctil; con el teclado, el chip de estado mueve la ficha | **Mapa** de dependencias; al hacer clic en una ficha se ilumina lo que va antes y después de ella |
| ![Ficha abierta](../screenshots/es/ficha-light-1366.png) | ![Revisión semanal](../screenshots/es/revisao-light-1366.png) |
| **Ficha** con checklist, notas en Markdown, avances e historial | **Revisión semanal** guiada en siete pasos |
| ![Captura en lenguaje natural](../screenshots/es/captura-light-1366.png) | <img src="../screenshots/es/hoje-dark-390.png" alt="Hoy en el móvil, tema oscuro" width="260"> |
| **Captura** en lenguaje natural, con chips descartables | **Móvil**, tema oscuro |

**Organización.** Los Spaces (áreas de la vida) contienen proyectos y subproyectos. Los proyectos contienen fichas y colecciones. Una colección tiene campos propios (texto, número, selección, fecha, URL, casilla) y vistas de tabla, tablero y calendario. Las fichas tienen estado, responsable, fecha límite, fecha de seguimiento, próxima acción, checklist, notas en Markdown y prioridad del día.

**Captura en lenguaje natural**, sin IA, en el navegador (tecla `C`) y en la CLI:

```
Revisar contrato mañana #Atlas @Bruno ! +pedir borrador
```

se convierte en la ficha "Revisar contrato", con plazo mañana, en el proyecto Atlas, responsable Bruno, prioridad de hoy y próxima acción "pedir borrador". En español el analizador entiende hoy, mañana, pasado mañana, días de la semana ("viernes", "el próximo viernes"), "el día 20", 20/12, fechas ISO, "en 3 días", "dentro de 2 semanas", "la próxima semana" y "fin de mes". Antes de guardar, cada parte reconocida aparece como un chip que puedes descartar.

**Idiomas.** La interfaz está en portugués, inglés, español, francés, italiano, latín, ruso y chino. El selector está al pie de la barra lateral y en la pantalla de acceso; la paleta (`⌘K`) también cambia el idioma, y la elección se guarda en el navegador. Fechas, plurales y días de la semana siguen el idioma, y la captura lee fechas en el idioma elegido:

| Idioma | Fechas que entiende la captura |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

Cambiar de idioma no toca la base de datos: estados, nombres de pantallas y de bloques se guardan en portugués y solo cambia cómo se muestran. La API, la CLI y la skill responden en portugués. En la CLI, `--lang es` (o `sapucahy config set lang es`) hace que la captura lea fechas en otro idioma.

**Revisión semanal.** Una pantalla por pasos: vaciar la Bandeja de entrada, proyectos sin próxima acción, fichas sin cambios desde hace N días, seguimientos vencidos, plazos vencidos, los próximos 7 días y bloqueos con todo lo que cada uno retiene en el grafo. Concluir la revisión queda en el historial.

**Avances.** Cada ficha y cada proyecto tienen una línea de tiempo de avances en Markdown. Un agente con el derecho `log` añade avances sin poder cambiar nada más y sin aprobación. Así un agente dice "hice esto, falta aquello" sin tocar la ficha.

**Dependencias.** Las fichas se relacionan con "depende de", "genera" y "reemplaza". Cada ficha muestra lo que espera y lo que libera, y para vincular otra basta con escribir su nombre. El grafo por capas (dagre) está en cada proyecto, en cada Space y en el Mapa de la barra lateral, que reúne todos los Spaces. Al hacer clic en una ficha se resalta toda su cadena y el resto se atenúa. Las fichas concluidas quedan ocultas hasta que las pidas, y en el móvil las capas bajan en lugar de ir hacia la derecha.

**Recurrencia.** Diaria, semanal, mensual o anual, con intervalo y fecha final. En el modo "al concluir", la siguiente ficha nace cuando terminas la actual. En el modo "calendario", las próximas fechas aparecen previstas aunque la anterior siga abierta.

**Calendario (.ics).** Feeds de solo lectura, revocables y limitados por Space, para Calendario de Apple, Google Calendar o Thunderbird. Los plazos son eventos de día completo, los bloques de trabajo conservan su hora y las recurrencias aparecen como "(prevista)".

**Importar CSV.** Un asistente lee exportaciones de Notion, Trello, Todoist o de una hoja de cálculo (coma, punto y coma o tabulador), sugiere el mapeo de columnas y estados, muestra una vista previa e importa todo en una transacción. Un botón deshace la importación completa y conserva las fichas que editaste después.

**Teclado.** `⌘K` abre la paleta (búsqueda y comandos), `C` captura, `?` muestra los atajos, `g h`/`g e`/`g r`/`g m` van a Hoy, Bandeja, Revisión y Mapa, `j`/`k` recorren filas, `x` concluye, `1` a `7` cambian el estado.

**Aspecto.** Temas claro y oscuro (automático o fijo), Piazzolla en los títulos, transiciones cortas que respetan `prefers-reduced-motion`, diseño probado a 1366 y 390 px de ancho. La prueba de extremo a extremo ejecuta axe en las pantallas principales en ambos temas.

## Arquitectura

```mermaid
flowchart LR
  subgraph Clientes
    B[Navegador<br/>React 19]
    C[CLI sapucahy<br/>+ Skill]
    H[Bot HTTP]
    K[App de calendario]
  end
  subgraph Servidor["Servidor (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migraciones)]
  end
  B -- cookie de sesión --> A
  C -- token Bearer --> A
  H -- token Bearer --> A
  K -- /cal/TOKEN.ics --> A
  A --> S
```

Todo es un registro (`records`: Space, proyecto, colección, ficha, bloque, enlace, vista, avance) guardado como JSON validado con zod. Cada cambio escribe un evento inmutable (triggers de SQLite impiden `UPDATE` y `DELETE` en `events`). Las escrituras usan `BEGIN IMMEDIATE`, comprueban la `version` del registro y aceptan `Idempotency-Key`, así que repetir una petición dudosa nunca duplica nada.

### El flujo de un agente

```mermaid
sequenceDiagram
  participant G as Agente (CLI + Skill)
  participant A as API
  participant D as Dueño (navegador)
  G->>A: GET /context/{proyecto}
  A-->>G: fichas abiertas, dependencias, avances
  G->>A: POST /propose (id, version, cambio) + Idempotency-Key
  A-->>G: propuesta pendiente
  D->>A: aprueba en la pantalla Sugerencias
  A-->>A: aplica y registra "Sugirió · Dueño aprobó"
  G->>A: POST /log "Hice X, falta Y"
  A-->>G: avance registrado (derecho log, sin aprobación)
  G->>A: GET /history?since=SEQ
```

## Inicio rápido (Docker)

Necesitas Docker con Compose y un proxy HTTPS delante (Caddy, Tailscale Serve, Cloudflare Tunnel u otro).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # define ORIGIN y OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Abre la dirección de `ORIGIN`, pega el código de activación (`cat ~/.config/sapucahy/setup`) y elige la contraseña. El código solo vale mientras no exista una cuenta.

Por defecto el puerto queda en `127.0.0.1:3110`. Con Caddy:

```
planner.ejemplo.com {
  reverse_proxy 127.0.0.1:3110
}
```

## Desarrollo local

Requiere Node 26 (el servidor usa `node:sqlite` y `crypto.argon2Sync`, que no existen en versiones anteriores).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # crea data-demo/ con datos ficticios e imprime la contraseña
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` ejecuta las pruebas unitarias y de integración (vitest). `npm run e2e` levanta un servidor temporal, carga los datos de demostración y recorre la interfaz en Chromium con Playwright, en tema claro y oscuro, a 1366 y 390 px, con axe. El e2e necesita la CLI empaquetada (`ops/package.sh`); define `CHROMIUM_PATH` para usar un Chromium del sistema.

`npm run seed:demo -- data-demo es` crea la demostración en otro idioma, y `npm run screenshots` vuelve a generar las capturas de este README en los ocho idiomas, en `docs/screenshots/<idioma>/`.

## Configuración

| Variable | Valor por defecto | Para qué |
|---|---|---|
| `ORIGIN` | (obligatoria en Compose) | Dirección pública exacta. Activa la cookie `__Host-` con HTTPS, la verificación de Origin y `servers` en OpenAPI |
| `OWNER_NAME` | `Proprietário` | Nombre que aparece en el historial ("Sugirió · Nombre aprobó") |
| `PRIVATE_AREAS` | `Saúde` | Títulos de Spaces/proyectos que nacen privados, separados por comas; se ignoran tildes y mayúsculas |
| `PLANNER_TZ` | `America/Sao_Paulo` | Zona horaria de las fechas civiles: hoy, plazos, recurrencias |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Dónde publica Compose el puerto |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | Archivo con el código de activación del primer acceso |
| `DATA` | `data` (`/data` en la imagen) | Carpeta de la base de datos, fuera de Docker |

## Agentes

1. En **Agentes**, crea un token, ponle nombre y elige los derechos por Space:

   | Derecho | Permite |
   |---|---|
   | `read` | consultar fichas, contexto, grafo, historial y revisión |
   | `suggest` | enviar propuestas, que esperan tu aprobación |
   | `log` | añadir avances; no cambia ningún otro campo |
   | `write` | aplicar cambios directamente (`--direct`) |

   El token aparece una sola vez. Guárdalo en un archivo con permisos 600.

2. Instala la CLI y la skill:

   ```sh
   ops/package.sh                          # genera sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.ejemplo.com
   sapucahy config set tokenFile ~/.config/sapucahy/mi-agente.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # o la carpeta de skills de tu agente
   sapucahy whoami
   ```

3. Pide al agente algo como "retoma el proyecto Orion y dime la próxima acción". La skill se encarga del resto.

¿Sin shell? Usa la API directamente:

```sh
curl -s https://planner.ejemplo.com/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: Mi bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"ID-DE-LA-FICHA","text":"Ejecuté la recolección; fallaron 3 fuentes."}'
```

Los errores llegan como `{"error": "mensaje"}`. 401: token inválido. 403/404: fuera de alcance. 409: la versión cambió, vuelve a leer antes de reintentar. 422: cuerpo inválido.

## CLI

```
sapucahy today                     el día: prioridades, atrasos, seguimientos, agenda
sapucahy next --project ID         próximas acciones por fecha
sapucahy review                    revisión semanal
sapucahy context --project ID      retomar un proyecto
sapucahy capture "TEXTO"           captura en lenguaje natural (--raw la desactiva)
sapucahy capture "TEXTO" --lang es  fechas en otro idioma (o config set lang)
sapucahy log ID "TEXTO"            registrar un avance
sapucahy done ID                   proponer la conclusión (--direct la aplica)
sapucahy archive ID                proponer el archivado (sale de las listas; se deshace en el historial)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     siempre una sugerencia
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help COMANDO
```

Sin opciones, la salida es una tabla legible. `--json` devuelve JSON compacto y `--pretty`, JSON con sangría.

## API y calendario

- `GET /api/v1/openapi.json`: el contrato completo, con esquemas de respuesta.
- `GET /api/v1/history?since=SEQ&limit=N`: lectura incremental.
- `GET /api/v1/review?stale=14`: datos de la revisión.
- `POST /api/v1/import` y `POST /api/v1/import/{lote}/undo`: importación (solo la persona dueña).
- `GET /cal/{token}.ics`: feed de calendario. La dirección aparece una vez al crear el feed en **Agentes** y se puede revocar.

## Copias de seguridad y restauración

`ops/deploy.sh` hace una copia antes de cada actualización, marca la imagen anterior como `sapucahy:previous` e instala un temporizador de systemd que ejecuta `ops/backup.sh` cada día.

- `ops/backup.sh`: copia consistente de SQLite (con `backup.mjs`, sin red), con manifiesto y retención de 7 diarias, 4 semanales y 3 mensuales.
- `ops/restore-test.sh`: restaura la última copia en una carpeta temporal y verifica integridad y conteos.
- `ops/offsite.sh --destino-aprovado`: envía la carpeta de copias con `restic` (define `RESTIC_REPOSITORY` y `RESTIC_PASSWORD_FILE`).
- `ops/smoke.sh`: recrea el contenedor y comprueba que los datos persisten.

Para volver a la versión anterior: `RELEASE=previous docker compose up -d`.

## Seguridad

- Contraseña con argon2id; cookie de sesión `HttpOnly`, `SameSite=Strict` y `__Host-` con HTTPS; 10 intentos de inicio de sesión por minuto.
- Las escrituras desde el navegador exigen `Origin` igual a `ORIGIN`; las de agentes exigen token Bearer (guardado como hash).
- CSP `default-src 'self'`, sin scripts externos; el Markdown pasa por DOMPurify.
- Contenedor de solo lectura, sin capabilities, `no-new-privileges`, puerto ligado a `127.0.0.1`.
- Las áreas privadas y todo lo que contienen desaparecen para agentes y feeds de calendario.
- El planificador trata el texto de los agentes como datos. La skill indica al agente que haga lo mismo con el texto del planificador, contra la inyección de instrucciones.

¿Encontraste una vulnerabilidad? Abre un issue sin detalles y pide un canal privado.

## Límites y próximos pasos

- Una persona por instancia. Los agentes pueden ser muchos; la persona dueña, una.
- La interfaz se actualiza al enfocar la ventana y tras cada acción; todavía no hay actualización en tiempo real (SSE).
- Aún no es una PWA instalable con uso sin conexión.
- Pensado para uso personal. En cada consulta el servidor lee todos los registros de SQLite y los filtra por permisos en memoria, algo simple y rápido a escala personal, pero no medido con grandes volúmenes.

## Licencia

[AGPL-3.0](../../LICENSE). Si ofreces una versión modificada como servicio en red, debes poner su código fuente a disposición de sus usuarios.

Hecho por Matheus C. Pestana.
