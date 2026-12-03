"use client";
/** Écran d'accueil : présentation, entrée dans le musée (geste utilisateur → audio + verrouillage souris). */
import { useState } from "react";
import { CREDITS } from "@/lib/credits";
import { EXHIBITS } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { ambient } from "@/lib/client/audio";
import { openModal, resetVisit } from "@/lib/client/actions";
import { resumeControl } from "@/lib/client/pointer";
import { useMuseum } from "@/store/museum";
import { AudioControl } from "./HUD";

function SmallLogo({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="rounded-md border border-white/20 px-2 py-1 text-[10px] text-white/70">{alt}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- logos statiques avec repli texte
  return <img src={src} alt={alt} className="h-9 w-auto rounded bg-white p-1" onError={() => setFailed(true)} />;
}

export function IntroScreen() {
  const floor = useMuseum((s) => s.floor);
  const viewed = useMuseum((s) => s.viewed.length);
  const maxFloor = useMuseum((s) => s.maxFloor);
  const returning = viewed > 0 || maxFloor > 0;

  const enter = () => {
    ambient.start();
    useMuseum.getState().setStarted(true);
    useMuseum.getState().touch();
    resumeControl();
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-black/75 via-black/55 to-black/85 p-4">
      <div className="animate-fade-in w-full max-w-3xl py-8 text-center">
        <p className="text-xs font-bold tracking-[0.3em] text-[#d4a63c] uppercase">
          {CREDITS.event} · Équipe {CREDITS.team}
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-bold sm:text-6xl">Le Musée des Réussites de l&apos;Humanité</h1>
        <p className="mt-2 font-serif text-2xl text-white/80 sm:text-3xl">2006 – 2046</p>
        <p className="mx-auto mt-5 max-w-2xl text-base text-white/80">
          Quatre étages, {EXHIBITS.length} œuvres, quarante ans de progrès : de l&apos;iPhone à la fin du vieillissement. Les supports évoluent avec les
          époques — tableaux, écrans, objets en lévitation, hologrammes — jusqu&apos;au toit, sous un ciel de Van Gogh. Chrono, votre guide, grandit
          avec vous.
        </p>

        <div className="mt-7 flex flex-col items-center gap-3">
          <button className="btn btn-accent px-8 py-4 text-lg" onClick={enter} autoFocus>
            {returning ? `Reprendre la visite · ${FLOORS[floor].name}` : "Entrer dans le musée"}
          </button>
          {returning && (
            <p className="text-sm text-white/65">
              {viewed} œuvre{viewed > 1 ? "s" : ""} lue{viewed > 1 ? "s" : ""} ·{" "}
              <button
                className="underline hover:text-white"
                onClick={() => {
                  void resetVisit().then(enter);
                }}
              >
                recommencer à zéro
              </button>
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn" onClick={() => openModal({ kind: "controls" })}>
              ⌨️ Commandes
            </button>
            <button className="btn" onClick={() => openModal({ kind: "credits" })}>
              ★ Crédits
            </button>
          </div>
          <div className="glass mt-2 flex items-center gap-3 rounded-full px-4 py-2 text-sm">
            <span className="text-white/70">Musique générative</span>
            <AudioControl compact />
          </div>
        </div>

        <div className="mt-8 grid gap-2 text-sm text-white/70 sm:grid-cols-3">
          <div className="glass rounded-xl p-3">
            <kbd className="kbd">Z</kbd> <kbd className="kbd">Q</kbd> <kbd className="kbd">S</kbd> <kbd className="kbd">D</kbd> / flèches
            <p className="mt-1">se déplacer</p>
          </div>
          <div className="glass rounded-xl p-3">
            Souris · <kbd className="kbd">E</kbd>
            <p className="mt-1">regarder · interagir</p>
          </div>
          <div className="glass rounded-xl p-3">
            <kbd className="kbd">C</kbd> Chrono · <kbd className="kbd">P</kbd> Pingu
            <p className="mt-1">
              <kbd className="kbd">Échap</kbd> menu & RESET
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {CREDITS.logos.map((l) => (
            <SmallLogo key={l.src} {...l} />
          ))}
        </div>
        <p className="mt-3 text-xs text-white/55">
          {CREDITS.members.join(" · ")} — {CREDITS.university} · FGES · École du Numérique
        </p>
      </div>
    </div>
  );
}
