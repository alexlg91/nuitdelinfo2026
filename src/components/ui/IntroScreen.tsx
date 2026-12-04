"use client";
/**
 * Écran d'accueil : logo, présentation sans rien dévoiler des étages, entrée dans le musée
 * (geste utilisateur → audio + verrouillage souris). Les crédits ne sont pas ici :
 * uniquement dans le menu Échap et à la fin du parcours.
 */
import { CREDITS } from "@/lib/credits";
import { FLOORS } from "@/lib/floors";
import { ambient } from "@/lib/client/audio";
import { openModal, resetVisit } from "@/lib/client/actions";
import { resumeControl } from "@/lib/client/pointer";
import { useMuseum } from "@/store/museum";
import { AudioControl } from "./HUD";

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
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-black/80 via-black/60 to-black/90 p-4">
      <div className="animate-fade-in w-full max-w-3xl py-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src={CREDITS.logo.onDark} alt="" aria-hidden className="mx-auto h-auto w-[min(250px,52vw)] drop-shadow-[0_10px_40px_rgba(0,0,0,0.6)]" />
        <h1 className="sr-only">{CREDITS.name}</h1>
        <p className="mt-1 font-serif text-xl text-white/80 sm:text-2xl">2006 – 2046</p>
        <p className="mx-auto mt-4 max-w-2xl text-base text-white/80">
          Quatre étages, quarante ans de progrès. Chaque étage couvre une décennie, et la façon d&apos;exposer change avec elle. Chrono, votre guide,
          grandit avec vous. Le reste, c&apos;est à vous de le découvrir.
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          <button className="btn btn-accent px-8 py-4 text-lg" onClick={enter} autoFocus>
            {returning ? `Reprendre la visite · ${FLOORS[floor].name}` : "Entrer au Panthéon"}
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
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button className="btn" onClick={() => openModal({ kind: "controls" })}>
              ⌨️ Commandes
            </button>
            <div className="glass flex items-center gap-3 rounded-full px-4 py-2 text-sm">
              <span className="text-white/70">Musique</span>
              <AudioControl compact />
            </div>
          </div>
        </div>

        <div className="mt-7 grid gap-2 text-sm text-white/70 sm:grid-cols-3">
          <div className="glass rounded-xl p-3">
            <kbd className="kbd">Z</kbd> <kbd className="kbd">Q</kbd> <kbd className="kbd">S</kbd> <kbd className="kbd">D</kbd> · <kbd className="kbd">Espace</kbd>
            <p className="mt-1">se déplacer · sauter</p>
          </div>
          <div className="glass rounded-xl p-3">
            Souris · <kbd className="kbd">E</kbd>
            <p className="mt-1">regarder · interagir</p>
          </div>
          <div className="glass rounded-xl p-3">
            <kbd className="kbd">C</kbd> Chrono · <kbd className="kbd">Échap</kbd>
            <p className="mt-1">guide · menu & réglages</p>
          </div>
        </div>
      </div>
    </div>
  );
}
