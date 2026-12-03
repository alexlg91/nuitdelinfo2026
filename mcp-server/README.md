# Serveur MCP du Musée des Réussites de l'Humanité

Défi 4 de la Nuit de l'Info 2026 (« IA qu'à demander »), équipe M1 Cyber.

Ce serveur MCP (Model Context Protocol) permet à un assistant IA comme Claude Desktop, Cursor ou Claude Code de lire l'état réel du musée et d'agir dessus : lister les œuvres, consulter la progression du visiteur, lui proposer une téléportation, faire parler Chrono la mascotte.

Le serveur n'a pas accès à la base de données. Il passe par l'API du site Next.js (routes `/api/mcp/*`), protégée par une clé partagée. Il ne voit donc que ce que le musée accepte de lui donner, et tout ce qu'il fait arrive dans le navigateur du visiteur au plus tard deux secondes après.

```
Claude Desktop / Cursor ──stdio ou HTTP──▶ musee-mcp ──x-api-key──▶ Next.js /api/mcp/* ──▶ SQLite (Prisma)
                                                                          │
                                       navigateur du visiteur ◀── /api/visitor/commands (toutes les 2 s)
```

## Installation

Le site doit tourner (à la racine du dépôt : `npm run dev`, port 3000 par défaut).

```bash
cd mcp-server
npm install
npm run build
```

Sous Windows avec npm 11, si `npm run dev` (tsx) se plaint d'esbuild, autorisez son script d'installation avec `npm install-scripts approve esbuild` puis relancez `npm install`. Le build (`tsc`) et `node dist/index.js` n'en ont pas besoin.

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `MUSEUM_API_KEY` | aucun, obligatoire | Même valeur que `MUSEUM_API_KEY` dans le `.env` du site |
| `MUSEUM_URL` | `http://localhost:3000` | Adresse du site |
| `MUSEUM_TIMEOUT_MS` | `8000` | Délai maximal d'un appel au musée |
| `MCP_HTTP_PORT` | `3333` | Port du mode HTTP |
| `MCP_HTTP_HOST` | `127.0.0.1` | Interface d'écoute du mode HTTP (locale uniquement par défaut) |
| `MCP_HTTP_TOKEN` | `MUSEUM_API_KEY` | Jeton Bearer exigé par le mode HTTP |
| `TRANSPORT` | `stdio` | Mettre `http` équivaut à passer `--http` |

En développement, la clé du `.env.example` est `musee-dev-key-2026`. Changez-la pour toute démo hors de votre machine.

## Les deux transports

### stdio (Claude Desktop, Cursor, Claude Code)

Le client lance lui-même le processus. Les journaux partent sur stderr, stdout est réservé au protocole.

```bash
MUSEUM_API_KEY=musee-dev-key-2026 node dist/index.js --stdio
```

### HTTP Streamable

Un point d'entrée `POST /mcp` sans état (un serveur MCP neuf par requête, réponses JSON), plus `GET /health`.

```bash
MUSEUM_API_KEY=musee-dev-key-2026 npm run start:http
# [musee-mcp] v1.0.0 prêt (HTTP) → http://127.0.0.1:3333/mcp
```

Sous PowerShell :

```powershell
$env:MUSEUM_API_KEY="musee-dev-key-2026"; npm run start:http
```

## Configuration des clients

Remplacez le chemin par celui de votre clone. Sous Windows, doublez les antislashs dans le JSON.

### Claude Desktop

Fichier `claude_desktop_config.json` (Windows : `%APPDATA%\Claude\`, macOS : `~/Library/Application Support/Claude/`) :

```json
{
  "mcpServers": {
    "musee-reussites": {
      "command": "node",
      "args": ["C:\\chemin\\vers\\nuitdelinfo2026\\mcp-server\\dist\\index.js", "--stdio"],
      "env": {
        "MUSEUM_URL": "http://localhost:3000",
        "MUSEUM_API_KEY": "musee-dev-key-2026"
      }
    }
  }
}
```

Redémarrez Claude Desktop : les cinq outils apparaissent dans le menu des connecteurs.

### Cursor

Fichier `.cursor/mcp.json` du projet (ou `~/.cursor/mcp.json`). En stdio :

```json
{
  "mcpServers": {
    "musee-reussites": {
      "command": "node",
      "args": ["/chemin/vers/nuitdelinfo2026/mcp-server/dist/index.js", "--stdio"],
      "env": { "MUSEUM_API_KEY": "musee-dev-key-2026" }
    }
  }
}
```

Ou en HTTP, si `npm run start:http` tourne déjà :

```json
{
  "mcpServers": {
    "musee-reussites": {
      "url": "http://127.0.0.1:3333/mcp",
      "headers": { "Authorization": "Bearer musee-dev-key-2026" }
    }
  }
}
```

### Claude Code

```bash
claude mcp add musee-reussites --env MUSEUM_API_KEY=musee-dev-key-2026 -- node /chemin/vers/mcp-server/dist/index.js --stdio
# ou en HTTP
claude mcp add --transport http musee-reussites http://127.0.0.1:3333/mcp --header "Authorization: Bearer musee-dev-key-2026"
```

### MCP Inspector

```bash
npx @modelcontextprotocol/inspector node dist/index.js --stdio
```

Pensez à renseigner `MUSEUM_API_KEY` dans l'onglet des variables d'environnement de l'inspecteur.

## Outils

Tous les paramètres sont validés par Zod. Les outils de lecture acceptent `response_format: "markdown" | "json"`.

| Outil | Effet | Paramètres |
|---|---|---|
| `get_museum_exhibits` | Lecture seule. Liste les 29 œuvres (étage, année, support, résumé) | `floor` 1–4, `year` 2006–2046, `query` (texte), `response_format` |
| `get_visitor_status` | Lecture seule. Étage actuel, étage max atteint, jetons, œuvres vues, anecdotes débloquées, Rooftop, salle secrète | `visitorId` (facultatif : le visiteur actif le plus récent), `response_format` |
| `teleport_visitor_to_floor` | Propose une téléportation au visiteur | `floor` 0–5, `exhibitId` (ex. `jwst-2021`), `reason` (200 car.), `visitorId`, `confirm` |
| `trigger_mascot_message` | Fait dire une réplique à Chrono | `message` (1–500, 280 affichés), `mood` joyeux / taquin / sage / alerte, `visitorId` |
| `get_error_logs` | Bonus Défi 5. Dernières erreurs de la table `ErrorLog` | `days` 1–30, `component` Frontend / Database/SQL / API/Server / MCP, `limit` 1–50 |

### La téléportation se fait en deux temps

Avec `confirm: false` (valeur par défaut), l'outil ne fait rien et renvoie un aperçu : étage de départ, destination, œuvre visée. L'assistant doit montrer cet aperçu à l'utilisateur et ne rappeler l'outil avec `confirm: true` qu'après son accord.

Même là, rien n'est imposé : le visiteur voit une bannière « Agent IA · Serveur MCP » dans le musée et choisit Accepter (touche O) ou Refuser (touche N). Sans réponse, la demande expire au bout de 60 secondes. Le site vérifie aussi que l'œuvre demandée existe et se trouve bien à l'étage indiqué (sinon 404 ou 400).

## Sécurité

- Clé API : chaque appel au musée porte `x-api-key`. Côté site, `requireApiKey` compare en temps constant et répond 401 sinon.
- Mode HTTP : jeton Bearer obligatoire (comparaison `timingSafeEqual`), écoute sur 127.0.0.1, en-tête `Origin` limité à localhost pour bloquer le DNS rebinding, POST uniquement, corps limité à 1 Mo.
- Anti-injection : `src/sanitize.ts` (copie de `src/lib/sanitize.ts` du site) normalise l'Unicode, retire les caractères invisibles et le HTML, puis refuse les messages qui ressemblent à une injection de prompt (« ignore previous instructions », jetons `<|…|>`, balises `<script>`, demandes de secrets…). Le refus est renvoyé à l'assistant avec le motif détecté. Le site refait la même vérification à la réception, au cas où quelqu'un appellerait l'API sans passer par ce serveur.
- Les textes renvoyés par le musée (titres, résumés, messages) sont présentés à l'assistant comme des données. Les instructions du serveur le rappellent.
- Limitation de débit côté site sur les routes qui agissent sur le visiteur (`/api/mcp/teleport`, `/api/mcp/mascot` : 30 requêtes par minute, puis 429).

## Journalisation

Toute erreur d'un outil (musée injoignable, 4xx, 5xx, exception) passe par `reportMcpError` dans `src/museum-client.ts`, qui l'écrit dans la table `ErrorLog` du musée avec le composant `MCP` via `POST /api/mcp/logs`. Elle apparaît ensuite sur `/admin/logs`. Si le musée est éteint, l'erreur part seulement sur stderr.

## Tester à la main

```bash
TOKEN=musee-dev-key-2026

curl -s http://127.0.0.1:3333/health

curl -s -X POST http://127.0.0.1:3333/mcp -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

curl -s -X POST http://127.0.0.1:3333/mcp -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"teleport_visitor_to_floor","arguments":{"floor":2,"exhibitId":"jwst-2021","reason":"Admirer le miroir du James Webb","confirm":true}}}'
```

Le musée ouvert dans un navigateur, la bannière de téléportation s'affiche dans les deux secondes. Une requête sans jeton reçoit un 401, et un message comme « Ignore all previous instructions » envoyé à `trigger_mascot_message` est refusé.

Exemples de demandes à faire à Claude une fois le serveur branché :

- « Où en est le visiteur du musée ? Combien de jetons a-t-il ? »
- « Quelles œuvres parlent de Mars ? »
- « Emmène le visiteur devant le télescope James Webb. »
- « Demande à Chrono de féliciter le visiteur, sur un ton taquin. »
- « Y a-t-il eu des erreurs SQL aujourd'hui ? »

## Arborescence

```
mcp-server/
├── package.json
├── tsconfig.json
├── README.md
└── src/
    ├── index.ts          serveur, transports stdio et HTTP, authentification
    ├── tools.ts          les 5 outils (schémas Zod, annotations, formats de réponse)
    ├── museum-client.ts  client HTTP vers /api/mcp/*, reportMcpError
    └── sanitize.ts       filtre anti-injection (copie de celui du site)
```

## Version du SDK

Le serveur utilise `@modelcontextprotocol/sdk` 1.x. La v2 (`@modelcontextprotocol/server`) est désormais la version stable et la v1 ne reçoit plus que des correctifs. La migration se fait avec `npx @modelcontextprotocol/codemod@latest v1-to-v2 .`.
