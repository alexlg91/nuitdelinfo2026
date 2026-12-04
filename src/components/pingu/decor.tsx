/**
 * Décor du mini-jeu Pingu, propre à l'étage de la borne : chaque pièce est un vrai
 * élément DOM dont le bord supérieur sert de plateforme. Aucun texte, aucune fiche :
 * uniquement des objets de musée de l'époque de l'étage (pas d'indice sur les étages suivants).
 */
import type { CSSProperties } from "react";

type Kind = "painting" | "vitrine" | "bust" | "screen" | "levitating" | "holo";

export interface Piece {
  kind: Kind;
  /** largeur × hauteur en rem */
  w: number;
  h: number;
  /** emoji ou variante graphique */
  art: string;
}

export interface PinguTheme {
  subtitle: string;
  backdrop: string;
  wall: string;
  hazard: string;
  hazardLabel: string;
  ouch: string;
  top: Piece[];
  bottom: Piece[];
}

export const THEMES: Record<number, PinguTheme> = {
  1: {
    subtitle: "La galerie classique : cadres dorés, vitrines et bustes.",
    backdrop: "linear-gradient(180deg, rgba(58,20,24,0.92), rgba(30,12,14,0.9) 70%, rgba(54,36,22,0.95))",
    wall: "linear-gradient(90deg, #d8d2c6, #fbf8f1 45%, #cfc7b8)",
    hazard: "💂",
    hazardLabel: "Gardien du musée (obstacle)",
    ouch: "Repéré par le gardien…",
    top: [
      { kind: "painting", w: 9, h: 6.5, art: "landscape" },
      { kind: "vitrine", w: 7, h: 6, art: "📱" },
      { kind: "painting", w: 6.5, h: 8, art: "portrait" },
    ],
    bottom: [
      { kind: "bust", w: 6, h: 6.5, art: "🗿" },
      { kind: "painting", w: 10, h: 6, art: "stars" },
      { kind: "vitrine", w: 7, h: 6, art: "🛰️" },
      { kind: "painting", w: 7, h: 7, art: "abstract" },
    ],
  },
  2: {
    subtitle: "Le white cube numérique : écrans HD et bornes interactives.",
    backdrop: "linear-gradient(180deg, rgba(15,23,42,0.92), rgba(10,14,26,0.9) 70%, rgba(30,41,59,0.95))",
    wall: "repeating-linear-gradient(180deg, #1e293b 0 10px, #334155 10px 12px, #22c55e 12px 13px, #1e293b 13px 22px)",
    hazard: "⚡",
    hazardLabel: "Câble dénudé (obstacle)",
    ouch: "Bzzz ! Court-circuit…",
    top: [
      { kind: "screen", w: 10, h: 6, art: "🤖" },
      { kind: "screen", w: 7, h: 5, art: "🔭" },
      { kind: "screen", w: 9, h: 6.5, art: "⚽" },
    ],
    bottom: [
      { kind: "screen", w: 8, h: 5.5, art: "🚀" },
      { kind: "screen", w: 10, h: 6, art: "💬" },
      { kind: "screen", w: 7, h: 5, art: "🧠" },
      { kind: "screen", w: 8, h: 6, art: "🦟" },
    ],
  },
  3: {
    subtitle: "Les objets lévitent au-dessus de leurs socles magnétiques.",
    backdrop: "radial-gradient(ellipse at 50% 30%, rgba(76,29,149,0.85), rgba(20,16,36,0.93) 70%)",
    wall: "linear-gradient(90deg, rgba(167,139,250,0.2), #a78bfa 50%, rgba(167,139,250,0.2))",
    hazard: "🛸",
    hazardLabel: "Drone de sécurité (obstacle)",
    ouch: "Repéré par le drone de sécurité…",
    top: [
      { kind: "levitating", w: 8, h: 6, art: "🚗" },
      { kind: "levitating", w: 7, h: 6.5, art: "🦾" },
      { kind: "levitating", w: 8, h: 6, art: "⚛️" },
    ],
    bottom: [
      { kind: "levitating", w: 7, h: 6, art: "🧠" },
      { kind: "levitating", w: 8, h: 6.5, art: "📱" },
      { kind: "levitating", w: 7, h: 6, art: "🪐" },
      { kind: "levitating", w: 8, h: 6, art: "🤖" },
    ],
  },
  4: {
    subtitle: "Tout n'est plus que lumière : panneaux holographiques.",
    backdrop: "radial-gradient(ellipse at 50% 40%, rgba(8,51,68,0.88), rgba(3,7,18,0.94) 72%)",
    wall: "repeating-linear-gradient(0deg, rgba(34,211,238,0.9) 0 3px, rgba(34,211,238,0.15) 3px 8px)",
    hazard: "🌀",
    hazardLabel: "Distorsion holographique (obstacle)",
    ouch: "Distorsion holographique…",
    top: [
      { kind: "holo", w: 9, h: 6, art: "☀️" },
      { kind: "holo", w: 7, h: 6.5, art: "🌕" },
      { kind: "holo", w: 9, h: 6, art: "🧬" },
    ],
    bottom: [
      { kind: "holo", w: 8, h: 6, art: "🦣" },
      { kind: "holo", w: 9, h: 6.5, art: "♾️" },
      { kind: "holo", w: 7, h: 6, art: "💠" },
      { kind: "holo", w: 8, h: 6, art: "🌐" },
    ],
  },
};

const PAINTINGS: Record<string, string> = {
  landscape: "linear-gradient(180deg, #9cc0e4 0 52%, #e8c98a 52% 56%, #5d8a43 56% 100%)",
  portrait: "radial-gradient(circle at 50% 38%, #e2b892 0 16%, transparent 17%), radial-gradient(ellipse at 50% 85%, #2b3a63 0 34%, transparent 35%), linear-gradient(#4a3426, #2e2018)",
  stars: "radial-gradient(circle at 25% 30%, #ffe27a 0 4%, transparent 5%), radial-gradient(circle at 70% 25%, #fff3b0 0 3%, transparent 4%), radial-gradient(circle at 55% 55%, #8fb0e8 0 18%, transparent 30%), linear-gradient(#1d2f6b, #0d1638)",
  abstract: "conic-gradient(from 30deg at 40% 55%, #c0392b, #f1c40f, #2980b9, #27ae60, #c0392b)",
};

function sizeStyle(p: Piece): CSSProperties {
  return { width: `${p.w}rem`, height: `${p.h}rem` };
}

export function DecorPiece({ piece }: { floor: number; piece: Piece }) {
  const base = sizeStyle(piece);
  switch (piece.kind) {
    case "painting":
      return (
        <div data-pingu="platform" className="shrink-0 rounded-[3px] p-[7px] shadow-[0_10px_24px_rgba(0,0,0,0.55)]" style={{ ...base, background: "linear-gradient(135deg, #f6d77a, #b8862f 45%, #f1cd6b 60%, #8a5e1d)" }}>
          <div className="h-full w-full rounded-[2px] shadow-[inset_0_0_12px_rgba(0,0,0,0.6)]" style={{ background: PAINTINGS[piece.art] ?? PAINTINGS.landscape }} />
        </div>
      );
    case "vitrine":
      return (
        <div data-pingu="platform" className="flex shrink-0 flex-col" style={base}>
          <div className="grid flex-1 place-items-center rounded-t-md border-2 border-white/45 bg-gradient-to-br from-white/20 to-white/5 text-4xl">{piece.art}</div>
          <div className="h-5 rounded-b-sm bg-gradient-to-b from-[#f4f1ea] to-[#c9c2b4]" />
        </div>
      );
    case "bust":
      return (
        <div data-pingu="platform" className="flex shrink-0 flex-col items-center" style={base}>
          <div className="grid flex-1 place-items-end text-5xl leading-none">{piece.art}</div>
          <div className="h-1/2 w-3/4 rounded-sm bg-gradient-to-b from-[#fbfaf6] to-[#d6d0c4] shadow-[0_8px_18px_rgba(0,0,0,0.5)]" />
        </div>
      );
    case "screen":
      return (
        <div data-pingu="platform" className="grid shrink-0 place-items-center rounded-lg border-4 border-slate-600 bg-slate-950 shadow-[0_0_26px_rgba(59,130,246,0.45)]" style={base}>
          <div
            className="grid h-[86%] w-[92%] place-items-center rounded text-4xl"
            style={{ background: "linear-gradient(160deg, rgba(37,99,235,0.55), rgba(236,72,153,0.35)), repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 4px)" }}
          >
            {piece.art}
          </div>
        </div>
      );
    case "levitating":
      return (
        <div data-pingu="platform" className="relative flex shrink-0 flex-col items-center justify-between" style={base}>
          <div className="mt-1 text-5xl drop-shadow-[0_0_14px_rgba(167,139,250,0.9)]">{piece.art}</div>
          <div className="h-5 w-full rounded-[50%] border-2 border-violet-300/80 bg-violet-500/25 shadow-[0_0_24px_rgba(139,92,246,0.9)]" />
        </div>
      );
    case "holo":
      return (
        <div
          data-pingu="platform"
          className="grid shrink-0 place-items-center rounded-md border-2 border-cyan-300/80 text-4xl shadow-[0_0_28px_rgba(34,211,238,0.55)]"
          style={{ ...base, background: "repeating-linear-gradient(0deg, rgba(34,211,238,0.16) 0 2px, rgba(34,211,238,0.04) 2px 6px)" }}
        >
          <span className="opacity-90 drop-shadow-[0_0_10px_rgba(103,232,249,0.9)]">{piece.art}</span>
        </div>
      );
  }
}
