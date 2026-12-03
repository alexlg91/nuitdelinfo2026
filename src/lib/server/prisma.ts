/**
 * Client Prisma (SQLite) — Défi 5, niveau « Base de données & requêtes SQL ».
 *
 * - `prismaBase` : client brut, utilisé UNIQUEMENT par le logger (évite toute
 *   récursion si l'écriture d'un log échoue).
 * - `prisma`     : client étendu. Chaque opération (modèles ET requêtes brutes
 *   $queryRaw / $executeRaw) passe par `$allOperations` : en cas d'erreur, elle
 *   est enregistrée dans la table ErrorLog avec le composant « Database/SQL »,
 *   puis relancée pour que l'appelant la gère.
 */
import { Prisma, type PrismaClient } from "@prisma/client";
import { logEvent } from "./logger";
import { prismaBase } from "./prisma-base";

export { prismaBase };

const globalForPrisma = globalThis as unknown as {
  __prismaExt?: ReturnType<typeof createExtended>;
};

function prismaErrorCode(err: unknown): string | undefined {
  if (err instanceof Prisma.PrismaClientKnownRequestError) return err.code;
  if (err instanceof Prisma.PrismaClientInitializationError) return err.errorCode;
  return undefined;
}

/** Résumé sûr des arguments (pas de dump complet, pas de secrets) */
function summarizeArgs(args: unknown): string {
  try {
    const json = JSON.stringify(args, (_k, v) => (typeof v === "bigint" ? String(v) : v));
    return json.length > 600 ? `${json.slice(0, 600)}…` : json;
  } catch {
    return "[arguments non sérialisables]";
  }
}

function createExtended(base: PrismaClient) {
  return base.$extends({
    name: "sql-error-logger",
    query: {
      async $allOperations({ model, operation, args, query }) {
        const started = performance.now();
        try {
          return await query(args);
        } catch (err) {
          const e = err instanceof Error ? err : new Error(String(err));
          const code = prismaErrorCode(err);
          const target = model ? `${model}.${operation}` : operation;
          await logEvent({
            level: "error",
            component: "Database/SQL",
            message: `Échec SQL sur ${target}${code ? ` [${code}]` : ""} — ${e.message.split("\n").filter(Boolean).slice(-1)[0] ?? e.message}`,
            stack: e.stack,
            source: target,
            context: {
              prismaCode: code,
              model: model ?? null,
              operation,
              durationMs: Math.round(performance.now() - started),
              args: summarizeArgs(args),
            },
          });
          throw err;
        }
      },
    },
  });
}

export const prisma = globalForPrisma.__prismaExt ?? createExtended(prismaBase);

if (process.env.NODE_ENV !== "production") globalForPrisma.__prismaExt = prisma;
