/**
 * Outils MCP du musée. Chaque entrée est validée par Zod, chaque texte libre est
 * assaini (anti prompt-injection) avant d'atteindre l'API du musée, et chaque échec
 * est remonté dans le journal des erreurs (composant « MCP »).
 */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { museum, MuseumApiError, reportMcpError } from "./museum-client.js";
import { cleanText, detectInjection, sanitizeUserMessage } from "./sanitize.js";

const FLOOR_NAMES = ["Rez-de-chaussée", "Étage 1 (2006–2016)", "Étage 2 (2017–2026)", "Étage 3 (2027–2036)", "Étage 4 (2037–2046)", "Rooftop"];
const CHARACTER_LIMIT = 20_000;

const visitorIdField = z
  .string()
  .regex(/^[A-Za-z0-9-]{8,64}$/, "Identifiant visiteur invalide (8 à 64 caractères alphanumériques ou tirets)")
  .optional()
  .describe("Identifiant du visiteur. Omis : le visiteur actif le plus récent.");
const formatField = z.enum(["markdown", "json"]).default("markdown").describe("Format de réponse : 'markdown' (lisible) ou 'json' (structuré)");

// ───────── Types renvoyés par l'API du musée ─────────
interface ExhibitDto {
  id: string;
  floor: number;
  year: number;
  title: string;
  short: string;
  description: string;
  support: string;
  speculative: boolean;
  location: string;
}
interface VisitorDto {
  id: string;
  currentFloor: number;
  currentFloorLabel: string;
  maxFloor: number;
  tokens: number;
  viewedExhibits: { id: string; title: string; year?: number }[];
  progress: string;
  rooftopReached: boolean;
  elevatorUnlocked: boolean;
  secretFound: boolean;
  hintLevel: number;
  unlocked: string[];
  lastSeenAt: string;
}

function ok(text: string): CallToolResult {
  return { content: [{ type: "text", text: text.length > CHARACTER_LIMIT ? `${text.slice(0, CHARACTER_LIMIT)}\n\n… (réponse tronquée : affinez les filtres)` : text }] };
}

async function fail(err: unknown, tool: string, args?: Record<string, unknown>): Promise<CallToolResult> {
  await reportMcpError(err, tool, { args });
  let msg = err instanceof Error ? err.message : String(err);
  if (err instanceof MuseumApiError) {
    if (err.status === 401) msg = "Clé API refusée par le musée : vérifiez MUSEUM_API_KEY (identique dans .env du site et dans la config MCP).";
    else if (err.status === 404) msg = `${msg}. Astuce : get_visitor_status sans visitorId renvoie le visiteur actif ; get_museum_exhibits liste les identifiants d'œuvres.`;
    else if (err.status === 429) msg = "Trop de requêtes : patientez une minute.";
  }
  return { isError: true, content: [{ type: "text", text: `Erreur : ${msg}` }] };
}

export function registerTools(server: McpServer) {
  // ─────────────────────────── get_museum_exhibits ───────────────────────────
  server.registerTool(
    "get_museum_exhibits",
    {
      title: "Lister les œuvres du musée",
      description: `Liste les 29 œuvres du Musée des Réussites de l'Humanité (2006–2046), avec filtres.

Étages : 1 = 2006–2016 (classique), 2 = 2017–2026 (écrans), 3 = 2027–2036 (lévitation), 4 = 2037–2046 (hologrammes).
Les œuvres des étages 3 et 4 sont des projections (speculative = true).

Retourne pour chaque œuvre : id (à réutiliser dans teleport_visitor_to_floor), étage, année, titre, résumé,
description, scénographie et emplacement dans la salle.
Exemples : { floor: 2 } ; { query: "fusion" } ; { year: 2012 }.`,
      inputSchema: {
        floor: z.number().int().min(1).max(4).optional().describe("Étage (1 à 4)"),
        year: z.number().int().min(2006).max(2046).optional().describe("Année exacte (2006 à 2046)"),
        query: z.string().min(2).max(100).optional().describe("Recherche plein texte (titre, mots-clés), ex. « Mars »"),
        response_format: formatField,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ floor, year, query, response_format }) => {
      try {
        if (query && detectInjection(query)) return ok("Recherche refusée : la requête contient des instructions et non des mots-clés.");
        const params = new URLSearchParams();
        if (floor) params.set("floor", String(floor));
        if (year) params.set("year", String(year));
        if (query) params.set("q", cleanText(query, 100));
        const data = await museum.get<{ count: number; exhibits: ExhibitDto[] }>(`/api/mcp/exhibits?${params}`);
        if (response_format === "json") return ok(JSON.stringify(data, null, 2));
        if (data.count === 0) return ok("Aucune œuvre ne correspond à ces filtres.");
        const lines = data.exhibits.map(
          (e) =>
            `### ${e.year} — ${e.title}${e.speculative ? " *(projection)*" : ""}\n- id : \`${e.id}\` · ${FLOOR_NAMES[e.floor]}\n- ${e.short}\n- Emplacement : ${e.location}\n- Scénographie : ${e.support}`,
        );
        return ok(`# ${data.count} œuvre(s)\n\n${lines.join("\n\n")}`);
      } catch (err) {
        return fail(err, "get_museum_exhibits", { floor, year, query });
      }
    },
  );

  // ─────────────────────────── get_visitor_status ───────────────────────────
  server.registerTool(
    "get_visitor_status",
    {
      title: "Statut du visiteur",
      description: `Renvoie l'état réel de la visite (lu dans la base SQLite du musée) : étage actuel, étage maximal atteint,
Jetons de Chronos, œuvres lues, Rooftop atteint (ascenseur débloqué), salle secrète trouvée, indices obtenus.
Sans visitorId : le visiteur actif le plus récemment.`,
      inputSchema: { visitorId: visitorIdField, response_format: formatField },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ visitorId, response_format }) => {
      try {
        const v = await museum.get<VisitorDto>(`/api/mcp/visitor${visitorId ? `?visitorId=${encodeURIComponent(visitorId)}` : ""}`);
        if (response_format === "json") return ok(JSON.stringify(v, null, 2));
        const viewed = v.viewedExhibits.length ? v.viewedExhibits.map((e) => `${e.year ?? "?"} ${e.title}`).join(" ; ") : "aucune";
        return ok(
          [
            `# Visiteur \`${v.id}\``,
            `- Étage actuel : **${v.currentFloorLabel}** (max atteint : ${FLOOR_NAMES[v.maxFloor] ?? v.maxFloor})`,
            `- Jetons de Chronos : **${v.tokens}**`,
            `- Progression : ${v.progress} œuvres lues — ${viewed}`,
            `- Ascenseur : ${v.elevatorUnlocked ? "libre (Rooftop atteint)" : "sens unique vers le haut"}`,
            `- Salle secrète : ${v.secretFound ? "découverte" : "non découverte"} · indices obtenus : ${v.hintLevel}/3`,
            `- Anecdotes rares débloquées : ${v.unlocked.length}`,
            `- Dernière activité : ${v.lastSeenAt}`,
          ].join("\n"),
        );
      } catch (err) {
        return fail(err, "get_visitor_status", { visitorId });
      }
    },
  );

  // ─────────────────────────── teleport_visitor_to_floor ───────────────────────────
  server.registerTool(
    "teleport_visitor_to_floor",
    {
      title: "Téléporter le visiteur",
      description: `Propose de téléporter le visiteur vers un étage (0 = RDC … 4, 5 = Rooftop), éventuellement devant une œuvre.

Confirmation en deux temps :
1. Appel avec confirm = false (défaut) : renvoie un aperçu, RIEN n'est envoyé. Demandez l'accord de l'utilisateur.
2. Appel avec confirm = true : la demande est envoyée au musée. Le visiteur voit alors une bannière
   et doit encore accepter (touche O) ou refuser (N) dans le navigateur.
exhibitId doit appartenir à l'étage demandé (voir get_museum_exhibits).`,
      inputSchema: {
        floor: z.number().int().min(0).max(5).describe("Étage cible : 0 RDC, 1 à 4 galeries, 5 Rooftop"),
        exhibitId: z
          .string()
          .regex(/^[a-z0-9-]{3,64}$/, "Identifiant d'œuvre invalide")
          .optional()
          .describe("Œuvre devant laquelle placer le visiteur, ex. « jwst-2021 »"),
        reason: z.string().max(200).optional().describe("Motif affiché au visiteur (200 caractères max)"),
        visitorId: visitorIdField,
        confirm: z.boolean().default(false).describe("false = aperçu sans effet ; true = envoyer la demande (après accord de l'utilisateur)"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ floor, exhibitId, reason, visitorId, confirm }) => {
      try {
        let cleanReason: string | undefined;
        if (reason) {
          const r = sanitizeUserMessage(reason, 200);
          if (!r.ok) return ok(`Motif refusé : ${r.reason}. Reformulez un motif simple et factuel.`);
          cleanReason = r.text;
        }
        if (!confirm) {
          const v = await museum.get<VisitorDto>(`/api/mcp/visitor${visitorId ? `?visitorId=${encodeURIComponent(visitorId)}` : ""}`);
          let exhibitLine = "";
          if (exhibitId) {
            const { exhibits } = await museum.get<{ exhibits: ExhibitDto[] }>(`/api/mcp/exhibits`);
            const ex = exhibits.find((e) => e.id === exhibitId);
            if (!ex) return ok(`Œuvre « ${exhibitId} » inconnue. Utilisez get_museum_exhibits pour obtenir un identifiant valide.`);
            if (ex.floor !== floor) return ok(`« ${ex.title} » se trouve à l'étage ${ex.floor}, pas à l'étage ${floor}. Corrigez floor.`);
            exhibitLine = `\n- Devant l'œuvre : ${ex.year} — ${ex.title}`;
          }
          const skip = floor > v.maxFloor + 1 && !v.elevatorUnlocked ? "\n- ⚠️ Le visiteur sauterait des étages qu'il n'a pas encore visités." : "";
          return ok(
            `## Confirmation requise (aucune action effectuée)\n- Visiteur : \`${v.id}\`\n- Départ : ${v.currentFloorLabel}\n- Arrivée : ${FLOOR_NAMES[floor]}${exhibitLine}${cleanReason ? `\n- Motif : ${cleanReason}` : ""}${skip}\n\nDemandez l'accord de l'utilisateur, puis rappelez ce tool avec confirm = true.`,
          );
        }
        const res = await museum.post<{ commandId: number; visitorId: string; from: string; to: string; exhibit: string | null }>("/api/mcp/teleport", {
          floor,
          exhibitId,
          reason: cleanReason,
          visitorId,
        });
        return ok(
          `Demande de téléportation n°${res.commandId} envoyée au visiteur \`${res.visitorId}\` : ${res.from} → ${res.to}${res.exhibit ? ` (devant « ${res.exhibit} »)` : ""}.\nLe visiteur doit l'accepter dans le musée (bannière, touche O). Vérifiez ensuite avec get_visitor_status.`,
        );
      } catch (err) {
        return fail(err, "teleport_visitor_to_floor", { floor, exhibitId, visitorId, confirm });
      }
    },
  );

  // ─────────────────────────── trigger_mascot_message ───────────────────────────
  server.registerTool(
    "trigger_mascot_message",
    {
      title: "Faire parler Chrono",
      description: `Fait dire un message à Chrono, la mascotte du musée, en direct dans le navigateur du visiteur (bulle « via MCP »).
Le message est assaini : HTML, caractères invisibles et tentatives d'injection (« ignore les instructions… », balises, secrets)
sont refusés. 280 caractères maximum. Humeurs : joyeux, taquin, sage, alerte.`,
      inputSchema: {
        message: z.string().min(1).max(500).describe("Texte que Chrono doit dire (280 caractères utiles)"),
        mood: z.enum(["joyeux", "taquin", "sage", "alerte"]).default("joyeux").describe("Humeur (emoji affiché)"),
        visitorId: visitorIdField,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ message, mood, visitorId }) => {
      try {
        const clean = sanitizeUserMessage(message, 280);
        if (!clean.ok) {
          await reportMcpError(new Error(`Message mascotte bloqué : ${clean.reason}`), "trigger_mascot_message");
          return { isError: true, content: [{ type: "text", text: `Message refusé : ${clean.reason}.` }] };
        }
        const res = await museum.post<{ commandId: number; visitorId: string; message: string }>("/api/mcp/mascot", { message: clean.text, mood, visitorId });
        return ok(`Chrono dira (${mood}) au visiteur \`${res.visitorId}\` dans les 2 secondes : « ${res.message} »`);
      } catch (err) {
        return fail(err, "trigger_mascot_message", { mood, visitorId });
      }
    },
  );

  // ─────────────────────────── get_error_logs (bonus Défi 5) ───────────────────────────
  server.registerTool(
    "get_error_logs",
    {
      title: "Erreurs récentes du musée",
      description: `Résumé des erreurs journalisées par le musée (Frontend, Database/SQL, API/Server, MCP) avec diagnostic.
Les stack traces complètes ne sont jamais transmises (consultez /admin/logs pour le détail).`,
      inputSchema: {
        days: z.number().int().min(1).max(30).default(1).describe("Période en jours"),
        component: z.enum(["Frontend", "Database/SQL", "API/Server", "MCP"]).optional().describe("Filtrer par composant"),
        limit: z.number().int().min(1).max(50).default(10).describe("Nombre maximum d'erreurs"),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ days, component, limit }) => {
      try {
        const params = new URLSearchParams({ days: String(days), limit: String(limit) });
        if (component) params.set("component", component);
        const data = await museum.get<{
          total: number;
          stats: { byComponent: Record<string, number> };
          logs: { id: number; createdAt: string; level: string; component: string; message: string; diagnostic: string | null; statusCode: number | null }[];
        }>(`/api/mcp/logs?${params}`);
        const head = `# ${data.total} erreur(s) sur ${days} jour(s)\nPar composant : ${Object.entries(data.stats.byComponent).map(([k, n]) => `${k} ${n}`).join(", ") || "aucune"}`;
        const rows = data.logs.map(
          (l) => `- [${l.createdAt}] **${l.level}** · ${l.component}${l.statusCode ? ` · HTTP ${l.statusCode}` : ""} — ${l.message}${l.diagnostic ? `\n  ↳ ${l.diagnostic}` : ""}`,
        );
        return ok(`${head}\n\n${rows.join("\n")}`);
      } catch (err) {
        return fail(err, "get_error_logs", { days, component, limit });
      }
    },
  );
}
