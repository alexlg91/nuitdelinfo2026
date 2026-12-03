"use client";
/** Sélecteur d'étage, disponible une fois le Rooftop atteint. */
import { FLOOR_IDS, FLOORS, type FloorId } from "@/lib/floors";
import { exhibitsOnFloor } from "@/lib/exhibits";
import { rideElevator } from "@/lib/client/actions";
import { useMuseum } from "@/store/museum";
import { Modal } from "../Modal";

export function ElevatorModal({ onClose }: { onClose: () => void }) {
  const floor = useMuseum((s) => s.floor);
  const viewed = useMuseum((s) => s.viewed);

  const go = (target: FloorId) => {
    onClose();
    rideElevator(target);
  };

  return (
    <Modal kicker="Ascenseur — accès libre" title="Quel étage souhaitez-vous visiter ?" onClose={onClose}>
      <ol className="grid gap-2" aria-label="Étages">
        {[...FLOOR_IDS].reverse().map((id) => {
          const f = FLOORS[id];
          const list = exhibitsOnFloor(id);
          const seen = list.filter((e) => viewed.includes(e.id)).length;
          const current = id === floor;
          return (
            <li key={id}>
              <button
                className="btn w-full justify-start gap-4 py-3 text-left"
                disabled={current}
                onClick={() => go(id)}
                aria-current={current ? "true" : undefined}
              >
                <span className="grid h-10 w-14 shrink-0 place-items-center rounded-lg text-sm font-black text-black" style={{ background: f.accent }}>
                  {f.short}
                </span>
                <span className="flex-1">
                  <span className="block font-bold">
                    {f.name} <span className="font-normal text-white/60">· {f.era}</span>
                  </span>
                  <span className="block text-xs font-normal text-white/60">{f.support}</span>
                </span>
                <span className="text-xs font-normal text-white/60">{current ? "Vous êtes ici" : list.length ? `${seen}/${list.length} lues` : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}
