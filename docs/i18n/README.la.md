<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  Ordinator rerum privatus, in tuo servitore positus, quo agentes intellegentiae artificialis tecum per <b>Skill + CLI + API</b> laborant, sine MCP.<br>
  Legunt quae permittis, mutationes proponunt quas tu probas, et quae fecerunt in commentarios referunt. Omnia in uno plico SQLite in tuo servitore servantur.
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <b>Latine</b>
</p>

> Facies, nuntii CLI et captura sermone naturali lingua Lusitana Brasiliensi scripta sunt. API, schema OpenAPI et nomina in codice a lingua non pendent.

![Hodie, specie clara](../screenshots/hoje-light-1366.png)

## Quid sit

Sapucahy incepta (projetos), schedas (opera), collectiones cum campis propriis, nexus inter schedas et spatia temporis in kalendario ordinat. In tuo servitore currit et unum dominum habet. Sine intellegentia artificiali omnino operatur. Cum auxilium agentis cupis (Claude Code, Codex, automaton in Telegram, scriptum in cron), in pagina **Agentes** tesseram ei crea et, per singula Spatia (Spaces), quid ea tessera facere possit elige.

Nomen ab arbore sapucaia, Silvae Atlanticae Brasiliensis, ducitur. Stella in insigni est fructus carambolae.

## Cur sine MCP

Model Context Protocol hodie via usitatissima est qua applicatio cum agente coniungitur. Notion, Todoist, Asana et Trello servitores MCP officiales in nube praebent. Sapucahy aliam viam sequitur, tribus partibus simplicibus innixam:

1. **API REST** cum OpenAPI 3.1 (`/api/v1/openapi.json`), schematibus petitionum et responsorum, `Idempotency-Key` et versionum custodia in singulis rebus.
2. **CLI** `sapucahy`, duo plicae Node sine dependentiis npm, tabulas hominibus et `--json` agentibus reddens.
3. **Skill** (`skills/sapucahy`), brevis `SKILL.md` cum notis quas agens tantum cum opus est aperit. Docet quando quisque iussus adhibendus sit, quomodo error 409 tractandus, et cur prius proponendum quam scribendum.

Re vera:

- Cliens nullum processum additum currit. Quivis agens cum shell CLI utitur; quodvis automaton cum HTTP API utitur.
- Skill contextum tantum occupat cum res agitur. Servitor MCP plerumque definitiones instrumentorum suorum initio sessionis onerat.
- Regulae in servitore manent: iura per Spatium et per operationem, propositiones probandae, historia immutabilis, origo declarata (cliens, exemplar, versio). Agens male institutus eas effugere non potest, quia CLI nihil nisi cliens est.
- Omnia per `curl` inspici et emendari possunt.

Obsidian ad similem sententiam pervenit: inde a versione 1.12 CLI officialem et connexus per skills praebet, sine servitore MCP proprio.

## Comparatio

Ex documentis publicis cuiusque producti mense Decembri MMXXVI comprobata. Haec producta celeriter mutantur; si quid obsoletum est, quaestionem (issue) aperi.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Ubi data sint | Unus plicus SQLite in tuo servitore | Nubes Notion | Nubes Doist | Nubes Atlassian / Asana | Plicae Markdown in tuo disco |
| Hospitium proprium | Ita (Docker Compose) | Non | Non | Non | Applicatio localis; synchronizatio ad libitum |
| Quomodo agentes se coniungant | Skill + CLI + REST, una tessera cuique agenti | Servitor MCP in nube (OAuth) et API | Servitor MCP in nube (OAuth) et API | Servitores MCP in nube et API | CLI officialis et skills; MCP per additamenta communitatis |
| Quid agens facere possit | Per Spatium statuitur: `read`, `suggest`, `log` vel `write`. Sine `write`, omnis mutatio fit propositio a te probanda | Quod ratio coniuncta potest | Quod ratio coniuncta potest | Quod ratio coniuncta potest | Quod additamentum vel CLI sinit |
| Turmae et collaboratio | Non: unus dominus in quaque instantia | Ita | Ita | Ita | Limitata |
| Applicationes nativae et usus sine rete | Non: tela accommodata, servitore eget | Ita (sine rete per singula instrumenta inde ab MMXXV) | Ita | Ita | Ita |

Ubi Sapucahy praestat: tu decernis ubi data habitent et quid quisque agens videre et facere possit. Areae privatae (velut Salus) nulli tesserae apparent, et historia immutabilis in quaque mutatione agentem, clientem et exemplar declaratum servat. Ubi non contendit: opus turmarum, libera paginarum compositio, applicationes nativae, usus sine rete. Si haec tibi opus sunt, aliud instrumentum melius serviet.

## Facultates

| | |
|---|---|
| ![Tabula, specie obscura](../screenshots/quadro-dark-1366.png) | ![Graphum nexuum](../screenshots/grafo-dark-1366.png) |
| **Tabula** cum tractu per murem vel tactum; per claviaturam, nota status schedam movet | **Graphum** per gradus (ab eo quod prius est ad id quod sequitur), cum modo effectus |
| ![Scheda aperta](../screenshots/ficha-light-1366.png) | ![Recognitio hebdomadalis](../screenshots/revisao-light-1366.png) |
| **Scheda** cum indice rerum, notis Markdown, progressibus et historia | **Recognitio hebdomadalis** septem gradibus ducta |
| ![Captura sermone naturali](../screenshots/captura-light-1366.png) | <img src="../screenshots/hoje-dark-390.png" alt="Hodie in telephono, specie obscura" width="260"> |
| **Captura** sermone naturali, cum notis delebilibus | **Telephonum**, species obscura |

**Ordo.** Spatia (regiones vitae) incepta et sub-incepta continent. Incepta schedas et collectiones continent. Collectio campos proprios habet (textus, numerus, delectus, dies, URL, capsula) et aspectus tabulae, tabulae laboris et kalendarii. Schedae statum, curatorem, diem praestitutum, diem admonendi, actionem proximam, indicem rerum, notas Markdown et signum "hodie praecipuum" habent.

**Captura sermone naturali**, sine intellegentia artificiali, in navigatro (clavis `C`) et in CLI:

```
Revisar contrato sexta #Atlas @Bruno ! +pedir minuta
```

fit scheda "Revisar contrato" (pactum recognoscere), proxima feria sexta debita, in incepto Atlas, curatore Bruno, hodie praecipua, actione proxima "pedir minuta" (exemplar poscere). Interpres dies Lusitane scriptos intellegit: hoje, amanhã, depois de amanhã, dies hebdomadis, "dia 20", 20/12, dies ISO, "em 3 dias", "daqui a 2 semanas", "próxima semana" et "fim do mês". Antequam servatur, quaeque pars agnita ut nota apparet quam reicere potes.

**Recognitio hebdomadalis.** Pagina per gradus: Receptaculum vacuare, incepta sine actione proxima, schedae per N dies immotae, admonitiones praeteritae, dies praestituti praeteriti, septem dies proximi, et impedimenta cum omnibus quae quodque in grapho retinet. Recognitio perfecta in historia notatur.

**Progressus.** Quaeque scheda et quodque inceptum lineam temporis progressuum Markdown habet. Agens iure `log` praeditus progressus addit, nihil aliud mutare potens, nec probatione eget. Sic agens dicit "hoc feci, illud restat" schedam non tangens.

**Nexus.** Schedae nexibus "pendet ex", "gignit" et "substituit" iunguntur. Graphum dispositione hierarchica (dagre) utitur, et modus effectus omnia quae scheda impedita retinet illuminat.

**Iteratio.** Cotidiana, hebdomadalis, menstrua vel annua, cum intervallo et die finali. In modo "post perfectionem" scheda sequens nascitur cum praesentem perficis. In modo "kalendarii" dies sequentes ut praevisi apparent, etiam priore adhuc aperta.

**Kalendarium (.ics).** Fluxus tantum legendi, revocabiles, per Spatium circumscripti, ad Kalendarium Apple, Google Kalendarium vel Thunderbird. Dies praestituti fiunt eventus totius diei, spatia laboris horam servant, iterationes ut "(prevista)" (praevisa) apparent.

**Importatio CSV.** Dux exportationes ex Notion, Trello, Todoist vel tabula calculatoria legit (virgula, punctum cum virgula vel tabulatio), congruentiam columnarum et statuum proponit, praespectum ostendit et omnia una transactione importat. Unum pulsabulum totam importationem rescindit, schedas postea a te mutatas servans.

**Claviatura.** `⌘K` palettam aperit (quaestio et iussa), `C` capit, `?` compendia ostendit, `g h`/`g e`/`g r` ad Hodie, Receptaculum et Recognitionem ducunt, `j`/`k` per lineas movent, `x` perficit, `1` ad `7` statum mutant.

**Species.** Species clara et obscura (sua sponte vel fixa), litterae Fraunces in titulis, transitus breves qui `prefers-reduced-motion` observant, dispositio in latitudine 1366 et 390 punctorum probata. Probatio ab initio ad finem axe in paginis praecipuis utraque specie exercet.

## Architectura

```mermaid
flowchart LR
  subgraph Clientes
    B[Navigatrum<br/>React 19]
    C[CLI sapucahy<br/>+ Skill]
    H[Automaton HTTP]
    K[Kalendarium]
  end
  subgraph Servitor["Servitor (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migrationes)]
  end
  B -- crustulum sessionis --> A
  C -- tessera Bearer --> A
  H -- tessera Bearer --> A
  K -- /cal/TESSERA.ics --> A
  A --> S
```

Omnia sunt res (`records`: Spatium, inceptum, collectio, scheda, spatium temporis, nexus, aspectus, progressus) ut JSON a zod probatum servatae. Quaeque mutatio eventum immutabilem scribit (triggers SQLite `UPDATE` et `DELETE` in `events` vetant). Scriptiones `BEGIN IMMEDIATE` adhibent, `version` rei inspiciunt et `Idempotency-Key` accipiunt, ita ut petitio dubia iterata nihil duplicet.

### Iter agentis

```mermaid
sequenceDiagram
  participant G as Agens (CLI + Skill)
  participant A as API
  participant D as Dominus (navigatrum)
  G->>A: GET /context/{inceptum}
  A-->>G: schedae apertae, nexus, progressus
  G->>A: POST /propose (id, version, mutatio) + Idempotency-Key
  A-->>G: propositio exspectans
  D->>A: probat in pagina Suggestionum
  A-->>A: adhibet et notat "Proposuit · Dominus probavit"
  G->>A: POST /log "Feci X; restat Y"
  A-->>G: progressus notatus (ius log, sine probatione)
  G->>A: GET /history?since=SEQ
```

## Initium celere (Docker)

Opus est Docker cum Compose et procuratore HTTPS praeposito (Caddy, Tailscale Serve, Cloudflare Tunnel vel simili).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # ORIGIN et OWNER_NAME statue
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Inscriptionem `ORIGIN` aperi, codicem activationis insere (`cat ~/.config/sapucahy/setup`) et tesseram secretam elige. Codex valet tantum dum nulla ratio exstat.

Ex more porta ad `127.0.0.1:3110` alligatur. Cum Caddy:

```
planner.example.com {
  reverse_proxy 127.0.0.1:3110
}
```

## Evolutio localis

Node 26 requiritur (servitor `node:sqlite` et `crypto.argon2Sync` adhibet, quae in versionibus prioribus desunt).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # data-demo/ cum datis fictis creat et tesseram secretam scribit
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` probationes singulares et integrationis (vitest) currit. `npm run e2e` servitorem temporarium excitat, data demonstrationis onerat et faciem in Chromium per Playwright percurrit, specie clara et obscura, in 1366 et 390 punctis, cum axe. Probatio e2e CLI involutam requirit (`ops/package.sh`); `CHROMIUM_PATH` statue ut Chromium systematis adhibeas.

## Configuratio

| Variabilis | Ex more | Ad quid |
|---|---|---|
| `ORIGIN` | (in Compose necessaria) | Inscriptio publica accurata. Crustulum `__Host-` sub HTTPS, examen Originis et `servers` in OpenAPI efficit |
| `OWNER_NAME` | `Proprietário` | Nomen in historia ("Proposuit · Nomen probavit") |
| `PRIVATE_AREAS` | `Saúde` | Tituli Spatiorum/inceptorum qui privati nascuntur, virgulis separati; accentus et litterae maiusculae non refert |
| `PLANNER_TZ` | `America/Sao_Paulo` | Zona horaria dierum: hodie, dies praestituti, iterationes |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Ubi Compose portam publicat |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | Plicus codicis activationis primi accessus |
| `DATA` | `data` (`/data` in imagine) | Directorium basis datorum extra Docker |

## Agentes

1. In **Agentes** tesseram crea, nomina et iura per Spatium elige:

   | Ius | Sinit |
   |---|---|
   | `read` | schedas, contextum, graphum, historiam et recognitionem legere |
   | `suggest` | propositiones mittere, quae probationem tuam exspectant |
   | `log` | progressus addere; nullum alium campum mutat |
   | `write` | mutationes statim adhibere (`--direct`) |

   Tessera semel tantum ostenditur. In plico cum iure 600 serva.

2. CLI et skill institue:

   ```sh
   ops/package.sh                          # sapucahy-2.0.0.tgz gignit
   npm install -g ./sapucahy-2.0.0.tgz
   sapucahy config set url https://planner.example.com
   sapucahy config set tokenFile ~/.config/sapucahy/agens-meus.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # vel directorium skills agentis tui
   sapucahy whoami
   ```

3. Roga agentem aliquid tale: "inceptum Orion resume et proximam actionem mihi dic". Skill cetera ducit.

Sine shell? API directe adhibe:

```sh
curl -s https://planner.example.com/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: Automaton meum" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"ID-SCHEDAE","text":"Collectionem egi; tres fontes defecerunt."}'
```

Errores ut `{"error": "nuntius"}` adveniunt. 401: tessera invalida. 403/404: extra fines. 409: versio mutata est, relege priusquam iteres. 422: corpus invalidum.

## CLI

```
sapucahy today                     dies: praecipua, morae, admonitiones, kalendarium
sapucahy next --project ID         actiones proximae secundum diem
sapucahy review                    recognitio hebdomadalis
sapucahy context --project ID      inceptum resumere
sapucahy capture "TEXTUS"          captura sermone naturali (--raw interpretationem tollit)
sapucahy log ID "TEXTUS"           progressum notare
sapucahy done ID                   perfectionem proponere (--direct adhibet)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     semper propositio
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help IUSSUM
```

Sine optionibus exitus est tabula legibilis. `--json` JSON compressum reddit, `--pretty` JSON digestum.

## API et kalendarium

- `GET /api/v1/openapi.json`: pactum integrum, cum schematibus responsorum.
- `GET /api/v1/history?since=SEQ&limit=N`: lectio gradatim.
- `GET /api/v1/review?stale=14`: data recognitionis.
- `POST /api/v1/import` et `POST /api/v1/import/{fascis}/undo`: importatio (tantum dominus).
- `GET /cal/{tessera}.ics`: fluxus kalendarii. Inscriptio semel ostenditur cum fluxum in **Agentes** creas, et revocari potest.

## Exemplaria tuta et restitutio

`ops/deploy.sh` ante quamque renovationem exemplar tutum facit, imaginem priorem ut `sapucahy:previous` signat et horologium systemd instituit quod `ops/backup.sh` cotidie currit.

- `ops/backup.sh`: exemplar SQLite congruens (per `backup.mjs`, sine rete) cum indice et retentione 7 cotidianorum, 4 hebdomadalium et 3 menstruorum.
- `ops/restore-test.sh`: novissimum exemplar in directorium temporarium restituit et integritatem numerosque rerum probat.
- `ops/offsite.sh --destino-aprovado`: directorium exemplarium per `restic` mittit (`RESTIC_REPOSITORY` et `RESTIC_PASSWORD_FILE` statue).
- `ops/smoke.sh`: continens denuo creat et data manere probat.

Ad versionem priorem redire: `RELEASE=previous docker compose up -d`.

## Securitas

- Tessera secreta per argon2id; crustulum sessionis `HttpOnly`, `SameSite=Strict` et `__Host-` sub HTTPS; decem conatus ingrediendi in minuto.
- Scriptiones ex navigatro `Origin` aequalem `ORIGIN` postulant; scriptiones agentium tesseram Bearer postulant (ut hash servatam).
- CSP `default-src 'self'`, nulla scripta externa; Markdown per DOMPurify transit.
- Continens tantum legendi, sine capabilities, `no-new-privileges`, porta ad `127.0.0.1` alligata.
- Areae privatae et omnia sub eis agentibus et fluxibus kalendarii evanescunt.
- Ordinator textum ab agentibus ut data tractat. Skill agentem iubet idem facere cum textu ab ordinatore, contra iniectionem mandatorum.

Vitium invenisti? Quaestionem sine singulis aperi et viam privatam pete.

## Fines et consilia futura

- Una persona in quaque instantia. Agentes multi esse possunt; dominus unus.
- Facies renovatur cum fenestra iterum eligitur et post quamque actionem; renovatio in tempore reali (SSE) nondum adest.
- Nondum PWA instituibilis cum usu sine rete.
- Ad usum privatum factum. In quaque petitione servitor omnes res ex SQLite legit et per iura in memoria cribrat; in mensura privata simplex et celere est, sed in magnis copiis non mensum.

## Licentia

[AGPL-3.0](../../LICENSE). Si versionem mutatam ut ministerium per rete praebes, codicem fontem eius usoribus praebere debes.

Fecit Matheus C. Pestana.
