"use client";
/**
 * Réglages graphiques effectifs : préréglage choisi par le visiteur (Bas / Moyen / Haut,
 * mémorisé dans localStorage par usePrefs) combiné à la dégradation automatique pilotée
 * par le PerformanceMonitor de drei. Indépendant de la logique de jeu.
 *
 * Ordre de dégradation automatique (spécification) : d'abord la résolution (dpr),
 * puis l'occlusion ambiante N8AO, puis les reflets des sols ; en dernier recours, rendu
 * à 80 % de la résolution de l'écran.
 */
import { useMemo } from "react";
import { create } from "zustand";
import { usePrefs, type GraphicsQuality } from "@/store/prefs";

export interface Gfx {
  quality: GraphicsQuality;
  /** Plafond du devicePixelRatio */
  dpr: number;
  /** Plancher du devicePixelRatio (< 1 : rendu sous-échantillonné, dernier recours) */
  dprMin: number;
  /** Murs en Lambert (relief conservé, sans reflet spéculaire) : bien moins coûteux par lumière */
  cheapWalls: boolean;
  /** Chaîne de post-traitement (sinon rendu direct + tone mapping AgX du renderer) */
  post: boolean;
  ao: boolean;
  bloom: boolean;
  /** Résolution des sols réfléchissants (0 = désactivés) */
  reflections: number;
  /** Poussière, étincelles, cônes volumétriques */
  particles: boolean;
  volumetric: boolean;
  /** false si le visiteur préfère réduire les animations */
  motion: boolean;
}

const PRESETS: Record<GraphicsQuality, Omit<Gfx, "quality" | "motion">> = {
  high: { dpr: 1.75, dprMin: 1, cheapWalls: false, post: true, ao: true, bloom: true, reflections: 512, particles: true, volumetric: true },
  medium: { dpr: 1.25, dprMin: 1, cheapWalls: true, post: true, ao: false, bloom: true, reflections: 256, particles: true, volumetric: true },
  low: { dpr: 1, dprMin: 1, cheapWalls: true, post: false, ao: false, bloom: false, reflections: 0, particles: false, volumetric: false },
};

/** 0 = aucune dégradation … MAX_DEGRADE = tout ce qui peut l'être est coupé */
export const MAX_DEGRADE = 5;

export function prefersReducedMotion() {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function computeGfx(quality: GraphicsQuality, degrade: number, reducedMotion: boolean): Gfx {
  const g: Gfx = { quality, ...PRESETS[quality], motion: !reducedMotion };
  if (degrade >= 1) g.dpr = Math.min(g.dpr, 1.25);
  if (degrade >= 2) g.dpr = 1;
  if (degrade >= 3) {
    g.ao = false;
    g.cheapWalls = true;
  }
  if (degrade >= 4) g.reflections = 0;
  if (degrade >= 5) g.dpr = g.dprMin = 0.8;
  return g;
}

function effectiveDpr(g: Gfx) {
  const device = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return Math.max(g.dprMin, Math.min(device, g.dpr));
}

/** Prochain niveau de dégradation qui change réellement quelque chose sur cette machine */
export function nextDegrade(quality: GraphicsQuality, current: number): number {
  const reduced = prefersReducedMotion();
  const now = computeGfx(quality, current, reduced);
  let n = current + 1;
  while (n < MAX_DEGRADE) {
    const g = computeGfx(quality, n, reduced);
    if (effectiveDpr(g) !== effectiveDpr(now) || g.ao !== now.ao || g.cheapWalls !== now.cheapWalls || g.reflections !== now.reflections) break;
    n++;
  }
  return Math.min(n, MAX_DEGRADE);
}

interface AutoQuality {
  degrade: number;
  /** Instant du dernier changement d'étage : on ignore les saccades de chargement */
  settleUntil: number;
  setDegrade: (d: number) => void;
  settle: (ms?: number) => void;
}

export const useAutoQuality = create<AutoQuality>((set) => ({
  degrade: 0,
  settleUntil: 0,
  setDegrade: (degrade) => set({ degrade: Math.max(0, Math.min(MAX_DEGRADE, degrade)) }),
  settle: (ms = 4000) => set({ settleUntil: performance.now() + ms }),
}));

const REDUCED = prefersReducedMotion();

export function useGfx(): Gfx {
  const quality = usePrefs((s) => s.quality);
  const degrade = useAutoQuality((s) => s.degrade);
  return useMemo(() => computeGfx(quality, degrade, REDUCED), [quality, degrade]);
}
