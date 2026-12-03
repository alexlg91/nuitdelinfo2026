"use client";
/** Page d'erreur de segment (Next.js) — l'erreur est journalisée comme « Frontend ». */
import { useEffect } from "react";
import { reportClientError } from "@/lib/client/report";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error, "next-error", { context: { digest: error.digest } });
  }, [error]);

  return (
    <main className="flex min-h-full items-center justify-center p-6">
      <div className="glass max-w-lg rounded-2xl p-6 text-center" role="alert">
        <h1 className="text-xl font-bold">Le musée a trébuché</h1>
        <p className="mt-2 text-sm text-white/70">
          Une erreur est survenue ({error.message}). Elle a été enregistrée dans le journal des erreurs.
        </p>
        <button className="btn btn-accent mt-4" onClick={reset}>
          Réessayer
        </button>
      </div>
    </main>
  );
}
