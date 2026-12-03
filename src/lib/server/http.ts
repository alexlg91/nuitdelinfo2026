/**
 * Middleware de route API — Défi 5, niveau « Serveur Web & API ».
 *
 * `withApi()` enveloppe chaque handler de route :
 *   - toute `HttpError` levée devient une réponse JSON + un log `warn` (4xx) ou `error` (5xx) ;
 *   - toute exception inattendue devient une 500 + un log `error` avec stack trace ;
 *   - toute réponse retournée avec un statut >= 400 est aussi journalisée.
 */
import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";
import { logEvent, type LogComponent } from "./logger";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

interface WithApiOptions {
  /** Statuts 4xx à ne pas journaliser (ex. 429 du collecteur de logs) */
  quiet?: number[];
}

export function withApi<C = unknown>(
  component: LogComponent,
  handler: (req: NextRequest, ctx: C) => Promise<Response>,
  options: WithApiOptions = {},
) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    const source = `${req.method} ${req.nextUrl.pathname}`;
    const query = Object.fromEntries(req.nextUrl.searchParams.entries());
    try {
      const res = await handler(req, ctx);
      if (res.status >= 400 && !options.quiet?.includes(res.status)) {
        await logEvent({
          level: res.status >= 500 ? "error" : "warn",
          component,
          message: `HTTP ${res.status} sur ${source}`,
          source,
          statusCode: res.status,
          context: { query },
        });
      }
      return res;
    } catch (err) {
      if (err instanceof HttpError) {
        if (!options.quiet?.includes(err.status)) {
          await logEvent({
            level: err.status >= 500 ? "error" : "warn",
            component,
            message: `HTTP ${err.status} — ${err.message}`,
            source,
            statusCode: err.status,
            stack: err.status >= 500 ? err.stack : null,
            context: { query, details: err.details ?? null },
          });
        }
        return NextResponse.json({ error: err.message, details: err.details ?? undefined }, { status: err.status });
      }
      const e = err instanceof Error ? err : new Error(String(err));
      const logId = await logEvent({
        level: "error",
        component,
        message: `HTTP 500 — ${e.message}`,
        stack: e.stack,
        source,
        statusCode: 500,
        context: { query },
      });
      return NextResponse.json({ error: "Erreur interne du serveur", logId }, { status: 500 });
    }
  };
}

/** Lit et valide le corps JSON d'une requête avec un schéma Zod */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>, maxBytes = 16_000): Promise<T> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) throw new HttpError(413, "Corps de requête trop volumineux");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Corps JSON invalide ou absent");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(
      400,
      "Validation échouée",
      parsed.error.issues.map((i) => `${i.path.join(".") || "(racine)"} : ${i.message}`),
    );
  }
  return parsed.data;
}

/** Valide des paramètres d'URL avec un schéma Zod */
export function readQuery<T>(req: NextRequest, schema: ZodType<T>): T {
  const parsed = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams.entries()));
  if (!parsed.success) {
    throw new HttpError(
      400,
      "Paramètres invalides",
      parsed.error.issues.map((i) => `${i.path.join(".")} : ${i.message}`),
    );
  }
  return parsed.data;
}

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
