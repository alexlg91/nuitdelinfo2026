/**
 * État « temps réel » du joueur, hors de React pour ne pas re-rendre à chaque image.
 * Lu par le contrôleur d'ascenseur, la mascotte (contexte) et l'API de debug.
 */
export const player = {
  x: 0,
  z: 16,
  yaw: 0,
  pitch: 0,
  /** Vitesse horizontale courante (m/s) */
  speed: 0,
  /** Hauteur des pieds au-dessus du sol (saut) et vitesse verticale (m/s) */
  y: 0,
  vy: 0,
  /** Facteur de sensibilité de la souris (réduit quand on regarde dans le télescope) */
  lookScale: 1,
};

/** Commandes virtuelles (boutons tactiles du HUD) : -1..1 */
export const virtualInput = {
  forward: 0,
  strafe: 0,
  turn: 0,
};

export const EYE_HEIGHT = 1.65;
export const PLAYER_RADIUS = 0.35;
