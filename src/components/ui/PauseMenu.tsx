"use client";
/** Menu Échap : reprendre, commandes, crédits, Pingu, RESET, son, accès au journal des erreurs. */
import { openModal } from "@/lib/client/actions";
import { pointerLockSupported, resumeControl } from "@/lib/client/pointer";
import { FLOORS } from "@/lib/floors";
import { useMuseum } from "@/store/museum";
import { AudioControl, ResetButton } from "./HUD";
import { Modal } from "./Modal";

export function PauseMenu() {
  const floor = useMuseum((s) => s.floor);
  const resume = () => {
    useMuseum.getState().setPaused(false);
    if (pointerLockSupported()) resumeControl();
  };
  return (
    <Modal kicker={`${FLOORS[floor].name} · ${FLOORS[floor].era}`} title="Pause" onClose={resume}>
      <div className="grid gap-2">
        <button className="btn btn-accent py-3 text-base" onClick={resume} data-autofocus>
          ▶ Reprendre la visite
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn py-2.5" onClick={() => openModal({ kind: "controls" })}>
            ⌨️ Commandes
          </button>
          <button className="btn py-2.5" onClick={() => openModal({ kind: "credits" })}>
            ★ Crédits
          </button>
          <button
            className="btn py-2.5"
            onClick={() => {
              const s = useMuseum.getState();
              s.setPaused(false);
              s.setPingu(true);
            }}
          >
            🐧 Mode Pingu
          </button>
          <a className="btn py-2.5" href="/admin/logs" target="_blank" rel="noreferrer">
            🧾 Journal des erreurs
          </a>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
          <span className="text-sm text-white/75">Musique d&apos;ambiance</span>
          <AudioControl />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/20 p-3">
          <span className="text-sm text-white/75">Recommencer depuis le hall (jetons et progression effacés)</span>
          <ResetButton />
        </div>
      </div>
    </Modal>
  );
}
