"use client";
/**
 * Textures générées sur <canvas> : pancartes, panneaux, écrans animés,
 * Unes de journaux… Aucune police distante : tout fonctionne hors ligne.
 */
import * as THREE from "three";

export const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

export function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Retour à la ligne automatique ; retourne la position y finale */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 99,
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines++;
      if (lines >= maxLines) {
        ctx.fillText(`${line}…`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

/** Pancarte uniforme (même design dans tout le musée) */
export function plaqueTexture(year: number, title: string, short: string, floorTag: string) {
  return canvasTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = "#fbfaf7";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1d1d1f";
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = "#b8893a";
    ctx.fillRect(60, 70, 8, 120);
    ctx.fillStyle = "#1d1d1f";
    ctx.font = `800 110px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillText(String(year), 92, 62);
    ctx.font = `700 50px ${FONT}`;
    const y = wrapText(ctx, title, 64, 220, w - 128, 58, 2);
    ctx.fillStyle = "#4a4a4f";
    ctx.font = `400 33px ${FONT}`;
    wrapText(ctx, short, 64, y + 14, w - 128, 42, 3);
    ctx.fillStyle = "#8a8a90";
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(floorTag.toUpperCase(), 64, h - 78);
    ctx.textAlign = "right";
    ctx.fillStyle = "#b8893a";
    ctx.fillText("E · LIRE LA SUITE", w - 64, h - 78);
  });
}

/** Panneau de texte générique (titre + lignes) */
export function panelTexture(opts: {
  w?: number;
  h?: number;
  bg?: string;
  fg?: string;
  accent?: string;
  title: string;
  subtitle?: string;
  lines?: string[];
  titleSize?: number;
  lineSize?: number;
  align?: CanvasTextAlign;
}) {
  const { w = 1024, h = 768, bg = "#fbfaf7", fg = "#1d1d1f", accent = "#b8893a", title, subtitle, lines = [], titleSize = 72, lineSize = 34, align = "left" } = opts;
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = "top";
    ctx.textAlign = align;
    const x = align === "center" ? w / 2 : 70;
    ctx.fillStyle = fg;
    ctx.font = `800 ${titleSize}px ${FONT}`;
    let y = wrapText(ctx, title, x, 60, w - 140, titleSize * 1.12);
    if (subtitle) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${Math.round(lineSize * 1.05)}px ${FONT}`;
      y = wrapText(ctx, subtitle, x, y + 6, w - 140, lineSize * 1.35);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(align === "center" ? w / 2 - 60 : 70, y + 14, 120, 5);
    y += 46;
    ctx.fillStyle = fg;
    ctx.font = `400 ${lineSize}px ${FONT}`;
    for (const line of lines) {
      if (line === "") {
        y += lineSize * 0.6;
        continue;
      }
      if (line.startsWith("## ")) {
        ctx.font = `700 ${Math.round(lineSize * 1.05)}px ${FONT}`;
        ctx.fillStyle = accent;
        y = wrapText(ctx, line.slice(3), x, y, w - 140, lineSize * 1.4);
        ctx.font = `400 ${lineSize}px ${FONT}`;
        ctx.fillStyle = fg;
      } else y = wrapText(ctx, line, x, y, w - 140, lineSize * 1.4);
    }
  });
}

/** Image de repli quand un logo est introuvable */
export function logoFallbackTexture(label: string) {
  return canvasTexture(1024, 400, (ctx, w, h) => {
    ctx.fillStyle = "#0f2f6a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 56px ${FONT}`;
    wrapText(ctx, label, w / 2, h / 2 - 30, w - 120, 64);
  });
}

/** Charge une image du dossier /public avec repli élégant */
export function loadTextureWithFallback(url: string, fallbackLabel: string, onReady: (t: THREE.Texture) => void) {
  new THREE.TextureLoader().load(
    url,
    (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      onReady(t);
    },
    undefined,
    () => onReady(logoFallbackTexture(fallbackLabel)),
  );
}

// ───────────── Unes de journaux dystopiques (Salle des Dérives) ─────────────

/** Dimensions du canevas d'une Une (newspaperTexture) */
export const NEWSPAPER_PX = { w: 768, h: 1024 } as const;

/**
 * Encart photo (rectangle noir) d'une Une, en pixels du canevas : mêmes calculs que
 * newspaperTexture, sans redessiner l'article. Sert à poser une photo animée
 * exactement par-dessus, sans modifier la texture d'origine.
 */
export function newspaperPhotoRect(headline: string) {
  const { ctx } = makeCanvas(4, 4);
  ctx.font = `900 58px ${SERIF}`;
  const y = wrapText(ctx, headline.toUpperCase(), NEWSPAPER_PX.w / 2, 200, NEWSPAPER_PX.w - 90, 64, 6);
  return { x: 50, y: y + 20, w: NEWSPAPER_PX.w - 100, h: 240 };
}

export function newspaperTexture(masthead: string, date: string, headline: string, seed: number) {
  return canvasTexture(768, 1024, (ctx, w, h) => {
    let s = seed;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = "#e9e1cf";
    ctx.fillRect(0, 0, w, h);
    // Vieillissement
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(120,90,40,${rand() * 0.06})`;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 20 + rand() * 120, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#151310";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `900 64px ${SERIF}`;
    ctx.fillText(masthead, w / 2, 40);
    ctx.fillRect(40, 120, w - 80, 4);
    ctx.font = `italic 24px ${SERIF}`;
    ctx.fillText(date, w / 2, 132);
    ctx.fillRect(40, 168, w - 80, 2);
    ctx.font = `900 58px ${SERIF}`;
    const y = wrapText(ctx, headline.toUpperCase(), w / 2, 200, w - 90, 64, 6);
    // Photo floue
    ctx.fillStyle = "#3a352d";
    ctx.fillRect(50, y + 20, w - 100, 240);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 30; i++) ctx.fillRect(50 + rand() * (w - 140), y + 20 + rand() * 200, 40 + rand() * 80, 6 + rand() * 30);
    // Colonnes de texte
    ctx.fillStyle = "rgba(20,18,15,0.55)";
    let ty = y + 290;
    while (ty < h - 40) {
      for (let col = 0; col < 3; col++) {
        const cx = 50 + col * ((w - 100) / 3);
        ctx.fillRect(cx, ty, (w - 100) / 3 - 18 - rand() * 30, 7);
      }
      ty += 16;
    }
  });
}
