"use client";
/**
 * Interface du télescope du toit : invite « E · Observer le ciel » devant l'oculaire,
 * puis masque circulaire de lunette pendant l'observation (la vue 3D zoome derrière).
 */
import { enterTelescope, exitTelescope, useTelescope } from "@/components/museum/telescope-state";
import { useMuseum } from "@/store/museum";

export function TelescopeOverlay() {
  const near = useTelescope((s) => s.near);
  const active = useTelescope((s) => s.active);
  const floor = useMuseum((s) => s.floor);
  const modal = useMuseum((s) => s.modal);
  const paused = useMuseum((s) => s.paused);
  const pingu = useMuseum((s) => s.pingu);
  const hover = useMuseum((s) => s.hover);
  if (floor !== 5 || modal || paused || pingu) return null;

  if (active)
    return (
      <div className="animate-fade-in pointer-events-none absolute inset-0 z-20 overflow-hidden" role="status" aria-label="Observation au télescope">
        {/* Oculaire : disque transparent, tout le reste noirci */}
        <div
          className="absolute top-1/2 left-1/2 aspect-square w-[min(84vh,84vw)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ boxShadow: "0 0 0 200vmax rgba(2,3,8,0.97), inset 0 0 70px 28px rgba(0,0,0,0.85)" }}
        >
          <div className="absolute inset-x-[12%] top-1/2 h-px bg-white/15" />
          <div className="absolute inset-y-[12%] left-1/2 w-px bg-white/15" />
          <div className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
        </div>
        <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-2 px-4">
          <p className="glass rounded-full px-4 py-2 text-sm">
            Souris : balayer le ciel · <kbd className="kbd">E</kbd> ou <kbd className="kbd">Échap</kbd> : quitter le télescope
          </p>
          <button className="btn pointer-events-auto px-3 py-2" onClick={exitTelescope} aria-label="Quitter le télescope">
            ✕
          </button>
        </div>
      </div>
    );

  if (!near || hover) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex justify-center px-4 sm:bottom-10">
      <button className="glass animate-fade-in pointer-events-auto rounded-full px-4 py-2 text-sm" onClick={enterTelescope}>
        <kbd className="kbd mr-2">E</kbd>
        Observer le ciel au télescope
      </button>
    </div>
  );
}
