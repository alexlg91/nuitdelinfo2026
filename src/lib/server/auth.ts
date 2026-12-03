/**
 * Authentification :
 *  - session admin du dashboard /admin/logs (cookie signé HMAC-SHA256, httpOnly) ;
 *  - clé API partagée avec le serveur MCP (header `x-api-key` ou `Authorization: Bearer`).
 */
import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { HttpError } from "./http";

export const ADMIN_COOKIE = "musee_admin";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function secret(): string {
  return process.env.ADMIN_SESSION_SECRET || "dev-only-secret-change-me";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** Comparaison à temps constant de deux chaînes de longueurs quelconques */
export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkAdminCredentials(user: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USER || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "nuitinfo2026";
  // Les deux comparaisons sont toujours évaluées (pas de court-circuit)
  const okUser = safeEqual(user, expectedUser);
  const okPass = safeEqual(password, expectedPass);
  return okUser && okPass;
}

export function createSessionToken(user: string): { token: string; maxAge: number } {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ u: user, exp })).toString("base64url");
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_TTL_MS / 1000 };
}

export function verifySessionToken(token: string | undefined | null): { user: string } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { u: string; exp: number };
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { user: data.u };
  } catch {
    return null;
  }
}

/** Session admin depuis un composant serveur */
export async function getAdminSession() {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
}

/** Session admin depuis une route API (lève 401 sinon) */
export function requireAdmin(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get(ADMIN_COOKIE)?.value);
  if (!session) throw new HttpError(401, "Session administrateur requise");
  return session;
}

/** Vérifie la clé API du serveur MCP (lève 401 sinon) */
export function requireApiKey(req: NextRequest) {
  const expected = process.env.MUSEUM_API_KEY;
  if (!expected) throw new HttpError(503, "MUSEUM_API_KEY non configurée côté serveur");
  const header = req.headers.get("x-api-key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!header || !safeEqual(header, expected)) throw new HttpError(401, "Clé API invalide ou absente");
}
