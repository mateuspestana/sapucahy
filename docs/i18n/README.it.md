<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  Planner personale self-hosted in cui agenti di IA lavorano con te tramite <b>Skill + CLI + API</b>, senza MCP.<br>
  Leggono ciò che autorizzi, propongono modifiche che approvi e registrano ciò che hanno fatto. Tutto sta in un file SQLite sul tuo server.
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <b>Italiano</b> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.la.md">Latine</a>
</p>


![Oggi, tema chiaro](../screenshots/it/hoje-light-1366.png)

## Che cos'è

Sapucahy organizza progetti, schede (attività), raccolte con campi propri, dipendenze tra schede e blocchi di tempo in agenda. Gira sul tuo server e ha un'unica persona proprietaria. Funziona interamente senza IA. Quando vuoi l'aiuto di un agente (Claude Code, Codex, un bot Telegram, uno script cron), crea un token nella schermata **Agentes** e scegli, Space per Space, che cosa può fare.

Il nome viene dalla sapucaia, un albero della Mata Atlântica brasiliana. La stella del logo è una carambola.

## Perché senza MCP

Il Model Context Protocol è oggi il modo più diffuso per collegare un'app a un agente. Notion, Todoist, Asana e Trello gestiscono server MCP ufficiali in hosting. Sapucahy segue un'altra strada, con tre elementi semplici:

1. **API REST** con OpenAPI 3.1 (`/api/v1/openapi.json`), schemi di richiesta e di risposta, `Idempotency-Key` e controllo di versione per record.
2. **CLI** `sapucahy`, due file Node senza dipendenze npm, con tabelle per le persone e `--json` per gli agenti.
3. **Skill** (`skills/sapucahy`), un `SKILL.md` breve con riferimenti che l'agente apre solo quando servono. Spiega quando usare ogni comando, come gestire un 409 e perché proporre prima di scrivere.

In pratica:

- Il client non avvia processi aggiuntivi. Qualsiasi agente con una shell usa la CLI; qualsiasi bot con HTTP usa l'API.
- La skill occupa contesto solo quando l'argomento compare. Un server MCP di solito carica le definizioni dei suoi strumenti all'inizio della sessione.
- Le regole stanno sul server: permessi per Space e per operazione, proposte con approvazione, cronologia immutabile, provenienza dichiarata (client, modello e versione). Un agente configurato male non può aggirarle, perché la CLI è solo un client.
- Tutto si verifica e si diagnostica con `curl`.

Anche Obsidian offre una CLI ufficiale (dall'installer 1.12) per automazione e integrazione con strumenti esterni.

## Confronto

Verificato sulla documentazione pubblica di ciascun prodotto a dicembre 2026. Questi prodotti cambiano in fretta; apri una issue se qualcosa non è aggiornato.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Dove stanno i dati | Un file SQLite sul tuo server | Cloud di Notion | Cloud di Doist | Cloud di Atlassian / Asana | File Markdown sul tuo disco |
| Self-hosting | Sì (Docker Compose) | No | No | No | App locale; sincronizzazione opzionale |
| Come si collegano gli agenti | Skill + CLI + REST, un token per agente | Server MCP in hosting (OAuth) e API | Server MCP in hosting (OAuth) e API | Server MCP in hosting e API | CLI ufficiale; MCP tramite plugin della comunità |
| Che cosa può fare un agente | Definito per Space: `read`, `suggest`, `log` o `write`. Senza `write`, ogni modifica diventa una proposta da approvare | Ciò che può l'account collegato | Ciò che può l'account collegato | Ciò che può l'account collegato | Ciò che consente il plugin o la CLI |
| Team e collaborazione | No: una persona proprietaria per istanza | Sì | Sì | Sì | Limitata |
| App native e uso offline | No: web responsive, serve il server | Sì (offline per dispositivo dal 2025) | Sì | Sì | Sì |

Dove vince Sapucahy: decidi tu dove stanno i dati e che cosa ogni agente può vedere e fare. Le aree private (come Salute) sono invisibili a qualsiasi token, e la cronologia immutabile conserva per ogni modifica l'agente, il client e il modello dichiarato. Dove non compete: lavoro di squadra, editor di pagine libero, app native e uso offline. Se ti servono, un altro strumento fa al caso tuo.

## Funzionalità

| | |
|---|---|
| ![Bacheca, tema scuro](../screenshots/it/quadro-dark-1366.png) | ![Grafo delle dipendenze](../screenshots/it/grafo-dark-1366.png) |
| **Bacheca** con trascinamento via mouse o touch; da tastiera, il chip di stato sposta la scheda | **Mappa** delle dipendenze; un clic su una scheda illumina ciò che viene prima e dopo |
| ![Scheda aperta](../screenshots/it/ficha-light-1366.png) | ![Revisione settimanale](../screenshots/it/revisao-light-1366.png) |
| **Scheda** con checklist, note in Markdown, avanzamenti e cronologia | **Revisione settimanale** guidata in sette passi |
| ![Acquisizione in linguaggio naturale](../screenshots/it/captura-light-1366.png) | <img src="../screenshots/it/hoje-dark-390.png" alt="Oggi su smartphone, tema scuro" width="260"> |
| **Acquisizione** in linguaggio naturale, con chip eliminabili | **Smartphone**, tema scuro |

**Organizzazione.** Gli Space (aree della vita) contengono progetti e sottoprogetti. I progetti contengono schede e raccolte. Una raccolta ha campi propri (testo, numero, selezione, data, URL, casella) e viste a tabella, bacheca e calendario. Le schede hanno stato, responsabile, scadenza, data di sollecito, prossima azione, checklist, note in Markdown e priorità del giorno.

**Acquisizione in linguaggio naturale**, senza IA, nel browser (tasto `C`) e nella CLI:

```
Rivedere contratto domani #Atlas @Bruno ! +chiamare Ana
```

diventa la scheda "Rivedere contratto", con scadenza domani, nel progetto Atlas, assegnata a Bruno, prioritaria oggi, con prossima azione "chiamare Ana". In italiano il parser capisce oggi, domani, dopodomani, i giorni della settimana ("venerdì", "venerdì prossimo"), "il 20", 20/12, date ISO, "tra 3 giorni", "fra 2 settimane", "la prossima settimana" ed "entro fine mese". Prima del salvataggio ogni parte riconosciuta appare come chip che puoi scartare.

**Lingue.** L'interfaccia esiste in portoghese, inglese, spagnolo, francese, italiano, latino, russo e cinese. Il selettore sta in fondo alla barra laterale e nella schermata di accesso; anche la palette (`⌘K`) cambia lingua, e la scelta resta salvata nel browser. Date, plurali e giorni della settimana seguono la lingua, e l'acquisizione legge le date nella lingua scelta:

| Lingua | Date che l'acquisizione capisce |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

Cambiare lingua non tocca il database: stati, nomi delle schermate e dei blocchi restano salvati in portoghese e cambia solo come vengono mostrati. L'API, la CLI e la skill rispondono in portoghese. Nella CLI, `--lang it` (o `sapucahy config set lang it`) fa leggere all'acquisizione date in un'altra lingua.

**Revisione settimanale.** Una schermata a passi: svuotare la Posta in arrivo, progetti senza prossima azione, schede ferme da N giorni, solleciti scaduti, scadenze superate, i prossimi 7 giorni e blocchi con tutto ciò che ciascuno trattiene nel grafo. La conclusione della revisione resta nella cronologia.

**Avanzamenti.** Ogni scheda e ogni progetto hanno una cronologia di avanzamenti in Markdown. Un agente con il diritto `log` aggiunge avanzamenti senza poter cambiare altro e senza approvazione. Così un agente dice "ho fatto questo, manca quello" senza toccare la scheda.

**Dipendenze.** Le schede si collegano con "dipende da", "genera" e "sostituisce". Ogni scheda mostra ciò che attende e ciò che sblocca, e per collegarne un'altra basta scriverne il nome. Il grafo a livelli (dagre) è disponibile in ogni progetto, in ogni Space e nella Mappa della barra laterale, che riunisce tutti gli Space. Un clic su una scheda evidenzia l'intera catena e attenua il resto. Le schede completate restano nascoste finché non le chiedi, e sul telefono i livelli scendono invece di andare verso destra.

**Ricorrenza.** Giornaliera, settimanale, mensile o annuale, con intervallo e data di fine. In modalità "al completamento" la scheda successiva nasce quando concludi quella attuale. In modalità "calendario" le prossime date appaiono come previsioni anche con la precedente ancora aperta.

**Calendario (.ics).** Feed di sola lettura, revocabili e limitati per Space, per Calendario di Apple, Google Calendar o Thunderbird. Le scadenze diventano eventi di un'intera giornata, i blocchi di lavoro mantengono l'orario e le ricorrenze compaiono come "(prevista)".

**Importazione CSV.** Una procedura guidata legge esportazioni di Notion, Trello, Todoist o di un foglio di calcolo (virgola, punto e virgola o tabulazione), propone la mappatura di colonne e stati, mostra un'anteprima e importa tutto in un'unica transazione. Un pulsante annulla l'intera importazione, mantenendo le schede modificate nel frattempo.

**Tastiera.** `⌘K` apre la palette (ricerca e comandi), `C` acquisisce, `?` mostra le scorciatoie, `g h`/`g e`/`g r`/`g m` portano a Oggi, Posta in arrivo, Revisione e Mappa, `j`/`k` scorrono le righe, `x` conclude, da `1` a `7` cambiano lo stato.

**Aspetto.** Tema chiaro e scuro (automatico o fisso), Piazzolla per i titoli, transizioni brevi che rispettano `prefers-reduced-motion`, layout provato a 1366 e 390 px di larghezza. Il test end-to-end esegue axe sulle schermate principali in entrambi i temi.

## Architettura

```mermaid
flowchart LR
  subgraph Client
    B[Browser<br/>React 19]
    C[CLI sapucahy<br/>+ Skill]
    H[Bot HTTP]
    K[App calendario]
  end
  subgraph Server["Server (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migrazioni)]
  end
  B -- cookie di sessione --> A
  C -- token Bearer --> A
  H -- token Bearer --> A
  K -- /cal/TOKEN.ics --> A
  A --> S
```

Tutto è un record (`records`: Space, progetto, raccolta, scheda, blocco, collegamento, vista, avanzamento) salvato come JSON validato da zod. Ogni modifica scrive un evento immutabile (i trigger di SQLite vietano `UPDATE` e `DELETE` su `events`). Le scritture usano `BEGIN IMMEDIATE`, controllano la `version` del record e accettano `Idempotency-Key`, quindi ripetere una richiesta incerta non duplica mai nulla.

### Il flusso di un agente

```mermaid
sequenceDiagram
  participant G as Agente (CLI + Skill)
  participant A as API
  participant D as Proprietario (browser)
  G->>A: GET /context/{progetto}
  A-->>G: schede aperte, dipendenze, avanzamenti
  G->>A: POST /propose (id, version, modifica) + Idempotency-Key
  A-->>G: proposta in attesa
  D->>A: approva nella schermata Suggerimenti
  A-->>A: applica e registra "Ha proposto · Proprietario ha approvato"
  G->>A: POST /log "Fatto X, manca Y"
  A-->>G: avanzamento registrato (diritto log, senza approvazione)
  G->>A: GET /history?since=SEQ
```

## Avvio rapido (Docker)

Servono Docker con Compose e un proxy HTTPS davanti (Caddy, Tailscale Serve, Cloudflare Tunnel o simili).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # imposta ORIGIN e OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Apri l'indirizzo di `ORIGIN`, incolla il codice di attivazione (`cat ~/.config/sapucahy/setup`) e scegli la password. Il codice vale solo finché non esiste un account.

Di default la porta è legata a `127.0.0.1:3110`. Con Caddy:

```
planner.esempio.it {
  reverse_proxy 127.0.0.1:3110
}
```

## Sviluppo locale

Richiede Node 26 (il server usa `node:sqlite` e `crypto.argon2Sync`, assenti nelle versioni precedenti).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # crea data-demo/ con dati fittizi e stampa la password
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` esegue i test unitari e di integrazione (vitest). `npm run e2e` avvia un server temporaneo, carica i dati dimostrativi e percorre l'interfaccia in Chromium con Playwright, in tema chiaro e scuro, a 1366 e 390 px, con axe. L'e2e richiede la CLI impacchettata (`ops/package.sh`); imposta `CHROMIUM_PATH` per usare il Chromium di sistema.

`npm run seed:demo -- data-demo it` crea la demo in un'altra lingua, e `npm run screenshots` rigenera le immagini di questo README nelle otto lingue, in `docs/screenshots/<lingua>/`.

## Configurazione

| Variabile | Predefinito | A cosa serve |
|---|---|---|
| `ORIGIN` | (obbligatoria con Compose) | Indirizzo pubblico esatto. Attiva il cookie `__Host-` con HTTPS, il controllo dell'Origin e i `servers` di OpenAPI |
| `OWNER_NAME` | `Proprietário` | Nome mostrato in cronologia ("Ha proposto · Nome ha approvato") |
| `PRIVATE_AREAS` | `Saúde` | Titoli di Space/progetti che nascono privati, separati da virgole; accenti e maiuscole non contano |
| `PLANNER_TZ` | `America/Sao_Paulo` | Fuso orario delle date civili: oggi, scadenze, ricorrenze |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Dove Compose pubblica la porta |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | File con il codice di attivazione del primo accesso |
| `DATA` | `data` (`/data` nell'immagine) | Cartella del database, fuori da Docker |

## Agenti

1. In **Agentes**, crea un token, dagli un nome e scegli i diritti per Space:

   | Diritto | Consente |
   |---|---|
   | `read` | consultare schede, contesto, grafo, cronologia e revisione |
   | `suggest` | inviare proposte, che attendono la tua approvazione |
   | `log` | aggiungere avanzamenti; non modifica nessun altro campo |
   | `write` | applicare modifiche direttamente (`--direct`) |

   Il token compare una sola volta. Conservalo in un file con permessi 600.

2. Installa la CLI e la skill:

   ```sh
   ops/package.sh                          # genera sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.esempio.it
   sapucahy config set tokenFile ~/.config/sapucahy/mio-agente.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # o la cartella di skill del tuo agente
   sapucahy whoami
   ```

3. Chiedi all'agente qualcosa come "riprendi il progetto Orion e dimmi la prossima azione". La skill guida il resto.

Niente shell? Usa direttamente l'API:

```sh
curl -s https://planner.esempio.it/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: Il mio bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"ID-DELLA-SCHEDA","text":"Raccolta eseguita; 3 fonti non hanno risposto."}'
```

Gli errori arrivano come `{"error": "messaggio"}`. 401: token non valido. 403/404: fuori ambito. 409: la versione è cambiata, rileggi prima di riprovare. 422: corpo non valido.

## CLI

```
sapucahy today                     la giornata: priorità, ritardi, solleciti, agenda
sapucahy next --project ID         prossime azioni per scadenza
sapucahy review                    revisione settimanale
sapucahy context --project ID      riprendere un progetto
sapucahy capture "TESTO"           acquisizione in linguaggio naturale (--raw la disattiva)
sapucahy capture "TESTO" --lang it  date in un'altra lingua (o config set lang)
sapucahy log ID "TESTO"            registrare un avanzamento
sapucahy done ID                   proporre il completamento (--direct lo applica)
sapucahy archive ID                proporre l'archiviazione (sparisce dagli elenchi; annullabile nella cronologia)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     sempre una proposta
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help COMANDO
```

Senza opzioni l'output è una tabella leggibile. `--json` restituisce JSON compatto e `--pretty` JSON indentato.

## API e calendario

- `GET /api/v1/openapi.json`: il contratto completo, con schemi di risposta.
- `GET /api/v1/history?since=SEQ&limit=N`: lettura incrementale.
- `GET /api/v1/review?stale=14`: dati della revisione.
- `POST /api/v1/import` e `POST /api/v1/import/{lotto}/undo`: importazione (solo proprietario).
- `GET /cal/{token}.ics`: feed di calendario. L'indirizzo compare una volta quando crei il feed in **Agentes** e si può revocare.

## Backup e ripristino

`ops/deploy.sh` esegue un backup prima di ogni aggiornamento, etichetta l'immagine precedente come `sapucahy:previous` e installa un timer systemd che esegue `ops/backup.sh` ogni giorno.

- `ops/backup.sh`: copia coerente di SQLite (tramite `backup.mjs`, senza rete), con manifesto e conservazione di 7 copie giornaliere, 4 settimanali e 3 mensili.
- `ops/restore-test.sh`: ripristina l'ultimo backup in una cartella temporanea e verifica integrità e conteggi.
- `ops/offsite.sh --destino-aprovado`: invia la cartella dei backup con `restic` (imposta `RESTIC_REPOSITORY` e `RESTIC_PASSWORD_FILE`).
- `ops/smoke.sh`: ricrea il container e verifica che i dati persistano.

Per tornare alla versione precedente: `RELEASE=previous docker compose up -d`.

## Sicurezza

- Password con argon2id; cookie di sessione `HttpOnly`, `SameSite=Strict` e `__Host-` con HTTPS; 10 tentativi di accesso al minuto.
- Le scritture dal browser richiedono `Origin` uguale a `ORIGIN`; quelle degli agenti richiedono un token Bearer (salvato come hash).
- CSP `default-src 'self'`, nessuno script esterno; il Markdown passa per DOMPurify.
- Container in sola lettura, senza capabilities, `no-new-privileges`, porta legata a `127.0.0.1`.
- Le aree private e tutto ciò che contengono spariscono per agenti e feed di calendario.
- Il planner tratta il testo degli agenti come dati. La skill chiede all'agente di fare lo stesso con il testo del planner, contro l'iniezione di istruzioni.

Hai trovato una vulnerabilità? Apri una issue senza dettagli e chiedi un canale privato.

## Limiti e prossimi passi

- Una persona per istanza. Gli agenti possono essere molti; la persona proprietaria è una.
- L'interfaccia si aggiorna quando la finestra torna in primo piano e dopo ogni azione; non c'è ancora aggiornamento in tempo reale (SSE).
- Non è ancora una PWA installabile con uso offline.
- Pensato per uso personale. A ogni richiesta il server legge tutti i record da SQLite e li filtra per permesso in memoria: semplice e veloce su scala personale, ma non misurato con grandi volumi.

## Licenza

[AGPL-3.0](../../LICENSE). Se offri una versione modificata come servizio di rete, devi renderne disponibile il codice sorgente ai suoi utenti.

Realizzato da Matheus C. Pestana.
