"use client";
/**
 * Remontée des erreurs navigateur vers /api/logs (Défi 5, niveau Frontend).
 * Dédoublonnage (même message en < 10 s) et plafond de 20 envois par page.
 */
import type { LogLevel } from "@/lib/logging";

type Kind = "window.onerror" | "unhandledrejection" | "react-boundary" | "next-error" | "webgl" | "manual" | "simulation";

const recent = new Map<string, number>();
let sent = 0;

/** Erreurs du navigateur sans intérêt (extensions, pointer lock refusé…) */
const IGNORED = [/pointer ?lock/i, /exited the lock/i, /ResizeObserver loop/i, /extension:\/\//i, /AbortError/i];

export function reportClientError(
  err: unknown,
  kind: Kind,
  extra?: { level?: LogLevel; source?: string; context?: Record<string, unknown> },
) {
  if (typeof window === "undefined") return;
  const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : JSON.stringify(err));
  const message = `${e.name !== "Error" ? `${e.name}: ` : ""}${e.message}`.slice(0, 1900);
  if (IGNORED.some((re) => re.test(message))) return;
  const now = Date.now();
  if ((recent.get(message) ?? 0) > now - 10_000 || sent >= 20) return;
  recent.set(message, now);
  sent += 1;

  const payload = {
    level: extra?.level ?? "error",
    message,
    stack: e.stack?.slice(0, 9000) ?? null,
    source: extra?.source ?? window.location.pathname + window.location.search,
    kind,
    context: { url: window.location.href, viewport: `${window.innerWidth}x${window.innerHeight}`, ...(extra?.context ?? {}) },
  };
  const body = JSON.stringify(payload);
  // keepalive : l'envoi survit à un rechargement de page
  fetch("/api/logs", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {
    /* le serveur est peut-être hors ligne : rien d'autre à faire côté client */
  });
}
