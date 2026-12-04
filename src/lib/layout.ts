/**
 * Plan du bâtiment (partagé entre le moteur 3D, la mascotte et l'API).
 * Repère : x = est (+) / ouest (−), z = sud (+) / nord (−), y = hauteur.
 * L'ascenseur est adossé au mur nord ; en sortant de la cabine on regarde le sud,
 * donc le mur ouest est à DROITE et le mur est à GAUCHE.
 */
import { exhibitsOnFloor, type Exhibit } from "./exhibits";

export const HALL = { halfW: 16, halfD: 22, height: 6 } as const;

/** Cage d'ascenseur : intérieur de la cabine et ouverture des portes */
export const ELEVATOR = {
  x1: -3,
  x2: 3,
  z1: -22,
  z2: -16.5,
  doorHalf: 1.6,
  wall: 0.3,
  /** Zone de déclenchement (le joueur est « dans » la cabine) */
  inside: { x1: -2.4, x2: 2.4, z1: -21.5, z2: -17.3 },
  spawn: { x: 0, z: -19.6, yaw: Math.PI },
} as const;

export const WEST_X = -12.5;
export const EAST_X = 12.5;
const WEST_Z = [-10, -2, 6, 14];
const EAST_Z = [14, 6, -2, -10];

export interface Slot {
  x: number;
  z: number;
  side: "west" | "east";
  /** Position de lecture devant la pancarte */
  view: { x: number; z: number; yaw: number };
  /** Position de la pancarte */
  plaque: { x: number; z: number; rotY: number };
}

export function slotFor(index: number): Slot {
  const west = index < 4;
  const x = west ? WEST_X : EAST_X;
  const z = west ? WEST_Z[index] : EAST_Z[index - 4];
  const dir = west ? 1 : -1; // vers le centre de la salle
  return {
    x,
    z,
    side: west ? "west" : "east",
    plaque: { x: x + dir * 2.6, z: z + 1.6, rotY: west ? Math.PI / 2 : -Math.PI / 2 },
    // Regarder vers -x (ouest) => yaw = +π/2 ; vers +x (est) => yaw = −π/2
    view: { x: x + dir * 4.6, z: z + 0.8, yaw: west ? Math.PI / 2 : -Math.PI / 2 },
  };
}

export function exhibitSlot(ex: Exhibit): Slot {
  const list = exhibitsOnFloor(ex.floor);
  return slotFor(list.findIndex((e) => e.id === ex.id));
}

export function describeLocation(ex: Exhibit): string {
  const slot = exhibitSlot(ex);
  const idx = exhibitsOnFloor(ex.floor).findIndex((e) => e.id === ex.id);
  const sideTxt = slot.side === "west" ? "sur ta droite en sortant de l'ascenseur" : "sur ta gauche en sortant de l'ascenseur";
  const depth = slot.z < -4 ? "près de l'ascenseur" : slot.z > 10 ? "au fond de la salle" : "au milieu de la galerie";
  return `Étage ${ex.floor}, ${sideTxt}, ${depth} (œuvre n°${idx + 1})`;
}

/**
 * Hall d'accueil (RDC), plus compact que les galeries : 16 m de large au lieu de 32,
 * mur d'entrée ramené de z = 22 à z = 19. Le mur nord (et donc l'ascenseur) ne bouge
 * pas, et le point d'apparition du store (LOBBY_SPAWN, z = 16) reste dans le hall.
 */
export const LOBBY = { halfW: 8, south: 19 } as const;

/** Limites intérieures d'un niveau (le hall est plus petit que les étages) */
export function floorBounds(floor: number) {
  return floor === 0
    ? { halfW: LOBBY.halfW, north: -HALL.halfD, south: LOBBY.south }
    : { halfW: HALL.halfW, north: -HALL.halfD, south: HALL.halfD };
}

/** Tapis rouge du hall : de la porte d'entrée aux portes de l'ascenseur */
export const CARPET = { halfW: 1.3, z1: -16.5, z2: 19 } as const;

/** Positions fixes du mobilier */
export const CASINO_POS = { x: 0, z: 2 } as const;
export const ARCADE_POS = { x: -5.5, z: 19.2 } as const;
export const BENCH_POS = { x: 0, z: 12 } as const;

/** Panneau secret de l'étage 3 (mur nord, à droite de l'ascenseur) */
export const SECRET = {
  panel: { x1: 5, x2: 7 },
  corridor: { x1: 5, x2: 7, z1: -26, z2: -22 },
  room: { x1: -6, x2: 13, z1: -36, z2: -26 },
} as const;
