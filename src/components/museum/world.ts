/**
 * Géométrie physique du musée : murs (rendus + collisions) et mobilier.
 * Collisions 2D (plan XZ) entre un cercle (le joueur) et des boîtes alignées.
 */
import { exhibitsOnFloor } from "@/lib/exhibits";
import { ARCADE_POS, BENCH_POS, CASINO_POS, ELEVATOR, HALL, SECRET, floorBounds, slotFor } from "@/lib/layout";

export interface Box {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
}

export interface WallBox extends Box {
  h: number;
  y0?: number;
  tone?: "wall" | "shaft" | "parapet" | "dark";
}

const T = 0.4; // épaisseur des murs extérieurs
const { halfD: D, height: H } = HALL;

export const DOOR_BOX: Box = { x1: -ELEVATOR.doorHalf, x2: ELEVATOR.doorHalf, z1: ELEVATOR.z2 - 0.3, z2: ELEVATOR.z2 };
export const SECRET_PANEL_BOX: Box = { x1: SECRET.panel.x1, x2: SECRET.panel.x2, z1: -D - T, z2: -D };

/** Cage d'ascenseur (murs latéraux + trumeaux de part et d'autre des portes) */
function shaftWalls(h: number): WallBox[] {
  const { x1, x2, z1, z2, doorHalf, wall } = ELEVATOR;
  return [
    { x1, x2: x1 + wall, z1, z2, h, tone: "shaft" },
    { x1: x2 - wall, x2, z1, z2, h, tone: "shaft" },
    { x1: x1 + wall, x2: -doorHalf, z1: z2 - 0.3, z2, h, tone: "shaft" },
    { x1: doorHalf, x2: x2 - wall, z1: z2 - 0.3, z2, h, tone: "shaft" },
  ];
}

export function buildWalls(floor: number): WallBox[] {
  const rooftop = floor === 5;
  const h = rooftop ? 1.1 : H;
  const tone: WallBox["tone"] = rooftop ? "parapet" : "wall";
  // Le hall (RDC) est plus compact : murs est/ouest et mur d'entrée rapprochés
  const { halfW: W, south: S } = floorBounds(floor);
  const walls: WallBox[] = [
    { x1: -W - T, x2: W + T, z1: S, z2: S + T, h, tone },
    { x1: -W - T, x2: -W, z1: -D - T, z2: S + T, h, tone },
    { x1: W, x2: W + T, z1: -D - T, z2: S + T, h, tone },
  ];
  if (floor === 3) {
    walls.push({ x1: -W - T, x2: SECRET.panel.x1, z1: -D - T, z2: -D, h, tone });
    walls.push({ x1: SECRET.panel.x2, x2: W + T, z1: -D - T, z2: -D, h, tone });
    // Couloir et salle secrète, derrière l'ascenseur
    const c = SECRET.corridor;
    const r = SECRET.room;
    const hr = 4;
    walls.push(
      { x1: c.x1 - 0.3, x2: c.x1, z1: c.z1, z2: -D - T, h: hr, tone: "dark" },
      { x1: c.x2, x2: c.x2 + 0.3, z1: c.z1, z2: -D - T, h: hr, tone: "dark" },
      { x1: r.x1 - 0.4, x2: r.x2 + 0.4, z1: r.z1 - 0.4, z2: r.z1, h: hr, tone: "dark" },
      { x1: r.x1 - 0.4, x2: r.x1, z1: r.z1, z2: r.z2 + 0.3, h: hr, tone: "dark" },
      { x1: r.x2, x2: r.x2 + 0.4, z1: r.z1, z2: r.z2 + 0.3, h: hr, tone: "dark" },
      { x1: r.x1, x2: c.x1 - 0.3, z1: r.z2, z2: r.z2 + 0.3, h: hr, tone: "dark" },
      { x1: c.x2 + 0.3, x2: r.x2, z1: r.z2, z2: r.z2 + 0.3, h: hr, tone: "dark" },
    );
  } else {
    walls.push({ x1: -W - T, x2: W + T, z1: -D - T, z2: -D, h, tone });
  }
  walls.push(...shaftWalls(rooftop ? 3.4 : H));
  return walls;
}

function around(x: number, z: number, hx: number, hz: number): Box {
  return { x1: x - hx, x2: x + hx, z1: z - hz, z2: z + hz };
}

/**
 * Mobilier du hall : positions partagées entre le rendu (Lobby.tsx) et les collisions.
 * Bancs et jardinières sont orientés le long de l'axe z (parallèles au tapis rouge).
 */
export const LOBBY_FURNITURE = {
  desk: { x: -5.4, z: 8, hx: 0.55, hz: 1.8 },
  benches: [
    { x: 5.8, z: -6 },
    { x: -5.8, z: -6 },
    { x: 5.8, z: 10 },
  ],
  planters: [
    { x: -2.75, z: 12 },
    { x: 2.75, z: 12 },
    { x: -2.75, z: -6 },
    { x: 2.75, z: -6 },
  ],
  pots: [
    { x: -7, z: 18 },
    { x: 7, z: 18 },
  ],
  /** Encadrent les portes de l'ascenseur, devant la façade de la cage */
  trees: [
    { x: -3.9, z: -15.4 },
    { x: 3.9, z: -15.4 },
  ],
  /** Appliques murales (murs est et ouest) */
  sconcesZ: [-14, -5, 5, 14],
} as const;

/** Plantes d'angle des galeries (décor léger, près du mur d'entrée) */
export const GALLERY_PLANTS = [
  { x: -14.6, z: 20.6 },
  { x: 14.6, z: 20.6 },
] as const;

/** Mobilier propre à chaque niveau (socles, pancartes, casino, borne d'arcade…) */
export function buildFurniture(floor: number): Box[] {
  const boxes: Box[] = [];
  if (floor >= 1 && floor <= 4) {
    exhibitsOnFloor(floor).forEach((_, i) => {
      const s = slotFor(i);
      boxes.push(around(s.x, s.z, 1.25, 1.25));
      boxes.push(around(s.plaque.x, s.plaque.z, 0.3, 0.38));
    });
    boxes.push(around(BENCH_POS.x, BENCH_POS.z, 1.3, 0.35));
    // Casino et poste de jeu de l'étage (plus de borne ni de croupier dans le hall)
    boxes.push(around(CASINO_POS.x, CASINO_POS.z, 2.0, 1.4));
    boxes.push(around(ARCADE_POS.x, ARCADE_POS.z, 0.6, 0.55));
    GALLERY_PLANTS.forEach((p) => boxes.push(around(p.x, p.z, 0.45, 0.45)));
  }
  if (floor === 0) {
    const f = LOBBY_FURNITURE;
    boxes.push(around(f.desk.x, f.desk.z, f.desk.hx, f.desk.hz)); // banque d'accueil
    f.benches.forEach((b) => boxes.push(around(b.x, b.z, 0.35, 1.3)));
    f.planters.forEach((p) => boxes.push(around(p.x, p.z, 0.42, 1.25)));
    f.pots.forEach((p) => boxes.push(around(p.x, p.z, 0.5, 0.5)));
    f.trees.forEach((p) => boxes.push(around(p.x, p.z, 0.6, 0.6)));
  }
  if (floor === 5) {
    boxes.push(around(-11, 12, 1.1, 1.1)); // cyprès
    boxes.push(around(6, 6, 1.3, 0.35), around(-6, 6, 1.3, 0.35)); // bancs
    boxes.push(around(11, -8, 0.6, 0.6)); // télescope
  }
  return boxes;
}

export function buildColliders(floor: number, secretOpen: boolean): Box[] {
  const boxes: Box[] = [...buildWalls(floor), ...buildFurniture(floor)];
  if (floor === 3 && !secretOpen) boxes.push(SECRET_PANEL_BOX);
  return boxes;
}

export function inBox(x: number, z: number, b: Box): boolean {
  return x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2;
}

/** Repousse un cercle (pos, rayon r) hors d'un ensemble de boîtes */
export function resolveCollisions(pos: { x: number; z: number }, r: number, boxes: Box[]) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const cx = Math.max(b.x1, Math.min(pos.x, b.x2));
      const cz = Math.max(b.z1, Math.min(pos.z, b.z2));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        pos.x = cx + (dx / d) * r;
        pos.z = cz + (dz / d) * r;
      } else {
        // Centre à l'intérieur de la boîte : sortie par le côté le plus proche
        const l = pos.x - b.x1;
        const rr = b.x2 - pos.x;
        const t = pos.z - b.z1;
        const bt = b.z2 - pos.z;
        const m = Math.min(l, rr, t, bt);
        if (m === l) pos.x = b.x1 - r;
        else if (m === rr) pos.x = b.x2 + r;
        else if (m === t) pos.z = b.z1 - r;
        else pos.z = b.z2 + r;
      }
    }
  }
}
