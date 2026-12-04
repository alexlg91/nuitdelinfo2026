"use client";
/**
 * Matériaux PBR des sols et des murs : textures CC0 de Poly Haven (albédo, normale,
 * rugosité en JPG 1k), servies depuis public/textures — aucune ressource distante.
 * Crédits et licences : src/lib/credits.ts (ASSET_CREDITS) et public/textures/LICENSE.txt.
 */
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import type { FloorId } from "@/lib/floors";

export interface PbrSet {
  /** Dossier Poly Haven dans public/textures */
  id: string;
  /** Teinte multipliée à l'albédo */
  tint: string;
  /** Mètres couverts par une répétition de la texture */
  tile: number;
  /** Facteur appliqué à la carte de rugosité */
  roughness: number;
  metalness: number;
  normalScale: number;
  /** Sol réfléchissant (MeshReflectorMaterial) si la qualité le permet */
  reflect?: { mixStrength: number; mirror: number };
  /** Utiliser la carte d'albédo (sinon : seulement normale + rugosité, couleur unie) */
  albedo?: boolean;
}

/** Sol de chaque niveau (le toit garde son revêtement uni) */
export const FLOOR_SETS: Partial<Record<FloorId, PbrSet>> = {
  0: { id: "marble_01", tint: "#f3ede3", tile: 3.2, roughness: 0.75, metalness: 0, normalScale: 0.6, albedo: true }, // hall : dalles de pierre claire
  1: { id: "herringbone_parquet", tint: "#e2cdb4", tile: 2.2, roughness: 0.9, metalness: 0, normalScale: 0.8, albedo: true }, // parquet
  2: { id: "concrete_floor_01", tint: "#a7adb5", tile: 3.5, roughness: 0.5, metalness: 0, normalScale: 0.35 }, // béton ciré : gris uni, relief et rugosité marbrée
  3: { id: "marble_01", tint: "#3b3d66", tile: 3.2, roughness: 0.45, metalness: 0.05, normalScale: 0.5, albedo: true, reflect: { mixStrength: 0.9, mirror: 0 } }, // marbre sombre
  4: { id: "granite_tile", tint: "#4f6496", tile: 3, roughness: 0.35, metalness: 0.25, normalScale: 0.4, albedo: true, reflect: { mixStrength: 1.6, mirror: 0 } }, // sol sombre réfléchissant
};

/** Enduit des murs : relief (normale) et rugosité, la couleur reste celle du thème */
export const WALL_SET: PbrSet = { id: "plastered_wall_04", tint: "#ffffff", tile: 2.5, roughness: 1, metalness: 0, normalScale: 0.55 };

export function pbrUrls(set: PbrSet) {
  const base = `/textures/${set.id}/${set.id}`;
  const urls: Record<string, string> = { normalMap: `${base}_nor_gl_1k.jpg`, roughnessMap: `${base}_rough_1k.jpg` };
  if (set.albedo) urls.map = `${base}_diff_1k.jpg`;
  return urls;
}

export type PbrMaps = { map?: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };

/** Charge (avec cache) les cartes d'un jeu de textures ; suspend le rendu le temps du chargement */
export function usePbr(set: PbrSet): PbrMaps {
  return useTexture(pbrUrls(set)) as unknown as PbrMaps;
}

/** Réglages communs : répétition, filtrage, espace colorimétrique */
export function configurePbr(maps: PbrMaps, repeatX = 1, repeatY = 1) {
  for (const [key, tex] of Object.entries(maps) as [keyof PbrMaps, THREE.Texture | undefined][]) {
    if (!tex) continue;
    // La répétition est un simple uniform ; le reste impose un nouvel envoi au GPU (une seule fois)
    tex.repeat.set(repeatX, repeatY);
    const colorSpace = key === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (tex.wrapS !== THREE.RepeatWrapping || tex.colorSpace !== colorSpace || tex.anisotropy !== 8) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      tex.colorSpace = colorSpace;
      tex.needsUpdate = true;
    }
  }
}

/** Précharge les textures de tous les niveaux en arrière-plan (évite un flash au changement d'étage) */
export function preloadPbr() {
  const sets = [...Object.values(FLOOR_SETS), WALL_SET];
  for (const s of sets) if (s) Object.values(pbrUrls(s)).forEach((u) => useTexture.preload(u));
}

/**
 * Boîte dont les UV sont exprimées en mètres / tile : une seule texture répétée
 * (RepeatWrapping) habille des murs de toutes tailles sans étirement.
 */
export function metricBox(w: number, h: number, d: number, tile: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  // Ordre des faces de BoxGeometry : +x, −x, +y, −y, +z, −z (4 sommets chacune)
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * su) / tile, (uv.getY(i) * sv) / tile);
    }
  }
  uv.needsUpdate = true;
  return g;
}
