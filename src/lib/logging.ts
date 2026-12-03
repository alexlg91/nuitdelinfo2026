/**
 * Types et diagnostic partagés (client + serveur) pour le Défi 5.
 * Aucune dépendance Node : importable depuis un composant client.
 */
export const LOG_LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const LOG_COMPONENTS = ["Frontend", "Database/SQL", "API/Server", "MCP"] as const;
export type LogComponent = (typeof LOG_COMPONENTS)[number];

interface Rule {
  test: RegExp;
  diagnostic: string;
}

const RULES: Rule[] = [
  {
    test: /no such table|does not exist in the current database|P2021/i,
    diagnostic: "Table absente : lancer `npm run db:push` pour synchroniser le schéma Prisma avec la base SQLite.",
  },
  {
    test: /P2002|Unique constraint/i,
    diagnostic: "Violation de contrainte d'unicité : un enregistrement avec cette clé existe déjà.",
  },
  {
    test: /P2025|Record to update not found|No record was found|record.*not found/i,
    diagnostic: "Enregistrement introuvable : vérifier l'identifiant transmis (visiteur, pari…).",
  },
  {
    test: /P1001|P1003|Can't reach database|SQLITE_CANTOPEN|unable to open database/i,
    diagnostic: "Base SQLite inaccessible : vérifier DATABASE_URL (.env) et les droits d'écriture sur le dossier prisma/.",
  },
  {
    test: /SQLITE_BUSY|database is locked/i,
    diagnostic: "Base verrouillée : une autre écriture est en cours (Prisma Studio ouvert ? deux serveurs lancés ?).",
  },
  {
    test: /syntax error|near ".*": syntax|P2010|Raw query failed/i,
    diagnostic: "Requête SQL brute invalide : vérifier la syntaxe et le nom des tables (voir la stack trace).",
  },
  {
    test: /Cannot read propert(y|ies) of (undefined|null)|undefined is not an object|null is not an object/i,
    diagnostic: "Accès à une propriété d'une valeur nulle/indéfinie : ajouter une garde (optional chaining `?.`) ou initialiser la donnée avant usage.",
  },
  {
    test: /is not a function/i,
    diagnostic: "Appel d'une fonction inexistante : vérifier l'import, le nom de la méthode ou le type de l'objet.",
  },
  {
    test: /is not defined|ReferenceError/i,
    diagnostic: "Variable non déclarée : vérifier les imports et la portée de la variable.",
  },
  {
    test: /ChunkLoadError|Loading chunk|dynamically imported module/i,
    diagnostic: "Échec de chargement d'un bundle JavaScript : recharger la page (déploiement récent ou cache obsolète).",
  },
  {
    test: /WebGL|context lost|CONTEXT_LOST/i,
    diagnostic: "Contexte WebGL perdu : GPU saturé ou pilote instable. Recharger la page, fermer les onglets 3D inutiles.",
  },
  {
    test: /Failed to fetch|NetworkError|fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT/i,
    diagnostic: "Service injoignable : vérifier que le site Next.js tourne (`npm run dev`) et la variable MUSEUM_API_URL du serveur MCP.",
  },
  {
    test: /ZodError|Validation échouée|Invalid input|invalid_type/i,
    diagnostic: "Données invalides : le corps de la requête ne respecte pas le schéma Zod attendu (voir le contexte).",
  },
  {
    test: /injection/i,
    diagnostic: "Tentative d'injection de prompt bloquée par la sanitization : contenu rejeté avant d'atteindre l'IA ou l'interface.",
  },
  {
    test: /Hydration|did not match/i,
    diagnostic: "Erreur d'hydratation React : le rendu serveur et le rendu client diffèrent (accès à window/localStorage pendant le rendu ?).",
  },
];

const STATUS_DIAGNOSTICS: Record<number, string> = {
  400: "Requête invalide : paramètres manquants ou mal formés.",
  401: "Authentification manquante ou invalide (clé API `x-api-key`, jeton Bearer ou cookie admin).",
  403: "Accès refusé : droits insuffisants pour cette ressource.",
  404: "Route ou ressource introuvable : vérifier l'URL appelée et l'identifiant.",
  405: "Méthode HTTP non autorisée sur cette route.",
  409: "Conflit d'état : l'action n'est pas possible dans l'état actuel (ex. pari déjà résolu).",
  413: "Charge utile trop volumineuse.",
  422: "Données sémantiquement invalides.",
  429: "Trop de requêtes : limite de débit atteinte, réessayer plus tard.",
  500: "Erreur interne non gérée : consulter la stack trace pour localiser le fichier et la ligne.",
  502: "Mauvaise passerelle : le service amont a répondu de façon invalide.",
  503: "Service indisponible : base ou dépendance hors ligne.",
};

const COMPONENT_DEFAULT: Record<LogComponent, string> = {
  Frontend: "Erreur côté navigateur : consulter la stack trace et la page concernée (champ « source »).",
  "Database/SQL": "Erreur de base de données : vérifier le schéma Prisma, la requête et l'état du fichier SQLite.",
  "API/Server": "Erreur côté serveur : consulter la route (champ « source ») et la stack trace.",
  MCP: "Erreur côté serveur MCP : vérifier la clé API partagée, la validation Zod du tool et la disponibilité de l'API du musée.",
};

/** Produit un message de diagnostic lisible à partir d'une erreur */
export function diagnose(component: LogComponent, message: string, stack?: string | null, statusCode?: number | null): string {
  const haystack = `${message}\n${stack ?? ""}`;
  for (const rule of RULES) if (rule.test.test(haystack)) return rule.diagnostic;
  if (statusCode && STATUS_DIAGNOSTICS[statusCode]) return STATUS_DIAGNOSTICS[statusCode];
  return COMPONENT_DEFAULT[component];
}
