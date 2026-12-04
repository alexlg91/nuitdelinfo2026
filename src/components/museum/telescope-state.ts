"use client";
/**
 * État du télescope du toit, séparé du store du jeu (useMuseum n'est pas modifié).
 * `near` : le visiteur se tient devant l'oculaire ; `active` : il regarde dedans.
 */
import { create } from "zustand";
import * as THREE from "three";
import { player } from "./player-state";

/** Pied du télescope (même position que sa boîte de collision dans world.ts) */
export const TELESCOPE_POS = { x: 11, z: -8 } as const;

/**
 * Direction visée : un coin de ciel bleu juste au-dessus du croissant de lune de
 * Van Gogh, qui reste en bord de champ (point (1.85, −0.45) de la projection
 * stéréographique du shader, soit ~25° au-dessus de l'horizon est).
 */
export const TELESCOPE_AIM = new THREE.Vector3(0.879, 0.426, -0.214).normalize();

/** Champ de vision dans la lunette (≈ grossissement ×4 par rapport aux 72° du jeu) */
export const TELESCOPE_FOV = 18;

interface TelescopeState {
  near: boolean;
  active: boolean;
  setNear: (v: boolean) => void;
  setActive: (v: boolean) => void;
}

export const useTelescope = create<TelescopeState>((set, get) => ({
  near: false,
  active: false,
  setNear: (v) => {
    if (get().near !== v) set({ near: v });
  },
  setActive: (v) => {
    if (get().active !== v) set({ active: v });
  },
}));

/** Position du visiteur au moment où il colle l'œil à la lunette (s'il s'éloigne, on sort) */
export const telescopeAnchor = { x: 0, z: 0 };

/** Regarder dans la lunette : la vue s'oriente vers la zone visée puis zoome */
export function enterTelescope() {
  telescopeAnchor.x = player.x;
  telescopeAnchor.z = player.z;
  player.yaw = Math.atan2(-TELESCOPE_AIM.x, -TELESCOPE_AIM.z);
  player.pitch = Math.asin(TELESCOPE_AIM.y);
  useTelescope.getState().setActive(true);
}

export function exitTelescope() {
  useTelescope.getState().setActive(false);
}
