<p align="center">
  <img src="../../public/star.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Sapucahy</h1>

<p align="center">
  Agenda personnel auto-hébergé où des agents d'IA travaillent avec vous via <b>Skill + CLI + API</b>, sans MCP.<br>
  Ils lisent ce que vous autorisez, proposent des modifications que vous approuvez et consignent ce qu'ils ont fait. Tout tient dans un fichier SQLite sur votre serveur.
</p>

<p align="center">
  <a href="../../README.md">Português</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.es.md">Español</a> ·
  <b>Français</b> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.la.md">Latine</a>
</p>


![Aujourd'hui, thème clair](../screenshots/fr/hoje-light-1366.png)

## Présentation

Sapucahy organise des projets, des fiches (tâches), des collections avec leurs propres champs, des dépendances entre fiches et des plages horaires dans l'agenda. Il tourne sur votre serveur, avec une seule personne propriétaire. Il fonctionne entièrement sans IA. Quand vous voulez l'aide d'un agent (Claude Code, Codex, un bot Telegram, un script cron), créez-lui un jeton sur l'écran **Agentes** et choisissez, Space par Space, ce qu'il a le droit de faire.

Le nom vient de la sapucaia, un arbre de la forêt atlantique brésilienne. L'étoile du logo est une carambole.

## Pourquoi sans MCP

Le Model Context Protocol est aujourd'hui le moyen le plus courant de relier une application à un agent. Notion, Todoist, Asana et Trello maintiennent des serveurs MCP officiels hébergés. Sapucahy suit une autre voie, avec trois éléments simples :

1. **API REST** avec OpenAPI 3.1 (`/api/v1/openapi.json`), schémas d'entrée et de réponse, `Idempotency-Key` et contrôle de version par enregistrement.
2. **CLI** `sapucahy`, deux fichiers Node sans dépendance npm, avec des tableaux pour les humains et `--json` pour les agents.
3. **Skill** (`skills/sapucahy`), un `SKILL.md` court avec des références que l'agent n'ouvre qu'au besoin. Elle indique quand utiliser chaque commande, comment traiter un 409 et pourquoi proposer avant d'écrire.

Concrètement :

- Le client ne lance aucun processus supplémentaire. Tout agent doté d'un shell utilise la CLI ; tout bot capable de HTTP utilise l'API.
- La skill n'occupe le contexte que lorsque le sujet se présente. Un serveur MCP charge en général les définitions de ses outils dès le début de la session.
- Les règles vivent sur le serveur : permissions par Space et par opération, propositions soumises à approbation, historique immuable, provenance déclarée (client, modèle et version). Un agent mal configuré ne peut pas les contourner, car la CLI n'est qu'un client.
- Tout s'audite et se débogue avec `curl`.

Obsidian propose aussi une CLI officielle (depuis l'installateur 1.12) pour l'automatisation et l'intégration avec des outils externes.

## Comparaison

Vérifié dans la documentation publique de chaque produit en décembre 2026. Ces produits évoluent vite ; ouvrez une issue si quelque chose est dépassé.

| | Sapucahy | Notion | Todoist | Trello / Asana | Obsidian |
|---|---|---|---|---|---|
| Où sont les données | Un fichier SQLite sur votre serveur | Cloud de Notion | Cloud de Doist | Cloud d'Atlassian / d'Asana | Fichiers Markdown sur votre disque |
| Auto-hébergement | Oui (Docker Compose) | Non | Non | Non | Application locale ; synchronisation en option |
| Connexion des agents | Skill + CLI + REST, un jeton par agent | Serveur MCP hébergé (OAuth) et API | Serveur MCP hébergé (OAuth) et API | Serveurs MCP hébergés et API | CLI officielle ; MCP via des plugins communautaires |
| Ce qu'un agent peut faire | Défini par Space : `read`, `suggest`, `log` ou `write`. Sans `write`, toute modification devient une proposition à approuver | Ce que peut le compte connecté | Ce que peut le compte connecté | Ce que peut le compte connecté | Ce que permet le plugin ou la CLI |
| Équipes et collaboration | Non : une personne propriétaire par instance | Oui | Oui | Oui | Limitée |
| Applications natives et hors ligne | Non : web adaptatif, nécessite le serveur | Oui (hors ligne par appareil depuis 2025) | Oui | Oui | Oui |

Là où Sapucahy l'emporte : vous décidez où vivent les données et ce que chaque agent peut voir et faire. Les zones privées (comme la Santé) sont invisibles pour tout jeton, et l'historique immuable conserve pour chaque modification l'agent, le client et le modèle déclaré. Là où il ne rivalise pas : travail en équipe, édition libre de pages, applications natives et usage hors ligne. Si vous en avez besoin, un autre outil vous conviendra mieux.

## Fonctionnalités

| | |
|---|---|
| ![Tableau, thème sombre](../screenshots/fr/quadro-dark-1366.png) | ![Graphe des dépendances](../screenshots/fr/grafo-dark-1366.png) |
| **Tableau** avec glisser-déposer à la souris ou au toucher ; au clavier, la puce de statut déplace la fiche | **Carte** des dépendances ; un clic sur une fiche éclaire ce qui vient avant et après elle |
| ![Fiche ouverte](../screenshots/fr/ficha-light-1366.png) | ![Revue hebdomadaire](../screenshots/fr/revisao-light-1366.png) |
| **Fiche** avec checklist, notes en Markdown, avancées et historique | **Revue hebdomadaire** guidée en sept étapes |
| ![Saisie en langage naturel](../screenshots/fr/captura-light-1366.png) | <img src="../screenshots/fr/hoje-dark-390.png" alt="Aujourd'hui sur mobile, thème sombre" width="260"> |
| **Saisie** en langage naturel, avec puces supprimables | **Mobile**, thème sombre |

**Organisation.** Les Spaces (domaines de vie) contiennent des projets et sous-projets. Les projets contiennent des fiches et des collections. Une collection a ses propres champs (texte, nombre, sélection, date, URL, case à cocher) et des vues tableau, kanban et calendrier. Les fiches ont un statut, un responsable, une échéance, une date de relance, une prochaine action, une checklist, des notes en Markdown et une priorité du jour.

**Saisie en langage naturel**, sans IA, dans le navigateur (touche `C`) et dans la CLI :

```
Relire le contrat demain #Atlas @Bruno ! +appeler Ana
```

devient la fiche « Relire le contrat », à rendre demain, dans le projet Atlas, confiée à Bruno, prioritaire aujourd'hui, avec la prochaine action « appeler Ana ». En français, l'analyseur comprend aujourd'hui, demain, après-demain, les jours de la semaine (« vendredi », « vendredi prochain »), « le 20 », 20/12, les dates ISO, « dans 3 jours », « dans 2 semaines », « la semaine prochaine » et « fin du mois ». Avant l'enregistrement, chaque élément reconnu s'affiche sous forme de puce que vous pouvez écarter.

**Langues.** L'interface existe en portugais, anglais, espagnol, français, italien, latin, russe et chinois. Le sélecteur se trouve en bas de la barre latérale et sur l'écran de connexion ; la palette (`⌘K`) change aussi la langue, et le choix est enregistré dans le navigateur. Dates, pluriels et jours de la semaine suivent la langue, et la saisie lit les dates dans la langue choisie :

| Langue | Dates comprises par la saisie |
|---|---|
| Português | `amanhã`, `sexta`, `dia 20`, `em 3 dias`, `fim do mês` |
| English | `tomorrow`, `next friday`, `in 3 days`, `on the 20th`, `12/20` |
| Español | `mañana`, `pasado mañana`, `el viernes`, `en 3 días`, `el día 20` |
| Français | `demain`, `après-demain`, `vendredi prochain`, `dans 3 jours`, `le 20` |
| Italiano | `domani`, `dopodomani`, `venerdì`, `tra 3 giorni`, `entro fine mese` |
| Latina | `cras`, `perendie`, `die Veneris`, `post 3 dies` |
| Русский | `завтра`, `в пятницу`, `через 3 дня`, `20 числа` |
| 中文 | `明天`, `周五`, `3天后`, `12月25日` |

Changer de langue ne touche pas à la base : statuts, noms d'écrans et de blocs sont stockés en portugais et seul leur affichage change. L'API, la CLI et la skill répondent en portugais. Dans la CLI, `--lang fr` (ou `sapucahy config set lang fr`) fait lire à la saisie les dates d'une autre langue.

**Revue hebdomadaire.** Un écran par étapes : vider la Boîte de réception, projets sans prochaine action, fiches inactives depuis N jours, relances échues, échéances dépassées, les 7 prochains jours et blocages avec tout ce que chacun retient dans le graphe. La fin de la revue est consignée dans l'historique.

**Avancées.** Chaque fiche et chaque projet a une chronologie d'avancées en Markdown. Un agent disposant du droit `log` ajoute des avancées sans pouvoir modifier autre chose et sans approbation. C'est ainsi qu'un agent dit « j'ai fait ceci, il manque cela » sans toucher à la fiche.

**Dépendances.** Les fiches se relient par « dépend de », « produit » et « remplace ». Chaque fiche montre ce qu'elle attend et ce qu'elle débloque, et l'on en relie une autre en tapant son nom. Le graphe en couches (dagre) existe dans chaque projet, dans chaque Space et dans la Carte de la barre latérale, qui réunit tous les Spaces. Un clic sur une fiche met en évidence toute sa chaîne et estompe le reste. Les fiches terminées restent masquées tant qu'on ne les demande pas, et sur mobile les couches descendent au lieu d'aller vers la droite.

**Récurrence.** Quotidienne, hebdomadaire, mensuelle ou annuelle, avec intervalle et date de fin. En mode « à l'achèvement », la fiche suivante naît quand vous terminez l'actuelle. En mode « calendrier », les prochaines dates apparaissent comme prévisions même si la précédente reste ouverte.

**Calendrier (.ics).** Flux en lecture seule, révocables et limités par Space, pour Calendrier d'Apple, Google Agenda ou Thunderbird. Les échéances deviennent des événements d'une journée, les plages de travail gardent leur horaire et les récurrences apparaissent comme « (prevista) » (prévue).

**Import CSV.** Un assistant lit les exports de Notion, Trello, Todoist ou d'un tableur (virgule, point-virgule ou tabulation), propose la correspondance des colonnes et des statuts, montre un aperçu et importe tout en une transaction. Un bouton annule l'import entier en conservant les fiches modifiées entre-temps.

**Clavier.** `⌘K` ouvre la palette (recherche et commandes), `C` saisit, `?` affiche les raccourcis, `g h`/`g e`/`g r`/`g m` mènent à Aujourd'hui, Boîte de réception, Revue et Carte, `j`/`k` parcourent les lignes, `x` termine, `1` à `7` changent le statut.

**Apparence.** Thèmes clair et sombre (automatique ou fixe), Piazzolla pour les titres, transitions courtes qui respectent `prefers-reduced-motion`, mise en page testée à 1366 et 390 px de large. Le test de bout en bout exécute axe sur les écrans principaux dans les deux thèmes.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    B[Navigateur<br/>React 19]
    C[CLI sapucahy<br/>+ Skill]
    H[Bot HTTP]
    K[App de calendrier]
  end
  subgraph Serveur["Serveur (Docker)"]
    A[Hono 4 · Node 26<br/>/api/v1 + OpenAPI]
    S[(SQLite<br/>WAL · migrations)]
  end
  B -- cookie de session --> A
  C -- jeton Bearer --> A
  H -- jeton Bearer --> A
  K -- /cal/JETON.ics --> A
  A --> S
```

Tout est un enregistrement (`records` : Space, projet, collection, fiche, plage, lien, vue, avancée) stocké en JSON validé par zod. Chaque modification écrit un événement immuable (des triggers SQLite interdisent `UPDATE` et `DELETE` sur `events`). Les écritures utilisent `BEGIN IMMEDIATE`, vérifient la `version` de l'enregistrement et acceptent une `Idempotency-Key` : rejouer une requête incertaine ne duplique jamais rien.

### Le parcours d'un agent

```mermaid
sequenceDiagram
  participant G as Agent (CLI + Skill)
  participant A as API
  participant D as Propriétaire (navigateur)
  G->>A: GET /context/{projet}
  A-->>G: fiches ouvertes, dépendances, avancées
  G->>A: POST /propose (id, version, modification) + Idempotency-Key
  A-->>G: proposition en attente
  D->>A: approuve sur l'écran Suggestions
  A-->>A: applique et consigne « A proposé · Propriétaire a approuvé »
  G->>A: POST /log "Fait X, reste Y"
  A-->>G: avancée enregistrée (droit log, sans approbation)
  G->>A: GET /history?since=SEQ
```

## Démarrage rapide (Docker)

Il faut Docker avec Compose et un proxy HTTPS en frontal (Caddy, Tailscale Serve, Cloudflare Tunnel ou autre).

```sh
git clone https://github.com/mateuspestana/sapucahy.git
cd sapucahy
cp .env.example .env          # renseignez ORIGIN et OWNER_NAME
mkdir -p ~/.config/sapucahy && openssl rand -hex 24 > ~/.config/sapucahy/setup
docker compose up -d --build --wait
```

Ouvrez l'adresse `ORIGIN`, collez le code d'activation (`cat ~/.config/sapucahy/setup`) et choisissez un mot de passe. Le code ne vaut que tant qu'aucun compte n'existe.

Par défaut, le port est lié à `127.0.0.1:3110`. Avec Caddy :

```
planner.exemple.fr {
  reverse_proxy 127.0.0.1:3110
}
```

## Développement local

Nécessite Node 26 (le serveur utilise `node:sqlite` et `crypto.argon2Sync`, absents des versions antérieures).

```sh
npm ci
npm run build                  # tsc + vite
npm run seed:demo              # crée data-demo/ avec des données fictives et affiche le mot de passe
DATA=data-demo npm start       # http://127.0.0.1:3111
```

`npm test` lance les tests unitaires et d'intégration (vitest). `npm run e2e` démarre un serveur temporaire, charge les données de démonstration et parcourt l'interface dans Chromium avec Playwright, en thème clair et sombre, à 1366 et 390 px, avec axe. Le test e2e a besoin de la CLI empaquetée (`ops/package.sh`) ; définissez `CHROMIUM_PATH` pour utiliser le Chromium du système.

`npm run seed:demo -- data-demo fr` crée la démonstration dans une autre langue, et `npm run screenshots` régénère les captures de ce README dans les huit langues, dans `docs/screenshots/<langue>/`.

## Configuration

| Variable | Défaut | Rôle |
|---|---|---|
| `ORIGIN` | (obligatoire avec Compose) | Adresse publique exacte. Active le cookie `__Host-` en HTTPS, la vérification d'Origin et les `servers` d'OpenAPI |
| `OWNER_NAME` | `Proprietário` | Nom affiché dans l'historique (« A proposé · Nom a approuvé ») |
| `PRIVATE_AREAS` | `Saúde` | Titres de Spaces/projets créés privés, séparés par des virgules ; accents et casse ignorés |
| `PLANNER_TZ` | `America/Sao_Paulo` | Fuseau des dates civiles : aujourd'hui, échéances, récurrences |
| `BIND`, `PORT` | `127.0.0.1`, `3110` | Où Compose publie le port |
| `SETUP_HOST_FILE` | `~/.config/sapucahy/setup` | Fichier contenant le code d'activation du premier accès |
| `DATA` | `data` (`/data` dans l'image) | Dossier de la base, hors Docker |

## Agents

1. Dans **Agentes**, créez un jeton, nommez-le et choisissez les droits par Space :

   | Droit | Permet |
   |---|---|
   | `read` | consulter fiches, contexte, graphe, historique et revue |
   | `suggest` | envoyer des propositions, qui attendent votre approbation |
   | `log` | ajouter des avancées ; ne modifie aucun autre champ |
   | `write` | appliquer directement des modifications (`--direct`) |

   Le jeton n'est affiché qu'une fois. Gardez-le dans un fichier en mode 600.

2. Installez la CLI et la skill :

   ```sh
   ops/package.sh                          # produit sapucahy-2.1.2.tgz
   npm install -g ./sapucahy-2.1.2.tgz
   sapucahy config set url https://planner.exemple.fr
   sapucahy config set tokenFile ~/.config/sapucahy/mon-agent.token
   sapucahy config set client "Claude Code"
   sapucahy skill install --dir ~/.claude/skills   # ou le dossier de skills de votre agent
   sapucahy whoami
   ```

3. Demandez à l'agent quelque chose comme « reprends le projet Orion et donne-moi la prochaine action ». La skill s'occupe du reste.

Pas de shell ? Appelez directement l'API :

```sh
curl -s https://planner.exemple.fr/api/v1/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "X-Client: Mon bot" -H "Idempotency-Key: $(uuidgen)" \
  -d '{"parent":"ID-DE-LA-FICHE","text":"Collecte lancée ; 3 sources ont échoué."}'
```

Les erreurs arrivent sous la forme `{"error": "message"}`. 401 : jeton invalide. 403/404 : hors périmètre. 409 : la version a changé, relisez avant de réessayer. 422 : corps invalide.

## CLI

```
sapucahy today                     la journée : priorités, retards, relances, agenda
sapucahy next --project ID         prochaines actions par échéance
sapucahy review                    revue hebdomadaire
sapucahy context --project ID      reprendre un projet
sapucahy capture "TEXTE"           saisie en langage naturel (--raw la désactive)
sapucahy capture "TEXTE" --lang fr  dates dans une autre langue (ou config set lang)
sapucahy log ID "TEXTE"            consigner une avancée
sapucahy done ID                   proposer l'achèvement (--direct l'applique)
sapucahy archive ID                proposer l'archivage (masqué des listes ; annulable dans l'historique)
sapucahy tasks list --status "Bloqueado"
sapucahy create task --project ID --data '{"title":"..."}'
sapucahy update ID --record-version 3 --next "..."
sapucahy propose update ID ...     toujours une proposition
sapucahy proposals list
sapucahy graph --item ID
sapucahy occurrences --from 2027-01-01 --to 2027-01-31
sapucahy history --since 120
sapucahy help COMMANDE
```

Sans option, la sortie est un tableau lisible. `--json` renvoie du JSON compact et `--pretty` du JSON indenté.

## API et calendrier

- `GET /api/v1/openapi.json` : le contrat complet, avec schémas de réponse.
- `GET /api/v1/history?since=SEQ&limit=N` : lecture incrémentale.
- `GET /api/v1/review?stale=14` : données de la revue.
- `POST /api/v1/import` et `POST /api/v1/import/{lot}/undo` : import (propriétaire uniquement).
- `GET /cal/{jeton}.ics` : flux de calendrier. L'adresse s'affiche une fois à la création du flux dans **Agentes** et peut être révoquée.

## Sauvegarde et restauration

`ops/deploy.sh` sauvegarde avant chaque mise à jour, étiquette l'image précédente `sapucahy:previous` et installe un minuteur systemd qui lance `ops/backup.sh` chaque jour.

- `ops/backup.sh` : copie cohérente de SQLite (via `backup.mjs`, sans réseau), avec manifeste et rétention de 7 copies quotidiennes, 4 hebdomadaires et 3 mensuelles.
- `ops/restore-test.sh` : restaure la dernière sauvegarde dans un dossier temporaire et vérifie l'intégrité et les comptages.
- `ops/offsite.sh --destino-aprovado` : envoie le dossier de sauvegardes avec `restic` (définissez `RESTIC_REPOSITORY` et `RESTIC_PASSWORD_FILE`).
- `ops/smoke.sh` : recrée le conteneur et vérifie que les données persistent.

Pour revenir à la version précédente : `RELEASE=previous docker compose up -d`.

## Sécurité

- Mot de passe en argon2id ; cookie de session `HttpOnly`, `SameSite=Strict` et `__Host-` en HTTPS ; 10 tentatives de connexion par minute.
- Les écritures du navigateur exigent un `Origin` égal à `ORIGIN` ; celles des agents exigent un jeton Bearer (stocké sous forme de hachage).
- CSP `default-src 'self'`, aucun script externe ; le Markdown passe par DOMPurify.
- Conteneur en lecture seule, sans capabilities, `no-new-privileges`, port lié à `127.0.0.1`.
- Les zones privées et tout leur contenu disparaissent pour les agents et les flux de calendrier.
- L'agenda traite le texte venant des agents comme des données. La skill demande à l'agent de faire de même avec le texte venant de l'agenda, contre l'injection d'instructions.

Une faille ? Ouvrez une issue sans détails et demandez un canal privé.

## Limites et feuille de route

- Une personne par instance. Les agents peuvent être nombreux ; la personne propriétaire est unique.
- L'interface se rafraîchit au retour sur la fenêtre et après chaque action ; pas encore de mise à jour en temps réel (SSE).
- Pas encore de PWA installable utilisable hors ligne.
- Conçu pour un usage personnel. À chaque requête, le serveur lit tous les enregistrements de SQLite et les filtre par permission en mémoire, ce qui est simple et rapide à l'échelle personnelle mais n'a pas été mesuré sur de gros volumes.

## Licence

[AGPL-3.0](../../LICENSE). Si vous proposez une version modifiée comme service réseau, vous devez en rendre le code source accessible à ses utilisateurs.

Réalisé par Matheus C. Pestana.
