/** Crédits du projet : affichés uniquement sur le toit et dans le menu Échap. */
export const CREDITS = {
  project: "Le Panthéon du Progrès (2006–2046)",
  name: "Le Panthéon du Progrès",
  /** Logo officiel : version claire pour fonds sombres, version foncée pour fonds clairs */
  logo: { onDark: "/logos/pantheon-du-progres-clair.png", onLight: "/logos/pantheon-du-progres.png" },
  event: "La Nuit de l'Info 2026",
  team: "M1 Cyber",
  members: ["ROIG Reda", "DUEZ Bastien", "Seneschael Mattieu", "LEGER Alexandre"],
  university: "Université Catholique de Lille",
  faculty: "Faculté de Gestion, Économie & Sciences (FGES)",
  school: "École du Numérique (EDN)",
  challenges: [
    "All in sur l'expérience utilisateur",
    "Faire revenir une mascotte d'antan",
    "Le pingouin prend la page !",
    "IA qu'à demander (serveur MCP)",
    "Un café, deux sucres, trois erreurs dans les logs",
  ],
  // Les fichiers existent tous dans public/logos (l'ancien « uclille.png » n'a jamais été fourni : 404)
  logos: [
    // bg = couleur de fond du fichier, pour que la case se fonde avec le logo
    { src: "/logos/feg.png", alt: "Université Catholique de Lille · Faculté de Gestion, Économie & Sciences", bg: "#0d2f67" },
    { src: "/logos/ecole-numerique.png", alt: "École du Numérique", bg: "#0d2f67" },
    { src: "/logos/nuit-info-2026.png", alt: "La Nuit de l'Info 2026", bg: "#e2e2e2" },
  ],
} as const;

export interface AssetCredit {
  name: string;
  author: string;
  source: string;
  license: string;
  url?: string;
}

/**
 * Ressources externes intégrées au projet (servies depuis public/), avec leur licence.
 * Poly Haven : tout le catalogue est sous CC0 (https://polyhaven.com/license) ; le crédit
 * n'est pas obligatoire mais nous le donnons. Fichiers JPG 1k / HDR 1k non modifiés.
 */
export const ASSET_CREDITS: AssetCredit[] = [
  { name: "Herringbone Parquet (sol de l'étage 1)", author: "Jenelle van Heerden, Sergej Majboroda", source: "Poly Haven — public/textures/herringbone_parquet", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/herringbone_parquet" },
  { name: "Concrete Floor 01 (béton ciré, étage 2)", author: "Rob Tuytel", source: "Poly Haven — public/textures/concrete_floor_01", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/concrete_floor_01" },
  { name: "Marble 01 (hall, et marbre teinté sombre de l'étage 3)", author: "Rob Tuytel", source: "Poly Haven — public/textures/marble_01", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/marble_01" },
  { name: "Granite Tile (sol réfléchissant de l'étage 4)", author: "Charlotte Baglioni", source: "Poly Haven — public/textures/granite_tile", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/granite_tile" },
  { name: "Plastered Wall 04 (enduit des murs)", author: "Rob Tuytel", source: "Poly Haven — public/textures/plastered_wall_04", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/plastered_wall_04" },
  { name: "Sculpture Exhibition (HDRI des reflets)", author: "Oliksiy Yakovlyev", source: "Poly Haven — public/hdri/sculpture_exhibition_1k.hdr", license: "CC0 1.0 (domaine public)", url: "https://polyhaven.com/a/sculpture_exhibition" },
];
