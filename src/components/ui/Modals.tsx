"use client";
/** Routeur des modales du musée */
import { useMuseum } from "@/store/museum";
import { CasinoModal } from "./modals/CasinoModal";
import { ControlsModal } from "./modals/ControlsModal";
import { CreditsModal } from "./modals/CreditsModal";
import { ElevatorModal } from "./modals/ElevatorModal";
import { PlaqueModal } from "./modals/PlaqueModal";

export function Modals() {
  const modal = useMuseum((s) => s.modal);
  const close = () => useMuseum.getState().setModal(null);
  if (!modal) return null;
  switch (modal.kind) {
    case "plaque":
      return <PlaqueModal key={modal.id} id={modal.id} onClose={close} />;
    case "casino":
      return <CasinoModal onClose={close} />;
    case "elevator":
      return <ElevatorModal onClose={close} />;
    case "credits":
      return <CreditsModal onClose={close} />;
    case "controls":
      return <ControlsModal onClose={close} />;
  }
}
