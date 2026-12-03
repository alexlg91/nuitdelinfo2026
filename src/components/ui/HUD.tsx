"use client";
/** Interface tête haute : étage, jetons, progression, son, boutons d'action, réticule et invite d'interaction. */
import { useEffect, useState } from "react";
import { EXHIBITS } from "@/lib/exhibits";
import { FLOORS } from "@/lib/floors";
import { ambient, type AudioPrefs } from "@/lib/client/audio";
import { interact, openModal, resetVisit } from "@/lib/client/actions";
import { pointerLockSupported, unlockPointer } from "@/lib/client/pointer";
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

function FloorCard() {
  const floor = useMuseum((s) => s.floor);
  const tokens = useMuseum((s) => s.tokens);
  const viewed = useMuseum((s) => s.viewed.length);
  const online = useMuseum((s) => s.serverOnline);
  const rooftop = useMuseum((s) => s.rooftopReached);
  const inSecret = useMuseum((s) => s.inSecretRoom);
  const f = FLOORS[floor];
  const [bump, setBump] = useState(false);
  useEffect(() => {
    setBump(true);
    const t = window.setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [tokens]);

  return (
    <section className="glass pointer-events-auto rounded-2xl p-3 shadow-lg" aria-label="Position et progression" data-pingu="platform">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-14 shrink-0 place-items-center rounded-xl text-sm font-black text-black" style={{ background: f.accent }}>
          {f.short}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-base leading-tight font-bold">{inSecret ? "Salle des Dérives" : f.name}</h1>
          <p className="truncate text-xs text-white/65">{inSecret ? "Ce que le musée ne montre pas" : `${f.era} · ${f.support}`}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full bg-white/10 px-2.5 py-1 font-semibold transition-transform ${bump ? "scale-110" : ""}`} aria-live="polite">
          <span aria-hidden>⏳</span> <span className="text-[var(--color-chronos)]">{tokens}</span> Jetons de Chronos
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/80">
          <span aria-hidden>📜</span> {viewed}/{EXHIBITS.length} œuvres
        </span>
        {!online && <span className="rounded-full bg-amber-500/25 px-2.5 py-1 text-xs font-semibold text-amber-100">Hors ligne</span>}
      </div>
      <p className="mt-2 text-[11px] text-white/55">Ascenseur : {rooftop ? "accès libre à tous les étages" : "sens unique ↑ jusqu'au Rooftop"}</p>
    </section>
  );
}

export function HUD() {
  const pingu = useMuseum((s) => s.pingu);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3">
      <FloorCard />
      <nav className="glass pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 rounded-2xl p-2 shadow-lg" aria-label="Actions du musée" data-pingu="platform">
        <AudioControl compact />
        <button
          className="btn"
          onClick={() => {
            unlockPointer();
            useMuseum.getState().setPingu(!pingu);
          }}
          aria-pressed={pingu}
          title="Mode Pingu (P)"
        >
          🐧 <span className="hidden sm:inline">Pingu</span>
        </button>
        <button className="btn" onClick={() => openModal({ kind: "controls" })} title="Commandes">
          ⌨️ <span className="hidden md:inline">Commandes</span>
        </button>
        <button className="btn" onClick={() => openModal({ kind: "credits" })} title="Crédits">
          ★ <span className="hidden md:inline">Crédits</span>
        </button>
        <button
          className="btn"
          onClick={() => {
            unlockPointer();
            useMuseum.getState().setPaused(true);
          }}
          title="Menu (Échap)"
        >
          ☰ <span className="hidden sm:inline">Menu</span>
        </button>
        <ResetButton />
      </nav>
    </div>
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
            {elevator === "moving" && `L'ascenseur vous emmène vers : ${FLOORS[target].name}`}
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
