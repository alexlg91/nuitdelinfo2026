"use client";
/**
 * Éléments d'interface en jeu, volontairement épurés : réticule, invite d'interaction,
 * état de l'ascenseur. Les informations (étage, jetons, progression, son) sont dans le menu pause.
 */
import { useEffect, useState } from "react";
import { FLOORS } from "@/lib/floors";
import { ambient, type AudioPrefs } from "@/lib/client/audio";
import { interact, resetVisit } from "@/lib/client/actions";
import { pointerLockSupported } from "@/lib/client/pointer";
import { useMuseum } from "@/store/museum";

export function useAudioPrefs(): AudioPrefs {
  const [prefs, setPrefs] = useState<AudioPrefs>(() => ambient.getPrefs());
  useEffect(() => {
    const unsub = ambient.subscribe((p) => setPrefs({ ...p }));
    return () => {
      unsub();
    };
  }, []);
  return prefs;
}

export function AudioControl({ compact = false }: { compact?: boolean }) {
  const prefs = useAudioPrefs();
  const icon = prefs.muted || prefs.volume === 0 ? "🔇" : prefs.volume < 0.4 ? "🔈" : "🔊";
  return (
    <div className="flex items-center gap-2" data-pingu="platform">
      <button
        className="btn px-2.5"
        onClick={() => {
          ambient.start();
          ambient.setMuted(!prefs.muted);
        }}
        aria-pressed={prefs.muted}
        aria-label={prefs.muted ? "Réactiver le son" : "Couper le son"}
        title="Son (M)"
      >
        <span aria-hidden>{icon}</span>
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={prefs.volume}
        onChange={(e) => {
          ambient.start();
          ambient.setVolume(Number(e.target.value));
          if (prefs.muted) ambient.setMuted(false);
        }}
        className={`${compact ? "w-20" : "w-28"} accent-[var(--accent)]`}
        aria-label="Volume de la musique d'ambiance"
        aria-valuetext={`${Math.round(prefs.volume * 100)} %`}
      />
    </div>
  );
}

export function ResetButton({ className = "" }: { className?: string }) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(false), 5000);
    return () => clearTimeout(t);
  }, [confirm]);
  return confirm ? (
    <span className={`flex items-center gap-1 ${className}`} role="group" aria-label="Confirmer la réinitialisation">
      <button
        className="btn btn-danger"
        onClick={() => {
          setConfirm(false);
          void resetVisit();
        }}
        autoFocus
      >
        Tout effacer ?
      </button>
      <button className="btn" onClick={() => setConfirm(false)}>
        Annuler
      </button>
    </span>
  ) : (
    <button className={`btn btn-danger ${className}`} onClick={() => setConfirm(true)} title="Recommencer la visite depuis le hall">
      ⟲ RESET
    </button>
  );
}

/** Réticule, invite « E — … » et aide au verrouillage de la souris */
export function CenterOverlay() {
  const hover = useMuseum((s) => s.hover);
  const locked = useMuseum((s) => s.locked);
  const paused = useMuseum((s) => s.paused);
  const modal = useMuseum((s) => s.modal);
  const pingu = useMuseum((s) => s.pingu);
  const elevator = useMuseum((s) => s.elevator.phase);
  const target = useMuseum((s) => s.elevator.target);
  // Étage jamais visité : on ne dévoile pas sa destination pendant le trajet (surprise)
  const knownTarget = useMuseum((s) => s.elevator.target <= s.maxFloor);
  const [canLock, setCanLock] = useState(false);
  useEffect(() => setCanLock(pointerLockSupported()), []);
  if (modal || pingu) return null;

  return (
    <>
      {(locked || !canLock) && <div className={`crosshair ${hover ? "active" : ""}`} aria-hidden />}
      <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex flex-col items-center gap-2 px-4 text-center sm:bottom-10">
        {elevator !== "idle" && (
          <div className="glass animate-fade-in rounded-full px-4 py-2 text-sm font-semibold" role="status">
            {elevator === "closing" && "Fermeture des portes…"}
            {elevator === "moving" && (knownTarget ? `L'ascenseur vous emmène vers : ${FLOORS[target].name}` : "L'ascenseur monte…")}
            {elevator === "opening" && `${FLOORS[target].name} — ${FLOORS[target].era}`}
          </div>
        )}
        {hover && (
          <button
            className="glass animate-fade-in pointer-events-auto rounded-full px-4 py-2 text-sm"
            onClick={() => interact(hover)}
            aria-label={hover.label}
          >
            <kbd className="kbd mr-2">E</kbd>
            {hover.label}
          </button>
        )}
        {!locked && !paused && canLock && !hover && (
          <div className="rounded-full bg-black/45 px-4 py-1.5 text-xs text-white/80">Cliquez sur la vue pour regarder avec la souris · ZQSD / flèches pour marcher</div>
        )}
      </div>
    </>
  );
}
