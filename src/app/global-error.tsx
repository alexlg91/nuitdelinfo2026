"use client";
/** Erreur dans le layout racine : dernier filet de sécurité (journalisé via /api/logs). */
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        level: "fatal",
        message: error.message || "Erreur fatale du layout racine",
        stack: error.stack?.slice(0, 9000) ?? null,
        source: typeof window !== "undefined" ? window.location.pathname : null,
        kind: "next-error",
        context: { digest: error.digest ?? null, boundary: "global-error" },
      }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#0b0d12", color: "#f3f1ec", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1>Le musée est momentanément fermé</h1>
          <p style={{ opacity: 0.7 }}>Une erreur fatale a été enregistrée. Merci de réessayer.</p>
          <button onClick={reset} style={{ padding: "8px 16px", borderRadius: 8, border: 0, background: "#d4a63c", fontWeight: 700, cursor: "pointer" }}>
            Réessayer
          </button>
        </div>
      </body>
    </html>
  );
}
