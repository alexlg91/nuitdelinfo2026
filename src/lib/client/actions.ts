"use client";
/**
 * Actions de jeu partagées entre la scène 3D, le HUD et les commandes MCP :
 * interactions, trajets d'ascenseur, téléportation vers une œuvre.
 */
import type { FloorId } from "@/lib/floors";
import { getExhibit } from "@/lib/exhibits";
import { exhibitSlot } from "@/lib/layout";
import { useMuseum, type Hover, type ServerVisitorState } from "@/store/museum";
import { player } from "@/components/museum/player-state";
import { apiPost } from "./api";
import { ambient } from "./audio";
import { unlockPointer } from "./pointer";

const CLOSE_MS = 1300;
const RIDE_MS = 2600;
const OPEN_MS = 1300;

let riding = false;

/** Ferme les portes, monte (ou descend), puis ouvre à l'étage cible. */
export function rideElevator(target: FloorId) {
  const st = useMuseum.getState();
  if (riding || st.elevator.phase !== "idle") return false;
  if (target === st.floor) return false;
  riding = true;
  st.setElevator("closing", target);
  ambient.click();
  window.setTimeout(() => {
    useMuseum.getState().setElevator("moving", target);
    ambient.hum(RIDE_MS / 1000);
    window.setTimeout(() => {
      // On garde la position exacte dans la cabine : les portes s'ouvrent sur le nouvel étage
      useMuseum.getState().arriveAt(target, { x: player.x, z: player.z, yaw: player.yaw });
      useMuseum.getState().setElevator("opening", target);
      ambient.ding();
      window.setTimeout(() => {
        useMuseum.getState().setElevator("idle", target);
        riding = false;
      }, OPEN_MS);
    }, RIDE_MS);
  }, CLOSE_MS);
  return true;
}

export function isRiding() {
  return riding;
}

/** Ouvre une modale en libérant la souris */
export function openModal(modal: NonNullable<ReturnType<typeof useMuseum.getState>["modal"]>) {
  unlockPointer();
  useMuseum.getState().setModal(modal);
}

/** Interaction avec l'objet visé (touche E, clic, ou bouton du HUD) */
export function interact(h: Hover | null) {
  if (!h) return;
  const st = useMuseum.getState();
  ambient.click();
  switch (h.kind) {
    case "plaque":
      if (h.id) openModal({ kind: "plaque", id: h.id });
      break;
    case "casino":
      openModal({ kind: "casino" });
      break;
    case "credits":
      openModal({ kind: "credits" });
      break;
    case "controls":
      openModal({ kind: "controls" });
      break;
    case "arcade":
      unlockPointer();
      st.setPingu(true);
      break;
    case "secret":
      if (!st.secretOpen) {
        st.setSecretOpen(true);
        ambient.whoosh();
        st.say("Tiens… ce mur sonnait creux. Je ne suis pas sûr que la direction approuve ce que tu vas voir.", "event", true);
      }
      break;
  }
}

/**
 * Téléporte le visiteur (MCP, mascotte) : change d'étage puis place la caméra
 * face à la pancarte de l'œuvre demandée si `exhibitId` est fourni.
 */
export function teleportTo(floor: FloorId, exhibitId?: string) {
  const st = useMuseum.getState();
  st.setModal(null);
  st.setPingu(false);
  const ex = exhibitId ? getExhibit(exhibitId) : undefined;
  if (ex && ex.floor === floor) {
    const slot = exhibitSlot(ex);
    st.arriveAt(floor, { x: slot.view.x, z: slot.view.z, yaw: slot.view.yaw });
  } else {
    st.arriveAt(floor);
  }
  ambient.whoosh();
}

/** Bouton RESET : retour au hall, progression effacée (client + serveur) */
export async function resetVisit() {
  const st = useMuseum.getState();
  st.resetLocal();
  ambient.setMood("0");
  ambient.whoosh();
  try {
    const state = await apiPost<ServerVisitorState>("/api/visitor/reset", { id: st.visitorId });
    const s = useMuseum.getState();
    s.applyServer(state);
    s.setTokens(state.tokens);
  } catch {
    useMuseum.getState().toast("Serveur injoignable : seule la visite locale a été réinitialisée.", "warn");
  }
  useMuseum.getState().toast("Visite réinitialisée : retour au hall d'accueil.", "info");
  useMuseum.getState().say("Et c'est reparti pour quarante ans d'histoire ! L'ascenseur t'attend au fond du hall.", "info", true);
}
