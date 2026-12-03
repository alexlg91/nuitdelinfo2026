/**
 * Métadonnées des niveaux du musée.
 * 0 = RDC (hall), 1..4 = galeries, 5 = Rooftop.
 */
export type FloorId = 0 | 1 | 2 | 3 | 4 | 5;

export const ROOFTOP: FloorId = 5;
export const FLOOR_IDS: FloorId[] = [0, 1, 2, 3, 4, 5];

export interface FloorInfo {
  id: FloorId;
  name: string;
  short: string;
  era: string;
  support: string;
  /** Couleur d'accent (HUD, plaques, ambiance) */
  accent: string;
  /** Stade d'évolution de la mascotte (0 = esquisse … 4 = sage holographique) */
  mascotStage: 0 | 1 | 2 | 3 | 4;
}

export const FLOORS: Record<FloorId, FloorInfo> = {
  0: {
    id: 0,
    name: "Rez-de-chaussée",
    short: "RDC",
    era: "Hall d'accueil",
    support: "Accueil, crédits & commandes",
    accent: "#c8a24a",
    mascotStage: 0,
  },
  1: {
    id: 1,
    name: "Étage 1",
    short: "É1",
    era: "2006 – 2016",
    support: "Tableaux, sculptures & vitrines muséales",
    accent: "#b8893a",
    mascotStage: 1,
  },
  2: {
    id: 2,
    name: "Étage 2",
    short: "É2",
    era: "2017 – 2026",
    support: "Écrans HD & bornes interactives",
    accent: "#2f7de1",
    mascotStage: 2,
  },
  3: {
    id: 3,
    name: "Étage 3",
    short: "É3",
    era: "2027 – 2036",
    support: "Objets lévitants & écrans translucides",
    accent: "#8b5cf6",
    mascotStage: 3,
  },
  4: {
    id: 4,
    name: "Étage 4",
    short: "É4",
    era: "2037 – 2046",
    support: "Hologrammes purs & champs d'énergie",
    accent: "#22d3ee",
    mascotStage: 4,
  },
  5: {
    id: 5,
    name: "Rooftop",
    short: "TOIT",
    era: "Sous la Nuit étoilée",
    support: "Ciel de Van Gogh animé",
    accent: "#f5c542",
    mascotStage: 4,
  },
};

export function isFloorId(n: number): n is FloorId {
  return Number.isInteger(n) && n >= 0 && n <= 5;
}

export function floorLabel(id: number): string {
  return isFloorId(id) ? FLOORS[id].name : `Niveau ${id}`;
}
