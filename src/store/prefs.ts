"use client";
/**
 * Préférences d'affichage du visiteur (indépendantes de la logique de jeu) :
 * guide Chrono et qualité graphique. Mémorisées dans localStorage.
 */
import { create } from "zustand";

export type MascotFrequency = 0 | 1 | 2 | 3;
export type GraphicsQuality = "low" | "medium" | "high";

export const FREQ_LABELS = ["Muet", "Discret", "Normal", "Bavard"] as const;
export const QUALITY_LABELS: Record<GraphicsQuality, string> = { low: "Bas", medium: "Moyen", high: "Haut" };

interface Prefs {
  /** Guide Chrono affiché (personnage 3D + bulles) */
  mascotEnabled: boolean;
  mascotFrequency: MascotFrequency;
  quality: GraphicsQuality;
  /** true si le visiteur a choisi lui-même la qualité (sinon : valeur automatique) */
  qualityChosen: boolean;
  setMascot: (p: Partial<{ enabled: boolean; frequency: MascotFrequency }>) => void;
  setQuality: (q: GraphicsQuality) => void;
}

const MASCOT_KEY = "chrono-prefs";
const QUALITY_KEY = "pantheon-graphics";

function read<T>(key: string): Partial<T> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "{}") as Partial<T>;
  } catch {
    return {};
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible (navigation privée…) */
  }
}

function reducedMotion() {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function initial() {
  // Ancien format : { hidden, frequency }
  const m = read<{ hidden: boolean; frequency: number; enabled: boolean }>(MASCOT_KEY);
  const f = Number(m.frequency);
  const g = read<{ quality: GraphicsQuality }>(QUALITY_KEY);
  const chosen = g.quality === "low" || g.quality === "medium" || g.quality === "high";
  return {
    mascotEnabled: m.enabled ?? !m.hidden,
    mascotFrequency: (f >= 0 && f <= 3 ? f : 2) as MascotFrequency,
    // Sans choix explicite : « Moyen » si l'utilisateur préfère réduire les animations, sinon « Haut »
    quality: chosen ? (g.quality as GraphicsQuality) : reducedMotion() ? "medium" : "high",
    qualityChosen: chosen,
  };
}

export const usePrefs = create<Prefs>((set, get) => ({
  ...initial(),
  setMascot: ({ enabled, frequency }) => {
    const next = { mascotEnabled: enabled ?? get().mascotEnabled, mascotFrequency: frequency ?? get().mascotFrequency };
    set(next);
    write(MASCOT_KEY, { enabled: next.mascotEnabled, frequency: next.mascotFrequency });
  },
  setQuality: (quality) => {
    set({ quality, qualityChosen: true });
    write(QUALITY_KEY, { quality });
  },
}));
