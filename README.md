# Le Musée des Réussites de l'Humanité (2006–2046)

Projet de l'équipe M1 Cyber pour La Nuit de l'Info 2026.
Université Catholique de Lille, Faculté de Gestion, Économie & Sciences (FGES), École du Numérique (EDN).

Un musée en 3D qu'on visite à la première personne, du hall d'accueil jusqu'au toit. Chaque étage couvre une décennie de progrès, de l'iPhone de 2007 aux hologrammes de 2046, et les supports d'exposition vieillissent avec lui : tableaux et vitrines, puis écrans, puis objets en lévitation, puis hologrammes. Sur le toit, le ciel est une Nuit étoilée animée.

Autour de la visite, les cinq défis du soir : un casino à prédictions tenu par un croupier IA, Chrono la mascotte qui grandit d'étage en étage, Pingu qui transforme la page web en jeu de plateforme, un serveur MCP pour piloter le musée depuis Claude, et une journalisation complète consultable sur `/admin/logs`.

## Démarrage

Prérequis : Node.js 20 ou plus récent, npm, un navigateur avec WebGL.

```bash
npm install
cp .env.example .env        # PowerShell : Copy-Item .env.example .env
npm run setup               # génère le client Prisma et crée la base SQLite
npm run dev
```

Puis http://localhost:3000.

Le projet épingle Prisma 6.19.3 et autorise ses scripts d'installation dans `package.json` (`allowScripts`). Si votre npm demande quand même une approbation, lancez `npm install-scripts approve prisma @prisma/client @prisma/engines`.

Si le dépôt est dans un dossier OneDrive (c'est le cas sur la machine de développement), mettez `node_modules` et `.next` en « Toujours conserver sur cet appareil » ou excluez-les de la synchronisation : sinon OneDrive verrouille des fichiers pendant `npm install` et le premier build devient très lent.

Pour la production :

```bash
npm run build
npm start
```

## Variables d'environnement

Toutes sont dans [.env.example](.env.example).

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Fichier SQLite, `file:./musee.db` (dans `prisma/`) |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Identifiants du dashboard des logs. Démo : `admin` / `nuitinfo2026` |
| `ADMIN_SESSION_SECRET` | Clé HMAC des cookies de session admin |
| `MUSEUM_API_KEY` | Clé partagée avec le serveur MCP |
| `ANTHROPIC_API_KEY` | Facultative. Active Claude pour le croupier et la mascotte |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` par défaut |

Sans `ANTHROPIC_API_KEY`, tout fonctionne : le croupier et Chrono utilisent un moteur local (règles, base de connaissances des œuvres, profil du visiteur). Avec la clé, les réponses sont rédigées par Claude, avec bascule automatique vers un modèle de secours si le modèle principal est indisponible, et retour au moteur local en cas d'erreur.

Changez `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` et `MUSEUM_API_KEY` avant toute mise en ligne.

## Commandes

| Touche | Action |
|---|---|
| Z Q S D ou W A S D | Se déplacer (la position physique des touches est utilisée, donc AZERTY et QWERTY marchent tous les deux) |
| Flèches | Avancer, reculer, tourner |
| Souris | Regarder autour (clic dans la scène pour capturer le pointeur) |
| Maj | Courir |
| E ou Entrée, ou clic | Lire une plaque, utiliser une borne |
| P | Ouvrir le jeu Pingu de l'étage |
| C | Poser une question à Chrono |
| M | Couper ou remettre le son |
| Échap | Pause, libère la souris |
| O / N | Accepter ou refuser une téléportation proposée par un agent IA |

Sur écran tactile, des flèches de déplacement et un bouton d'action apparaissent, et on regarde autour en faisant glisser le doigt. Le bouton RESET en haut à droite renvoie au hall et efface la progression (après confirmation).

## Le parcours

| Niveau | Période | Supports |
|---|---|---|
| Rez-de-chaussée | Hall d'accueil | Crédits, logos, commandes |
| Étage 1 | 2006 – 2016 | Tableaux, sculptures, vitrines (7 œuvres) |
| Étage 2 | 2017 – 2026 | Écrans HD, bornes interactives (8 œuvres) |
| Étage 3 | 2027 – 2036 | Objets en lévitation, écrans translucides (7 œuvres) |
| Étage 4 | 2037 – 2046 | Hologrammes, champs d'énergie (7 œuvres) |
| Rooftop | Sous la Nuit étoilée | Ciel de Van Gogh animé en shader |

Les 29 œuvres ont chacune un modèle 3D et une plaque au même format. Une plaque s'ouvre en plein écran et rapporte 2 Jetons de Chronos la première fois.

L'ascenseur est à sens unique : on entre, les portes se ferment, il monte d'un étage. Une fois le Rooftop atteint, il propose un sélecteur pour aller où l'on veut. La progression est enregistrée côté serveur, on reprend la visite là où on l'avait laissée.

Une pièce cachée existe au 3e étage, derrière l'ascenseur : la Salle des Dérives, tapissée de Unes de journaux qui racontent l'envers de ces réussites. Le croupier distribue des indices pour la trouver.

## Les cinq défis

### 1. All in sur l'expérience utilisateur

Chaque étage a sa table de jeu, la Machine à Proba Chronologique. On y mise ses jetons sur trois types de défis générés pour le visiteur : un quiz sur une œuvre, une prédiction (« en quelle année… ») et une roulette des époques. Le croupier calcule des cotes personnalisées : une œuvre déjà lue donne une cote serrée, une œuvre jamais vue une grosse cote. Gagner débloque des anecdotes rares sur les œuvres ou des indices vers la salle secrète. Toute la résolution se fait côté serveur, la bonne réponse n'est jamais envoyée au navigateur avant le pari. Les jetons n'ont aucune valeur.

Code : [src/lib/server/croupier.ts](src/lib/server/croupier.ts), [src/app/api/casino/route.ts](src/app/api/casino/route.ts), [src/components/ui/modals/CasinoModal.tsx](src/components/ui/modals/CasinoModal.tsx).

### 2. Faire revenir une mascotte d'antan

Chrono, un sablier ailé dans l'esprit des assistants de bureau des années 2000, accompagne la visite. Il change d'apparence à chaque étage (esquisse, enfant, jeune adulte, cyborg, sage holographique), fait des remarques sur l'endroit où l'on se trouve et répond aux questions sur les œuvres. Un panneau de réglages permet de le masquer et de choisir la fréquence de ses interventions, et ces préférences sont gardées dans le navigateur. La bulle est annoncée aux lecteurs d'écran, tout se pilote au clavier, et les animations s'arrêtent si le système demande moins de mouvement.

Code : [src/components/mascot/](src/components/mascot/), [src/lib/mascot-brain.ts](src/lib/mascot-brain.ts), [src/app/api/mascot/route.ts](src/app/api/mascot/route.ts).

### 3. Le pingouin prend la page !

Chaque étage a une borne d'arcade. En l'ouvrant (ou avec P), une page « gazette » s'affiche et Pingu y entre. Il ne joue pas sur un canvas : il lit la position réelle des éléments du DOM avec `getBoundingClientRect` et s'en sert comme terrain. Les titres et paragraphes deviennent des plateformes, certains blocs des murs ou des échelles, les tasses de café des obstacles. Le HUD et la mascotte comptent aussi. Au bout, le poisson doré sert de clé d'étage et rapporte 5 jetons. Un bouton « Voir le scan » dessine les zones détectées.

Code : [src/components/pingu/PinguGame.tsx](src/components/pingu/PinguGame.tsx).

### 4. IA qu'à demander

Le dossier [mcp-server/](mcp-server/) contient un serveur MCP en TypeScript (stdio et HTTP) qui se branche sur Claude Desktop, Cursor ou Claude Code. Il lit l'état réel du musée et agit dessus : liste des œuvres, progression du visiteur, téléportation (validée par l'utilisateur puis par le visiteur), messages de Chrono. Les entrées sont validées par Zod, les textes libres passent par un filtre anti-injection, et l'accès est protégé par une clé API.

Installation et configuration : [mcp-server/README.md](mcp-server/README.md).

### 5. Un café, deux sucres, trois erreurs dans les logs

Les erreurs du navigateur, de la base de données, des routes API et du serveur MCP sont écrites dans la table SQLite `ErrorLog`, avec un diagnostic en français. Le dashboard http://localhost:3000/admin/logs (identifiants `admin` / `nuitinfo2026`) les filtre par période, composant et niveau, affiche piles et contexte, et propose un bouton qui déclenche trois vraies erreurs (code, SQL, API) pour la démonstration.

Détail fichier par fichier : [LOGGING_GUIDE.md](LOGGING_GUIDE.md).

## Technique

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.
- Three.js avec React Three Fiber et drei. Déplacement à la première personne écrit à la main (pointer lock, collisions contre des boîtes, gestion des portes d'ascenseur). Textures de texte générées sur canvas, ciel du Rooftop en GLSL. Aucun modèle ni texture téléchargé.
- Zustand pour l'état de la visite.
- Ambiance sonore générative en Web Audio (une tonalité par étage, réglage du volume, coupure du son).
- Prisma et SQLite : visiteurs, file de commandes MCP, journal des erreurs.
- SDK Anthropic (facultatif) et SDK MCP.

Un mode debug n'existe qu'en développement : `window.__museum` donne accès au store et à la position du joueur depuis la console.

## Arborescence

```
.
├── README.md
├── LOGGING_GUIDE.md
├── .env.example
├── package.json
├── prisma/
│   └── schema.prisma            Visitor, VisitorCommand, ErrorLog
├── public/logos/                logos FGES & EDN, Nuit de l'Info
├── mcp-server/                  serveur MCP (voir son README)
│   └── src/  index.ts · tools.ts · museum-client.ts · sanitize.ts
└── src/
    ├── app/
    │   ├── page.tsx · layout.tsx · globals.css · error.tsx · global-error.tsx
    │   ├── admin/               login/ et logs/ (dashboard protégé)
    │   └── api/
    │       ├── visitor/         état, plaques vues, récompenses, reset, commandes MCP
    │       ├── casino/          croupier
    │       ├── mascot/          questions à Chrono
    │       ├── exhibits/        catalogue
    │       ├── logs/            collecte des erreurs navigateur
    │       ├── admin/           login, logout, logs, simulate
    │       ├── mcp/             routes réservées au serveur MCP (clé API)
    │       ├── health/
    │       └── [...slug]/       404 journalisé
    ├── components/
    │   ├── museum/              scène 3D : MuseumCanvas, Player, Building, Elevator,
    │   │                        Gallery, Lobby, SecretRoom, Rooftop, Furniture, models/
    │   ├── ui/                  HUD, intro, pause, modales, bannières
    │   ├── mascot/              Chrono
    │   ├── pingu/               jeu Pingu
    │   ├── admin/               formulaire de connexion, dashboard des logs
    │   └── system/              ErrorBoundary, ErrorReporter
    ├── hooks/useMuseumSync.ts   synchronisation serveur, commandes MCP, effets d'étage
    ├── store/museum.ts          état global (Zustand)
    └── lib/
        ├── exhibits.ts · floors.ts · layout.ts · credits.ts
        ├── mascot-brain.ts · sanitize.ts · logging.ts
        ├── client/              actions, audio, API, pointeur, remontée d'erreurs
        └── server/              prisma, logger, http (withApi), auth, croupier, IA, visiteur
```

## Scripts

| Script | Effet |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run setup` | `prisma generate` puis `prisma db push` |
| `npm run typecheck` | Vérification TypeScript |
| `npm run db:studio` | Prisma Studio pour parcourir la base |

## Crédits

Équipe M1 Cyber : ROIG Reda, DUEZ Bastien, Seneschael Mattieu, LEGER Alexandre.

Université Catholique de Lille, Faculté de Gestion, Économie & Sciences (FGES), École du Numérique (EDN). La Nuit de l'Info 2026.

Les crédits sont aussi affichés dans le hall d'accueil et dans la fenêtre « Crédits » du musée. Le logo de l'Université Catholique de Lille peut être déposé dans `public/logos/uclille.png`, sinon son nom s'affiche à la place.

La Nuit étoilée est une interprétation procédurale du tableau de Vincent van Gogh (1889, domaine public). Les dates de 2027 à 2046 et les Unes de la Salle des Dérives sont de l'anticipation.
