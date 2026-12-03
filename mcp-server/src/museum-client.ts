/**
 * Client HTTP vers l'API du musée (Next.js). Toutes les routes /api/mcp/* exigent
 * la clé MUSEUM_API_KEY (en-tête x-api-key) : le serveur MCP n'a aucun accès direct à la base.
 */

export const config = {
  museumUrl: (process.env.MUSEUM_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  apiKey: process.env.MUSEUM_API_KEY ?? "",
  timeoutMs: Number(process.env.MUSEUM_TIMEOUT_MS ?? 8000),
};

export class MuseumApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "MuseumApiError";
  }
}

async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${config.museumUrl}${path}`, {
      method,
      headers: { "x-api-key": config.apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (err) {
    const reason = err instanceof Error && err.name === "TimeoutError" ? "délai dépassé" : "connexion refusée";
    throw new MuseumApiError(0, `Musée injoignable sur ${config.museumUrl} (${reason}). Lancez « npm run dev » à la racine du projet.`);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new MuseumApiError(res.status, String(data.error ?? `HTTP ${res.status}`));
  return data as T;
}

export const museum = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
};

/**
 * Remonte une erreur du serveur MCP dans le journal du musée (composant « MCP », Défi 5).
 * Ne lève jamais : si le musée est hors ligne, l'erreur part sur stderr.
 */
export async function reportMcpError(err: unknown, source: string, context?: Record<string, unknown>) {
  const e = err instanceof Error ? err : new Error(String(err));
  const status = err instanceof MuseumApiError ? err.status : undefined;
  console.error(`[musee-mcp] ${source} : ${e.message}`);
  // Une erreur 0 (musée injoignable) ne peut pas être journalisée côté musée
  if (status === 0) return;
  try {
    await fetch(`${config.museumUrl}/api/mcp/logs`, {
      method: "POST",
      headers: { "x-api-key": config.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        level: status && status < 500 ? "warn" : "error",
        message: `${source} : ${e.message}`.slice(0, 1900),
        stack: e.stack?.slice(0, 7000) ?? null,
        source: `mcp-server/${source}`,
        context: { status: status ?? null, ...(context ?? {}) },
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* journal injoignable : rien d'autre à faire */
  }
}
