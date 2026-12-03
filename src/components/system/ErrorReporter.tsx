"use client";
/**
 * Défi 5 — niveau Frontend : capture globale des erreurs JavaScript non gérées
 * (window.onerror) et des promesses rejetées, envoyées à /api/logs.
 */
import { useEffect } from "react";
import { reportClientError } from "@/lib/client/report";

export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      // Erreurs de chargement de ressources (img, script) : pas d'objet Error
      const err = e.error ?? new Error(e.message || "Erreur de script inconnue");
      reportClientError(err, "window.onerror", { source: e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : undefined });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      reportClientError(e.reason ?? new Error("Promesse rejetée sans raison"), "unhandledrejection");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
