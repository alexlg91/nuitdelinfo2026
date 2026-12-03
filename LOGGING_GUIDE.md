# Guide de la journalisation (Défi 5)

« Un café, deux sucres, trois erreurs dans les logs. »

Ce document recense chaque endroit du code où une erreur est captée, enrichie puis écrite dans la table SQLite `ErrorLog`, et explique comment la consulter sur `/admin/logs`. Les numéros de ligne correspondent à la version livrée.

## Vue d'ensemble

```
Navigateur ── window.onerror / unhandledrejection / ErrorBoundary / error.tsx ──▶ POST /api/logs ─┐
Routes API ── withApi() : 4xx, 5xx, exceptions ─────────────────────────────────────────────────────┤
Prisma ────── extension $allOperations : toute requête qui échoue (modèles et SQL brut) ─────────────┼──▶ logEvent() ──▶ table ErrorLog
Serveur MCP ─ reportMcpError() ──▶ POST /api/mcp/logs ──────────────────────────────────────────────┘        │
                                                                         (base indisponible) ──▶ logs/fallback-errors.log
```

Quatre composants sont distingués dans la colonne `component` : `Frontend`, `Database/SQL`, `API/Server` et `MCP`. Cinq niveaux dans `level` : `debug`, `info`, `warn`, `error`, `fatal`.

## La table ErrorLog

Définie dans [prisma/schema.prisma](prisma/schema.prisma), lignes 14 à 34.

| Colonne | Contenu |
|---|---|
| `id`, `createdAt` | identifiant, horodatage (UTC, affiché en heure locale dans le dashboard) |
| `level` | debug / info / warn / error / fatal |
| `component` | Frontend / Database/SQL / API/Server / MCP |
| `message` | message de l'erreur (1 000 caractères max) |
| `stack` | trace de pile (8 000 caractères max) |
| `diagnostic` | phrase en français qui dit quoi vérifier |
| `source` | route HTTP, URL de la page, modèle Prisma ou nom de l'outil MCP |
| `statusCode` | code HTTP s'il y en a un |
| `context` | JSON tronqué : paramètres de requête, user-agent, code Prisma, durée, arguments… |

Des index sur `createdAt`, `component` et `level` gardent le filtrage rapide.

## Le cœur : logEvent()

[src/lib/server/logger.ts](src/lib/server/logger.ts)

- Ligne 58, `logEvent(input)` : point d'entrée unique. Tronque les champs, calcule le diagnostic s'il manque, écrit la ligne avec le client Prisma brut (`prismaBase`) et renvoie son id. Elle ne lève jamais d'exception.
- Ligne 78 : si la base ne répond pas, l'entrée part dans `logs/fallback-errors.log` (une ligne JSON par erreur, fonction `writeFallback` ligne 44). Aucune erreur n'est perdue.
- Ligne 85, `logError(component, err)` : raccourci pour une exception attrapée.

Le logger utilise volontairement `prismaBase` et non le client étendu : si l'écriture d'un log échouait, l'extension SQL essaierait de journaliser cet échec, et ainsi de suite.

[src/lib/logging.ts](src/lib/logging.ts), partagé entre client et serveur :

- Lignes 5 et 8 : listes des niveaux et des composants (reprises par les schémas Zod et par le dashboard).
- Ligne 16, `RULES` : quinze règles qui reconnaissent les erreurs courantes (table absente, contrainte unique, base verrouillée, `undefined is not a function`, WebGL, timeout, clé API…) et leur associent un diagnostic.
- Ligne 79, `STATUS_DIAGNOSTICS` : un diagnostic par code HTTP (400, 401, 403, 404, 405, 409, 413, 422, 429, 500, 502, 503).
- Ligne 102, `diagnose()` : applique les règles, puis le code HTTP, puis un message par défaut selon le composant.

## Niveau 1 : code (Frontend)

| Fichier | Lignes | Ce qui est capté |
|---|---|---|
| [src/lib/client/report.ts](src/lib/client/report.ts) | 16 | `reportClientError()` : met en forme et envoie à `/api/logs` avec `keepalive`. Ignore les erreurs sans intérêt (pointer lock refusé, ResizeObserver, extensions), dédoublonne un même message sur 10 s et plafonne à 20 envois par page. |
| [src/components/system/ErrorReporter.tsx](src/components/system/ErrorReporter.tsx) | 14, 17, 19-20 | `window.addEventListener("error")` et `("unhandledrejection")` : toutes les exceptions non interceptées et les promesses rejetées. Monté dans [src/app/layout.tsx](src/app/layout.tsx) ligne 23. |
| [src/components/system/ErrorBoundary.tsx](src/components/system/ErrorBoundary.tsx) | 19, 23-24 | `componentDidCatch` : erreurs de rendu React, avec la pile des composants. Utilisé autour de l'application ([MuseumLoader.tsx](src/components/MuseumLoader.tsx) ligne 18) et autour de la scène 3D ([MuseumApp.tsx](src/components/ui/MuseumApp.tsx) ligne 94), pour qu'un plantage du Canvas laisse le reste de l'interface debout. |
| [src/app/error.tsx](src/app/error.tsx) | 8 | Frontière d'erreur de Next.js pour les pages. |
| [src/app/global-error.tsx](src/app/global-error.tsx) | 7-19 | Erreur dans le layout racine, journalisée en `fatal`. |
| [src/components/museum/MuseumCanvas.tsx](src/components/museum/MuseumCanvas.tsx) | 73-78 | Perte du contexte WebGL, en `warn`. Ignorée si le Canvas vient d'être démonté (changement de page), car R3F force alors la perte de contexte. |

Côté serveur, ces erreurs arrivent sur [src/app/api/logs/route.ts](src/app/api/logs/route.ts) : schéma Zod (lignes 9-17), limite de 30 erreurs par minute et par IP (ligne 24), écriture avec `component: "Frontend"` (ligne 26). Le 429 n'est pas lui-même journalisé, sinon un flood remplirait la table de toute façon.

## Niveau 2 : base de données et SQL

[src/lib/server/prisma.ts](src/lib/server/prisma.ts)

- Lignes 37-67 : le client `prisma` est étendu avec `$extends({ query: { $allOperations } })`. Chaque opération passe par là, y compris `$queryRaw` et `$executeRaw`.
- Ligne 45 : en cas d'échec, `logEvent` (ligne 49) enregistre une entrée `Database/SQL` avec le modèle et l'opération (`Visitor.update`, `$queryRawUnsafe`…), le code Prisma (`P2002`, `P2010`, `P2025`…), la durée en millisecondes et un résumé des arguments (600 caractères max). L'erreur est ensuite relancée : l'appelant la gère normalement et, s'il ne le fait pas, `withApi` la journalise aussi en 500.
- Ligne 70 : export du client étendu, réutilisé partout ailleurs que dans le logger.

[src/lib/server/prisma-base.ts](src/lib/server/prisma-base.ts) ligne 9 : le client brut réservé au logger.

## Niveau 3 : serveur web et API

[src/lib/server/http.ts](src/lib/server/http.ts)

- Ligne 13, `HttpError` : erreur métier avec code HTTP.
- Ligne 29, `withApi(component, handler)` : enveloppe toutes les routes de `src/app/api`.
  - Lignes 39-48 : une réponse 4xx ou 5xx renvoyée normalement est journalisée (`warn` pour 4xx, `error` pour 5xx).
  - Lignes 50-63 : une `HttpError` levée est journalisée avec son message et ses détails Zod.
  - Lignes 64-75 : toute autre exception devient un 500 journalisé avec sa pile. L'id du log est renvoyé au client (`logId`) pour retrouver l'entrée dans le dashboard.
  - L'option `quiet` permet d'exclure certains statuts (le 429 de `/api/logs`).
- Ligne 81, `readJson()` : corps trop gros (413), JSON invalide (400) ou schéma non respecté (422), tous journalisés via `withApi`.

[src/app/api/[...slug]/route.ts](src/app/api/[...slug]/route.ts) lignes 4-12 : toute route `/api/*` inconnue renvoie un 404 journalisé.

Autres écritures directes :

- [src/app/api/mascot/route.ts](src/app/api/mascot/route.ts) ligne 31 : question bloquée par le filtre anti-injection (`warn`, 422).
- [src/lib/server/ai.ts](src/lib/server/ai.ts) ligne 44 : échec d'appel à l'API Claude (le musée bascule alors sur son moteur local).

## Niveau 4 : serveur MCP

[mcp-server/src/museum-client.ts](mcp-server/src/museum-client.ts)

- Ligne 49, `reportMcpError(err, source)` : envoie l'erreur à `POST /api/mcp/logs` avec la clé API. `warn` pour un 4xx du musée, `error` sinon. Si le musée est injoignable, l'erreur ne part que sur stderr.

[mcp-server/src/tools.ts](mcp-server/src/tools.ts)

- Ligne 54, `fail()` : appelée dans le `catch` de chaque outil (lignes 103, 137, 200, 230, 264). Elle journalise puis renvoie à l'assistant un message d'erreur exploitable (`isError: true`).
- Ligne 224 : un message mascotte refusé par le filtre anti-injection est aussi journalisé.

[mcp-server/src/index.ts](mcp-server/src/index.ts) lignes 129, 139 et 143 : erreurs du transport HTTP, promesses rejetées non gérées et échec au démarrage.

[src/app/api/mcp/logs/route.ts](src/app/api/mcp/logs/route.ts) : ligne 29 pour la réception (clé API obligatoire, `component` forcé à `MCP` ligne 41), ligne 10 pour la lecture utilisée par l'outil `get_error_logs`. Les routes `/api/mcp/*` passent elles-mêmes par `withApi("MCP", …)`, donc une clé invalide ou un paramètre refusé y laisse aussi une trace.

## Le dashboard /admin/logs

Accès : http://localhost:3000/admin/logs, identifiants de démo `admin` / `nuitinfo2026` (variables `ADMIN_USER` et `ADMIN_PASSWORD` du `.env`).

- [src/app/admin/logs/page.tsx](src/app/admin/logs/page.tsx) lignes 9-10 : la page est rendue côté serveur seulement si la session est valide, sinon redirection vers `/admin/login`.
- [src/lib/server/auth.ts](src/lib/server/auth.ts) : comparaison des identifiants en temps constant (ligne 29), cookie de session signé HMAC, httpOnly, SameSite=Strict, 8 h (lignes 38-56), garde des routes admin (ligne 64). La connexion est limitée à 10 essais par minute et par IP.
- [src/lib/server/log-queries.ts](src/lib/server/log-queries.ts) ligne 17 : requête filtrée (jours, composant, niveau, recherche texte) et statistiques par composant et par niveau.
- [src/app/api/admin/logs/route.ts](src/app/api/admin/logs/route.ts) : `GET` (ligne 8) pour la liste, `DELETE` (ligne 15) pour purger les entrées de plus de 30 jours.
- [src/components/admin/LogsDashboard.tsx](src/components/admin/LogsDashboard.tsx) : compteurs par composant et par niveau, filtres (24 h, 7, 30, 90 ou 365 jours, composant, niveau, recherche), rafraîchissement automatique toutes les 10 s (ligne 150), lignes dépliables avec diagnostic, pile et contexte JSON.

### Le bouton « Simuler 3 erreurs (Code, SQL, API) »

Fonction `simulate`, [LogsDashboard.tsx](src/components/admin/LogsDashboard.tsx) lignes 161-182. Les trois erreurs sont réelles et suivent le même chemin qu'une vraie panne :

1. Code : un `setTimeout` appelle une méthode sur `null` (ligne 165). La `TypeError` n'est pas interceptée, `window.onerror` la capte et l'envoie à `/api/logs` → `Frontend`.
2. SQL : [src/app/api/admin/simulate/route.ts](src/app/api/admin/simulate/route.ts) exécute `SELECT … FROM salle_des_derives_inexistante`. SQLite répond « no such table », l'extension Prisma journalise l'échec avec le code `P2010` → `Database/SQL`.
3. API : la même route appelle une méthode sur une propriété absente (`machineACafe.cafe.verser()`). La `TypeError` remonte jusqu'à `withApi`, qui répond 500 → `API/Server`.

Le tableau se recharge une seconde plus tard et affiche les trois entrées, chacune avec son diagnostic.

## Tester sans le dashboard

```bash
# 404 journalisé (API/Server)
curl -s http://localhost:3000/api/route-qui-nexiste-pas

# 422 journalisé (corps invalide)
curl -s -X POST http://localhost:3000/api/visitor -H "Content-Type: application/json" -d '{"currentFloor":42}'

# 401 journalisé (MCP, clé absente)
curl -s http://localhost:3000/api/mcp/visitor

# Consulter la table directement
npx prisma studio
```
