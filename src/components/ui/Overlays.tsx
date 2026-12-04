"use client";
/** Couches d'interface : notifications, fondu entre étages, demande de téléportation MCP, commandes tactiles. */
import { useEffect, useState } from "react";
import { FLOORS } from "@/lib/floors";
import { getExhibit } from "@/lib/exhibits";
import { interact, teleportTo } from "@/lib/client/actions";
import { useMuseum } from "@/store/museum";
import { virtualInput } from "@/components/museum/player-state";

const TONE_CLASS = {
  info: "border-white/15",
  success: "border-emerald-400/50",
  warn: "border-amber-400/60",
  ai: "border-violet-400/60",
} as const;

export function Toasts() {
  const toasts = useMuseum((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`glass animate-fade-in pointer-events-auto max-w-md rounded-xl border px-4 py-2 text-sm shadow-lg ${TONE_CLASS[t.tone]}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function FadeOverlay() {
  const transition = useMuseum((s) => s.transition);
  if (transition === 0) return null;
  return <div key={transition} className="fade-overlay pointer-events-none absolute inset-0 z-10 bg-black" aria-hidden />;
}

/** Téléportation demandée par un agent IA : le visiteur garde la main (accepter / refuser). */
export function TeleportBanner() {
  const pending = useMuseum((s) => s.pendingTeleport);

  useEffect(() => {
    if (!pending) return;
    const expire = window.setTimeout(() => useMuseum.getState().setPendingTeleport(null), 60_000);
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const k = e.key.toLowerCase();
      if (k === "o") accept();
      else if (k === "n") refuse();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(expire);
      window.removeEventListener("keydown", onKey);
    };
  }, [pending]);

  if (!pending) return null;
  const ex = pending.exhibitId ? getExhibit(pending.exhibitId) : undefined;

  function accept() {
    const p = useMuseum.getState().pendingTeleport;
    if (!p) return;
    useMuseum.getState().setPendingTeleport(null);
    teleportTo(p.floor, p.exhibitId);
  }
  function refuse() {
    useMuseum.getState().setPendingTeleport(null);
    useMuseum.getState().toast("Téléportation refusée. L'agent IA a été poliment éconduit.", "info");
  }

  return (
    <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-3">
      <div className="glass animate-pop max-w-lg rounded-2xl border-violet-400/60 p-4 shadow-2xl" role="alertdialog" aria-label="Demande de téléportation">
        <p className="text-xs font-bold tracking-widest text-violet-200 uppercase">🤖 Agent IA · serveur MCP</p>
        <p className="mt-1 text-sm">
          Téléportation proposée vers <strong>{FLOORS[pending.floor].name}</strong>
          {ex ? (
            <>
              {" "}
              devant <strong>« {ex.title} »</strong>
            </>
          ) : null}
          .
        </p>
        {pending.reason && <p className="mt-1 text-xs text-white/65">Motif : {pending.reason}</p>}
        <div className="mt-3 flex gap-2">
          <button className="btn btn-accent" onClick={accept}>
            Accepter <kbd className="kbd">O</kbd>
          </button>
          <button className="btn" onClick={refuse}>
            Refuser <kbd className="kbd">N</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Pavé directionnel pour écrans tactiles */
export function TouchControls() {
  const [coarse, setCoarse] = useState(false);
  const hover = useMuseum((s) => s.hover);
  useEffect(() => setCoarse(matchMedia("(pointer: coarse)").matches), []);
  if (!coarse) return null;

  const bind = (axis: keyof typeof virtualInput, value: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      virtualInput[axis] = value;
    },
    onPointerUp: () => (virtualInput[axis] = 0),
    onPointerCancel: () => (virtualInput[axis] = 0),
    onPointerLeave: () => (virtualInput[axis] = 0),
  });
  const pad = "grid h-14 w-14 place-items-center rounded-2xl bg-black/45 text-xl text-white select-none active:bg-white/20";

  return (
    <>
      <div className="fixed bottom-4 left-4 z-20 grid grid-cols-3 gap-1.5" aria-label="Commandes tactiles">
        <span />
        <button className={pad} aria-label="Avancer" {...bind("forward", 1)}>
          ▲
        </button>
        <span />
        <button className={pad} aria-label="Tourner à gauche" {...bind("turn", 1)}>
          ⟲
        </button>
        <button className={pad} aria-label="Reculer" {...bind("forward", -1)}>
          ▼
        </button>
        <button className={pad} aria-label="Tourner à droite" {...bind("turn", -1)}>
          ⟳
        </button>
      </div>
      <button className="fixed right-4 bottom-36 z-20 grid h-16 w-16 place-items-center rounded-full bg-[var(--accent)] text-lg font-black text-black disabled:opacity-40" disabled={!hover} onClick={() => interact(hover)} aria-label="Interagir">
        E
      </button>
      {/* Pas de touche Échap sur écran tactile : accès au menu pause */}
      <button className="fixed right-4 bottom-56 z-20 grid h-12 w-12 place-items-center rounded-full bg-black/45 text-lg text-white" onClick={() => useMuseum.getState().setPaused(true)} aria-label="Menu">
        ☰
      </button>
    </>
  );
}
