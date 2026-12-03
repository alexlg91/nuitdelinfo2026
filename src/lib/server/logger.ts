/**
 * Logger centralisé — Défi 5 « Un café, deux sucres, trois erreurs dans les logs ».
 *
 * Toutes les sources (Frontend, Database/SQL, API/Server, MCP) passent par
 * `logEvent()`, qui :
 *   1. calcule un diagnostic lisible si aucun n'est fourni ;
 *   2. écrit l'entrée dans la table SQLite `ErrorLog` via le client Prisma brut ;
 *   3. en cas d'échec de la base, se replie sur `logs/fallback-errors.log` (JSONL)
 *      pour ne jamais perdre une erreur.
 */
import { promises as fs } from "fs";
import path from "path";
import { diagnose, type LogComponent, type LogLevel } from "@/lib/logging";
import { prismaBase } from "./prisma-base";

export type { LogComponent, LogLevel };

export interface LogInput {
  level: LogLevel;
  component: LogComponent;
  message: string;
  stack?: string | null;
  diagnostic?: string | null;
  source?: string | null;
  statusCode?: number | null;
  context?: Record<string, unknown> | null;
}

const FALLBACK_FILE = path.join(process.cwd(), "logs", "fallback-errors.log");

function clip(s: string | null | undefined, max: number): string | null {
  if (s == null) return null;
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

function safeJson(value: unknown): string | null {
  try {
    return clip(JSON.stringify(value), 4000);
  } catch {
    return null;
  }
}

async function writeFallback(entry: object, reason: unknown) {
  try {
    await fs.mkdir(path.dirname(FALLBACK_FILE), { recursive: true });
    await fs.appendFile(
      FALLBACK_FILE,
      `${JSON.stringify({ ...entry, createdAt: new Date().toISOString(), fallbackReason: String(reason) })}\n`,
      "utf8",
    );
  } catch (fileErr) {
    console.error("[logger] Impossible d'écrire le log de secours :", fileErr);
  }
}

/** Enregistre un événement. Ne lève jamais d'exception. Retourne l'id créé. */
export async function logEvent(input: LogInput): Promise<number | null> {
  const message = clip(input.message, 1000) ?? "(message vide)";
  const data = {
    level: input.level,
    component: input.component,
    message,
    stack: clip(input.stack, 8000),
    diagnostic: clip(input.diagnostic ?? diagnose(input.component, message, input.stack, input.statusCode), 600),
    source: clip(input.source, 300),
    statusCode: input.statusCode ?? null,
    context: input.context ? safeJson(input.context) : null,
  };

  const tag = `[${data.level.toUpperCase()}][${data.component}]`;
  if (data.level === "error" || data.level === "fatal") console.error(tag, data.message);
  else if (data.level === "warn") console.warn(tag, data.message);

  try {
    const row = await prismaBase.errorLog.create({ data, select: { id: true } });
    return row.id;
  } catch (dbErr) {
    await writeFallback(data, dbErr);
    return null;
  }
}

/** Raccourci : journalise une exception attrapée */
export function logError(component: LogComponent, err: unknown, extra?: Omit<LogInput, "level" | "component" | "message" | "stack">) {
  const e = err instanceof Error ? err : new Error(String(err));
  return logEvent({ level: "error", component, message: e.message, stack: e.stack, ...extra });
}
