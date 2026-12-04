"use client";
/** Chargement client uniquement : three.js, WebGL, Web Audio et localStorage n'existent pas côté serveur. */
import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";

const MuseumApp = dynamic(() => import("@/components/ui/MuseumApp"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 p-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- logo statique, affiché avant le chargement de l'application */}
      <img src="/logos/pantheon-du-progres-clair.png" alt="Le Panthéon du Progrès" className="h-auto w-[min(260px,60vw)] animate-pulse" />
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#d4a63c]" aria-hidden />
      <p className="text-sm tracking-wide text-white/70">Ouverture des portes du Panthéon…</p>
    </div>
  ),
});

export default function MuseumLoader() {
  return (
    <ErrorBoundary scope="MuseumApp">
      <MuseumApp />
    </ErrorBoundary>
  );
}
