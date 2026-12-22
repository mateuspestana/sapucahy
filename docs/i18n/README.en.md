<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  A self-hosted personal planner where AI agents work with you through <b>Skill + CLI + API</b>, without MCP.<br>
  They read what you allow, suggest changes you approve and log what they did. Everything lives in one SQLite file on your server.
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <b>English</b> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.la.md">Latine</a>
</p>


![Today, light theme](../screenshots/en/hoje-light-1366.png)

## What it is

Sapucahy organizes projects, cards (tasks), collections with their own fields, dependencies between cards and time blocks on your agenda. It runs on your server and has a single owner. It works fully without AI. When you want help from an agent (Claude Code, Codex, a Telegram bot, a cron script), create a token for it on the **Agentes** screen and choose, Space by Space, what that token may do.

The name comes from the sapucaia, a tree of Brazil's Atlantic Forest. The star in the logo is a carambola (star fruit).

## Why no MCP

The Model Context Protocol is today's most common way to connect an app to an agent. Notion, Todoist, Asana and Trello run official hosted MCP servers. Sapucahy takes another route built on three plain pieces:

1. **REST API** with OpenAPI 3.1 (`/api/v1/openapi.json`), request and response schemas, `Idempotency-Key` and per-record version control.
2. **CLI** `sapucahy`, two Node files with no npm dependencies, printing tables for people and `--json` for agents.
3. **Skill** (`skills/sapucahy`), a short `SKILL.md` with references the agent opens only when needed. It teaches when to use each command, how to handle a 409 and why to suggest before writing.

In practice:

- The client runs no extra process. Any agent with a shell uses the CLI; any bot with HTTP uses the API.
- The skill uses context only when the topic comes up. An MCP server usually loads its tool definitions at the start of the session.
- The rules live on the server: permissions per Space and per operation, proposals with approval, an immutable history, declared provenance (client, model and version). A misconfigured agent cannot bypass them, because the CLI is only a client.
- You can audit and debug everything with `curl`.

Obsidian also offers an official CLI (from the 1.12 installer on) for scripting, automation and integration with external tools.

## How it compares

Checked against each product's public documentation in December 2026. These products change quickly; open an issue if something is out of date.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Where data lives | One SQLite file on your server | Notion's cloud | Doist's cloud | Atlassian's / Asana's cloud | Markdown files on your disk |
| Self-hosting | Yes (Docker Compose) | No | No | No | Local app; optional sync |
| How agents connect | Skill + CLI + REST, one token per agent | Hosted MCP server (OAuth) and API | Hosted MCP server (OAuth) and API | Hosted MCP servers and API | Official CLI; MCP via community plugins |
| What an agent may do | Set per Space: `read`, `suggest`, `log` or `write`. Without `write`, every change is a proposal you approve | Whatever the connected account can | Whatever the connected account can | Whatever the connected account can | Whatever the plugin or CLI allows |
| Teams and collaboration | No: one owner per instance | Yes | Yes | Yes | Limited |
| Native apps and offline use | No: responsive web, needs the server | Yes (offline per device since 2025) | Yes | Yes | Yes |

Where Sapucahy wins: you decide where the data lives and what each agent can see and do. Private areas (such as Health) are invisible to every token, and the immutable history stores, for each change, the agent, the client and the model it declared. Where it does not compete: team work, free-form page editing, native apps and offline use. If you need those, one of the others will serve you better.

## Features

| | |
|---|---|
| ![Board, dark theme](../screenshots/en/quadro-dark-1366.png) | ![Dependency graph](../screenshots/en/grafo-dark-1366.png) |
| **Board** with mouse and touch dragging; from the keyboard, the status chip moves the card | **Map** of dependencies; clicking a card lights up what comes before and after it |
| ![Open card](../screenshots/en/ficha-light-1366.png) | ![Weekly review](../screenshots/en/revisao-light-1366.png) |
| **Card** with checklist, Markdown notes, progress log and history | **Weekly review** guided in seven steps |
| ![Natural-language capture](../screenshots/en/captura-light-1366.png) | <img src="../screenshots/en/hoje-dark-390.png" alt="Today on a phone, dark theme" width="260"> |
| **Capture** in natural language, with removable chips | **Phone**, dark theme |

**Structure.** Spaces (areas of life) hold projects and subprojects. Projects hold cards and collections. A collection has its own fields (text, number, select, date, URL, checkbox) and table, board and calendar views. Cards have status, owner, due date, follow-up date, next action, checklist, Markdown notes and a "priority for today" flag.

**Natural-language capture**, no AI involved, in the browser (key `C`) and in the CLI:

```
Review contract tomorrow #Atlas @Bruno ! +ask for a draft
```

becomes the card "Review contract", due tomorrow, in project Atlas, owned by Bruno, a priority for today, with next action "ask for a draft". In English the parser understands today, tomorrow, the day after tomorrow, weekdays ("friday", "next friday"), "the 20th", 12/20 (month first), ISO dates, "in 3 days", "in 2 weeks", "next week" and "end of month". Before saving, each recognized piece shows up as a chip you can discard.

**Languages.** The interface is available in Portuguese, English, Spanish, French, Italian, Latin, Russian and Chinese. The picker sits at the bottom of the sidebar and on the sign-in screen; the palette (`⌘K`) can switch the language too, and the choice is saved in the browser. Dates, plurals and weekday names follow the language, and the capture reads dates in the chosen language:

| Language | Dates the capture understands |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

Switching languages leaves the database alone: statuses, screen names and block names are stored in Portuguese and only their display changes. The API, the CLI and the skill answer in Portuguese. In the CLI, `--lang en` (or `sapucahy config set lang en`) makes the capture read dates in another language.

**Weekly review.** A step-by-step screen: empty the Inbox, projects without a next action, cards untouched for N days, overdue follow-ups, overdue deadlines, the next 7 days and blockers with everything each one holds up in the graph. Finishing the review is recorded in the history.

**Progress log.** Every card and project has a timeline of Markdown updates. An agent with the `log` right can append updates without being able to change anything else and without approval. That is how an agent says "I did this, that is still missing" without touching the card.

**Dependencies.** Cards link through "depends on", "produces" and "replaces". Each card shows what it waits for and what it unblocks, and you link another card by typing its name. The layered graph (dagre) is in every project, every Space and the Map in the sidebar, which brings all Spaces together. Clicking a card highlights its whole chain and fades the rest. Completed cards stay hidden until you ask for them, and on a phone the layers run downward instead of to the right.

**Recurrence.** Daily, weekly, monthly or yearly, with interval and end date. In "on completion" mode the next card is created when you finish the current one. In "calendar" mode the next dates appear as forecasts even while the previous card is open.

**Calendar (.ics).** Read-only, revocable feeds scoped per Space, for Apple Calendar, Google Calendar or Thunderbird. Deadlines become all-day events, work blocks keep their time, and recurrences show up as "(prevista)" (forecast).

**CSV import.** A wizard reads exports from Notion, Trello, Todoist or a spreadsheet (comma, semicolon or tab), suggests column and status mapping, shows a preview and imports in one transaction. One button undoes the whole import, keeping the cards you edited afterwards.

**Keyboard.** `⌘K` opens the palette (search and commands), `C` captures, `?` lists shortcuts, `g h`/`g e`/`g r`/`g m` go to Today, Inbox, Review and Map, `j`/`k` move between rows, `x` completes, `1` to `7` change the status.

**Look and feel.** Light and dark themes (automatic or fixed), Piazzolla for titles, short transitions that respect `prefers-reduced-motion`, a layout tested at 1366 and 390 px wide. The end-to-end test runs axe on the main screens in both themes.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    B[Browser<br/>React 19]
    C[sapucahy CLI<br/>+ Skill]
    H[HTTP bot]
    K[Calendar app]
  end
  subgraph Server["Server (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migrations)]
  end
  B -- session cookie --> A
  C -- Bearer token --> A
  H -- Bearer token --> A
  K -- /cal/TOKEN.ics --> A
  A --> S
```

Everything is a record (`records`: Space, project, collection, card, block, link, view, update) stored as JSON validated by zod. Every change writes an immutable event (SQLite triggers forbid `UPDATE` and `DELETE` on `events`). Writes use `BEGIN IMMEDIATE`, check the record `version` and accept an `Idempotency-Key`, so retrying an uncertain request never duplicates anything.

### An agent's flow

```mermaid
sequenceDiagram
  participant G as Agent (CLI + Skill)
  participant A as API
  participant D as Owner (browser)
  G->>A: GET /context/{project}
  A-->>G: open cards, dependencies, updates
  G->>A: POST /propose (id, version, change) + Idempotency-Key
  A-->>G: pending proposal
  D->>A: approves on the Suggestions screen
  A-->>A: applies and records "Suggested · Owner approved"
  G->>A: POST /log "Did X, Y is missing"
  A-->>G: update recorded (log right, no approval)
  G->>A: GET /history?since=SEQ
```

## Quick start (Docker)

You need Docker with Compose and an HTTPS proxy in front (Caddy, Tailscale Serve, Cloudflare Tunnel or similar).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # set ORIGIN and OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Open the `ORIGIN` address, paste the activation code (`cat ~/.config/sapucahy/setup`) and choose a password. The code only works while no account exists.

By default the port is bound to `127.0.0.1:3110`. With Caddy:

```
planner.example.com {
  reverse_proxy 127.0.0.1:3110
}
```

## Local development

Requires Node 26 (the server uses `node:sqlite` and `crypto.argon2Sync`, which older versions lack).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # creates data-demo/ with fictitious data and prints the password
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` runs unit and integration tests (vitest). `npm run e2e` starts a temporary server, loads the demo data and walks through the interface in Chromium with Playwright, in light and dark themes, at 1366 and 390 px, checking with axe. The e2e needs the packaged CLI (`ops/package.sh`); set `CHROMIUM_PATH` to use a system Chromium.

`npm run seed:demo -- data-demo en` builds the demo in another language, and `npm run screenshots` regenerates this README's screenshots in all eight languages under `docs/screenshots/<language>/`.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `ORIGIN` | (required by Compose) | Exact public address. Enables the `__Host-` cookie over HTTPS, the Origin check and OpenAPI `servers` |
| `OWNER_NAME` | `Proprietário` | Name shown in the history ("Suggested · Name approved") |
| `PRIVATE_AREAS` | `Saúde` | Titles of Spaces/projects created as private, comma separated; accents and case are ignored |
| `PLANNER_TZ` | `America/Sao_Paulo` | Time zone for civil dates: today, deadlines, recurrences |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Where Compose publishes the port |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | File holding the first-access activation code |
| `DATA` | `data` (`/data` in the image) | Database folder, outside Docker |

## Agents

1. On **Agentes**, create a token, name it and choose rights per Space:

   | Right | Allows |
   |---|---|
   | `read` | reading cards, context, graph, history and review |
   | `suggest` | sending proposals, which wait for your approval |
   | `log` | appending progress updates; changes no other field |
   | `write` | applying changes directly (`--direct`) |

   The token is shown once. Keep it in a file with mode 600.

2. Install the CLI and the skill:

   ```sh
   ops/package.sh                          # builds sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.example.com
   sapucahy config set tokenFile ~/.config/sapucahy/my-agent.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # or your agent's skills folder
   sapucahy whoami
   ```

3. Ask the agent something like "resume project Orion and tell me the next action". The skill guides the rest.

No shell? Call the API directly:

```sh
curl -s https://planner.example.com/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: My bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"CARD-ID","text":"Ran the collection; 3 sources failed."}'
```

Errors come as `{"error": "message"}`. 401: invalid token. 403/404: out of scope. 409: the version changed, read again before retrying. 422: invalid body.

## CLI

```
sapucahy today                     the day: priorities, overdue, follow-ups, agenda
sapucahy next --project ID         next actions by due date
sapucahy review                    weekly review
sapucahy context --project ID      resume a project
sapucahy capture "TEXT"            natural-language capture (--raw disables parsing)
sapucahy capture "TEXT" --lang en   dates in another language (or config set lang)
sapucahy log ID "TEXT"             record a progress update
sapucahy done ID                   propose completion (--direct applies)
sapucahy archive ID                propose archiving (hidden from lists; undo in history)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     always a suggestion
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help COMMAND
```

Without options the output is a readable table. `--json` returns compact JSON and `--pretty` indented JSON.

## API and calendar

- `GET /api/v1/openapi.json`: the full contract, with response schemas.
- `GET /api/v1/history?since=SEQ&limit=N`: incremental reading.
- `GET /api/v1/review?stale=14`: weekly review data.
- `POST /api/v1/import` and `POST /api/v1/import/{batch}/undo`: import (owner only).
- `GET /cal/{token}.ics`: calendar feed. The address is shown once when you create the feed on **Agentes** and can be revoked.

## Backup and restore

`ops/deploy.sh` backs up before each update, tags the previous image as `sapucahy:previous` and installs a systemd timer that runs `ops/backup.sh` daily.

- `ops/backup.sh`: a consistent SQLite copy (via `backup.mjs`, no network) with a manifest and retention of 7 daily, 4 weekly and 3 monthly copies.
- `ops/restore-test.sh`: restores the latest backup into a temporary folder and checks integrity and record counts.
- `ops/offsite.sh --destino-aprovado`: sends the backup folder with `restic` (set `RESTIC_REPOSITORY` and `RESTIC_PASSWORD_FILE`).
- `ops/smoke.sh`: recreates the container and checks that the data persists.

To roll back: `RELEASE=previous docker compose up -d`.

## Security

- argon2id password; session cookie `HttpOnly`, `SameSite=Strict` and `__Host-` over HTTPS; 10 login attempts per minute.
- Browser writes require `Origin` equal to `ORIGIN`; agent writes require a Bearer token (stored as a hash).
- CSP `default-src 'self'`, no external scripts; Markdown goes through DOMPurify.
- Read-only container, no capabilities, `no-new-privileges`, port bound to `127.0.0.1`.
- Private areas and everything under them disappear for agents and calendar feeds.
- The planner treats text from agents as data. The skill tells the agent to do the same with text from the planner, against prompt injection.

Found a vulnerability? Open an issue without details and ask for a private channel.

## Limits and roadmap

- One person per instance. Agents can be many; the owner is one.
- The interface refreshes on window focus and after each action; there are no real-time updates (SSE) yet.
- Not yet an installable PWA with offline use.
- Built for personal use. On every query the server reads all records from SQLite and filters them by permission in memory, which is simple and fast at personal scale but has not been measured with large volumes.

## License

[AGPL-3.0](../../LICENSE). If you offer a modified version as a network service, you must make its source code available to its users.

Made by Matheus C. Pestana.
