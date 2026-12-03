"use client";
/** Chargement client uniquement : three.js, WebGL, Web Audio et localStorage n'existent pas côté serveur. */
import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";

const MuseumApp = dynamic(() => import("@/components/ui/MuseumApp"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-[#d4a63c]" aria-hidden />
      <p className="text-sm tracking-wide text-white/70">Ouverture des portes du musée…</p>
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
