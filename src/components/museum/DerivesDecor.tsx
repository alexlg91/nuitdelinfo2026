"use client";
/**
 * Salle des Dérives — habillage ajouté sans toucher aux Unes existantes :
 *  - WallCollage : les murs entièrement tapissés de coupures de presse (une texture
 *    procédurale par pan de mur, au lieu de centaines de textures séparées) ;
 *  - MagicPhotos : sur l'encart noir de chaque Une, une « photo » animée en noir et blanc
 *    façon journal magique (boucle de 4 s, grain, scintillement), en un seul InstancedMesh
 *    piloté par un shader : pas de vidéo, une seule draw call ;
 *  - DoorLamp : petite lampe au-dessus de la porte, côté étage 3.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HALL, SECRET } from "@/lib/layout";
import { WallSconce } from "./Decor";
import { canvasTexture, NEWSPAPER_PX, newspaperPhotoRect, SERIF, wrapText } from "./textures";

// ───────────── Collage de coupures de presse ─────────────

const MASTHEADS = [
  "LE TEMPS DES DÉRIVES",
  "L'ÉCHO NEURONAL",
  "SIBÉRIE MATIN",
  "LE CIEL ENCOMBRÉ",
  "LA GAZETTE ÉTERNELLE",
  "TÉLÉPORT-INFO",
  "LE QUOTIDIEN ALIGNÉ",
  "VUE D'ENSEMBLE",
  "LE PROGRÈS INQUIET",
  "LA DÉPÊCHE DU FUTUR",
];

const HEADLINES = [
  "Les voitures autonomes refusent de rouler le lundi",
  "Pénurie de silence : le dernier lieu calme vendu aux enchères",
  "L'IA de la mairie vote à la place des électeurs",
  "Les fermes verticales cachent le soleil",
  "Grève générale des robots ménagers",
  "Panne du cloud : l'humanité oublie son mot de passe",
  "Notifications obligatoires pendant le sommeil",
  "Les drones livreurs squattent les balcons",
  "Abonnement requis pour respirer l'air filtré",
  "La réalité augmentée remplace les fenêtres",
  "Trop de satellites : plus aucune étoile visible",
  "Le dernier arbre de la ville sous surveillance",
  "Trois deepfakes du président, trois discours le même jour",
  "Clonage : un chat tiré à dix mille exemplaires",
  "Les assistants vocaux se disputent dans les salons",
  "Mise à jour ratée : la ville plongée dans le noir",
  "Interdiction d'oublier : la mémoire numérique obligatoire",
  "Les montres connectées fixent l'heure du coucher",
  "Les data centers boivent le lac",
  "Plages fermées : tout le monde part en vacances virtuelles",
  "Un algorithme licencie son propre créateur",
  "Tourisme spatial : bouchons en orbite basse",
  "Le métavers déclare la guerre au monde réel",
  "Les imprimantes 3D impriment d'autres imprimantes 3D",
  "La fusion promise « dans trente ans »… depuis un siècle",
  "Mot de passe oublié : un pays entier hors ligne",
  "Les robots réclament des congés payés",
  "Publicité ciblée dans les rêves : la justice saisie",
];

const PAPERS = ["#e6dfcc", "#ddd3bc", "#efe9da", "#d6cbb0", "#e9e1cf"];
const PX_PER_M = 150;

/** Pan de mur tapissé de coupures qui se chevauchent (aucun vide entre elles) */
function collageTexture(widthM: number, heightM: number, seed: number) {
  const W = Math.round(widthM * PX_PER_M);
  const H = Math.round(heightM * PX_PER_M);
  return canvasTexture(W, H, (ctx) => {
    let s = seed;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = "#1b1517";
    ctx.fillRect(0, 0, W, H);
    const items: { x: number; y: number; w: number; h: number }[] = [];
    for (let y = -30; y < H; y += 92 + rand() * 30)
      for (let x = -30; x < W; x += 82 + rand() * 34) items.push({ x: x + rand() * 18, y: y + rand() * 18, w: 104 + rand() * 70, h: 128 + rand() * 90 });
    // Ordre aléatoire : les coupures se recouvrent comme un vrai mur d'articles
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    for (const it of items) {
      ctx.save();
      ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
      ctx.rotate((rand() - 0.5) * 0.12);
      ctx.translate(-it.w / 2, -it.h / 2);
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.fillRect(3, 4, it.w, it.h);
      ctx.fillStyle = PAPERS[Math.floor(rand() * PAPERS.length)];
      ctx.fillRect(0, 0, it.w, it.h);
      ctx.fillStyle = `rgba(110,80,40,${rand() * 0.12})`;
      ctx.fillRect(0, 0, it.w, it.h);
      // Titre du journal et filet
      ctx.fillStyle = "#171410";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = `900 ${Math.round(8 + rand() * 3)}px ${SERIF}`;
      ctx.fillText(MASTHEADS[Math.floor(rand() * MASTHEADS.length)], it.w / 2, 5, it.w - 8);
      ctx.fillRect(5, 18, it.w - 10, 1.5);
      // Gros titre
      ctx.font = `900 ${Math.round(12 + rand() * 4)}px ${SERIF}`;
      const y = wrapText(ctx, HEADLINES[Math.floor(rand() * HEADLINES.length)].toUpperCase(), it.w / 2, 23, it.w - 12, 15, 3);
      let ty = y + 2;
      if (rand() < 0.55 && ty + 40 < it.h) {
        ctx.fillStyle = "#3a352d";
        ctx.fillRect(6, ty, it.w - 12, Math.min(48, it.h - ty - 12));
        ty += 54;
      }
      // Colonnes de texte
      ctx.fillStyle = "rgba(20,18,15,0.5)";
      while (ty < it.h - 6) {
        ctx.fillRect(6, ty, it.w / 2 - 10 - rand() * 8, 2.5);
        ctx.fillRect(it.w / 2 + 2, ty, it.w / 2 - 10 - rand() * 8, 2.5);
        ty += 5.5;
      }
      ctx.restore();
    }
  });
}

interface WallPanel {
  w: number;
  h: number;
  p: [number, number, number];
  ry: number;
}

/** Tous les pans intérieurs de la salle et du couloir d'accès */
function wallPanels(): WallPanel[] {
  const r = SECRET.room;
  const c = SECRET.corridor;
  const h = 4;
  const y = h / 2;
  const e = 0.008; // juste devant le mur, derrière les Unes existantes (+0,02)
  const corridorEnd = -HALL.halfD - 0.4;
  return [
    { w: r.x2 - r.x1, h, p: [(r.x1 + r.x2) / 2, y, r.z1 + e], ry: 0 },
    { w: r.z2 - r.z1, h, p: [r.x1 + e, y, (r.z1 + r.z2) / 2], ry: Math.PI / 2 },
    { w: r.z2 - r.z1, h, p: [r.x2 - e, y, (r.z1 + r.z2) / 2], ry: -Math.PI / 2 },
    { w: c.x1 - 0.3 - r.x1, h, p: [(r.x1 + c.x1 - 0.3) / 2, y, r.z2 - e], ry: Math.PI },
    { w: r.x2 - (c.x2 + 0.3), h, p: [(c.x2 + 0.3 + r.x2) / 2, y, r.z2 - e], ry: Math.PI },
    { w: corridorEnd - c.z1, h, p: [c.x1 + e, y, (c.z1 + corridorEnd) / 2], ry: Math.PI / 2 },
    { w: corridorEnd - c.z1, h, p: [c.x2 - e, y, (c.z1 + corridorEnd) / 2], ry: -Math.PI / 2 },
  ];
}

export function WallCollage() {
  const panels = useMemo(() => wallPanels(), []);
  const textures = useMemo(() => panels.map((pn, i) => collageTexture(pn.w, pn.h, 4242 + i * 131)), [panels]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  return (
    <group>
      {panels.map((pn, i) => (
        <mesh key={i} position={pn.p} rotation={[0, pn.ry, 0]}>
          <planeGeometry args={[pn.w, pn.h]} />
          <meshStandardMaterial map={textures[i]} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// ───────────── Photos animées (journal magique) ─────────────

/**
 * Motif de chaque photo : 0–11 suivent l'ordre des Unes existantes (DERIVES),
 * 12 = « Fermez vos laptops ».
 */
export const PHOTO_KIND = {
  fusion: 0,
  neuralink: 1,
  immortals: 2,
  mammoth: 3,
  chart: 4,
  skyJam: 5,
  teleport: 6,
  eye: 7,
  moon: 8,
  arms: 9,
  workers: 10,
  mars: 11,
  laptop: 12,
} as const;

export interface PhotoItem {
  headline: string;
  kind: number;
  /** Transformation de l'article (plan 1,5 × 2 m à l'échelle 1) */
  p: [number, number, number];
  ry: number;
  rz: number;
  scale?: number;
}

const photoVertex = /* glsl */ `
  attribute float aKind;
  attribute float aSeed;
  varying vec2 vUv;
  varying float vKind;
  varying float vSeed;
  void main() {
    vUv = uv;
    vKind = aKind;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const photoFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vKind;
  varying float vSeed;

  const float ASPECT = 2.78;
  const float TAU = 6.2831853;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float sdCircle(vec2 p, float r) { return length(p) - r; }
  float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float sdSeg(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }
  float ink(float d) { return smoothstep(0.01, -0.005, d); }

  // Silhouette humaine : pieds en c, hauteur ≈ 0,8 × s, ph = phase de marche
  float person(vec2 p, vec2 c, float s, float ph) {
    vec2 q = (p - c) / s;
    float d = sdCircle(q - vec2(0.0, 0.7), 0.09);
    d = min(d, sdSeg(q, vec2(0.0, 0.58), vec2(0.0, 0.3), 0.075));
    d = min(d, sdSeg(q, vec2(0.0, 0.3), vec2(0.1 * sin(ph), 0.0), 0.05));
    d = min(d, sdSeg(q, vec2(0.0, 0.3), vec2(-0.1 * sin(ph), 0.0), 0.05));
    d = min(d, sdSeg(q, vec2(0.0, 0.55), vec2(0.14 * sin(ph + 1.6), 0.33), 0.04));
    d = min(d, sdSeg(q, vec2(0.0, 0.55), vec2(-0.14 * sin(ph + 1.6), 0.33), 0.04));
    return d * s;
  }

  // Luminosité de la photo (0 = noir, 1 = blanc) pour le motif k à l'instant t ∈ [0, 1[
  float photo(int k, vec2 p, float t) {
    float ph = t * TAU;
    float c = 0.6 + 0.22 * p.y;
    if (k == 0) { // Tours de refroidissement, panaches de fumée
      for (int i = 0; i < 2; i++) {
        float x = -0.45 + float(i) * 0.8;
        vec2 q = p - vec2(x, -0.5);
        float w = 0.2 - 0.07 * smoothstep(0.0, 0.3, q.y) + 0.05 * smoothstep(0.3, 0.5, q.y);
        c = mix(c, 0.12, ink(max(abs(q.x) - w, max(-q.y, q.y - 0.5))));
        for (int j = 0; j < 4; j++) {
          float u = fract(t + float(j) * 0.25 + float(i) * 0.13);
          vec2 sc = vec2(x + 0.25 * u + 0.04 * sin(ph + float(j)), 0.02 + u * 0.5);
          c = mix(c, 0.9, 0.7 * (1.0 - u) * smoothstep(0.08 + 0.16 * u, 0.0, length(p - sc)));
        }
      }
    } else if (k == 1) { // Profil de tête, interférences
      float band = step(0.82, hash(vec2(floor(p.y * 18.0), floor(uTime * 9.0))));
      vec2 q = p + vec2(band * 0.12 * (hash(vec2(floor(uTime * 9.0), p.y)) - 0.5), 0.0);
      float d = sdCircle(q - vec2(0.0, 0.05), 0.28);
      d = min(d, sdBox(q - vec2(-0.05, -0.33), vec2(0.1, 0.16)));
      d = min(d, sdCircle(q - vec2(0.27, -0.02), 0.06));
      c = mix(c, 0.1, ink(d));
      float pulse = 0.5 + 0.5 * sin(ph * 3.0);
      c = mix(c, 1.0, pulse * smoothstep(0.05, 0.0, length(q - vec2(0.05, 0.18))));
      c = mix(c, 0.95, band * 0.5);
    } else if (k == 2) { // Foule de silhouettes qui piétinent
      for (int i = 0; i < 7; i++) {
        float fi = float(i);
        float x = -1.2 + fi * 0.4 + 0.05 * sin(fi * 3.1);
        float s = 0.55 + 0.12 * hash(vec2(fi, 2.0));
        c = mix(c, 0.1 + 0.06 * mod(fi, 2.0), ink(person(p, vec2(x, -0.52 + 0.015 * sin(ph * 2.0 + fi)), s, ph + fi)));
      }
    } else if (k == 3) { // Mammouth en marche
      vec2 q = p - vec2(mix(-1.8, 1.8, t), -0.08);
      float d = sdCircle(q / vec2(1.0, 0.72), 0.28) * 0.72;
      d = min(d, sdCircle(q - vec2(0.3, 0.1), 0.14));
      d = min(d, sdSeg(q, vec2(0.4, 0.05), vec2(0.46 + 0.04 * sin(ph * 2.0), -0.28), 0.035));
      for (int i = 0; i < 4; i++) {
        float lx = -0.18 + float(i) * 0.12;
        float sw = 0.07 * sin(ph * 4.0 + float(i) * 1.7);
        d = min(d, sdSeg(q, vec2(lx, -0.1), vec2(lx + sw, -0.4), 0.045));
      }
      c = mix(c, 0.12, ink(d));
      c = mix(c, 0.85, ink(sdSeg(q, vec2(0.38, -0.02), vec2(0.5, -0.12), 0.012)));
      c = mix(c, 0.45, smoothstep(-0.38, -0.5, p.y));
    } else if (k == 4) { // Courbe des profits qui s'envole
      float x = p.x / 1.3;
      float yLine = -0.35 + 0.65 * (x * 0.5 + 0.5) + 0.06 * sin(x * 14.0);
      float reach = mix(-1.3, 1.3, smoothstep(0.0, 0.8, t));
      c = mix(c, 0.92, 0.25 * step(fract(p.x * 4.0), 0.03) + 0.25 * step(fract(p.y * 4.0), 0.03));
      c = mix(c, 0.08, ink(abs(p.y - yLine) - 0.018) * step(p.x, reach));
      c = mix(c, 0.1, ink(person(p, vec2(-1.05, -0.5), 0.45, 0.0)));
    } else if (k == 5) { // Embouteillage de voitures volantes au-dessus des toits
      for (int i = 0; i < 9; i++) {
        float fi = float(i);
        float bh = 0.12 + 0.22 * hash(vec2(fi, 5.0));
        c = mix(c, 0.15, ink(sdBox(p - vec2(-1.3 + fi * 0.33, -0.5 + bh * 0.5), vec2(0.13, bh * 0.5))));
      }
      for (int j = 0; j < 6; j++) {
        float fj = float(j);
        float lane = -0.05 + mod(fj, 3.0) * 0.15;
        float x = -1.5 + 3.0 * fract(hash(vec2(fj, 1.0)) + 0.12 * t + 0.02 * sin(ph + fj));
        float d = sdBox(p - vec2(x, lane), vec2(0.08, 0.02)) - 0.012;
        c = mix(c, 0.1, ink(d));
      }
    } else if (k == 6) { // Téléportation : la silhouette se dédouble
      float spread = 0.4 * smoothstep(0.25, 0.65, t) * (1.0 - smoothstep(0.9, 1.0, t));
      float glitch = step(0.75, hash(vec2(floor(uTime * 14.0), 6.0)));
      c = mix(c, 0.95, 0.35 * smoothstep(0.3, 0.0, abs(p.x)) * (0.5 + 0.5 * sin(ph * 6.0)));
      c = mix(c, 0.1, ink(person(p, vec2(-spread + glitch * 0.03, -0.48), 0.85, 0.0)));
      c = mix(c, 0.1, ink(person(p, vec2(spread, -0.48), 0.85, 0.0)) * step(0.01, spread));
      c = mix(c, 0.3, ink(sdCircle((p - vec2(0.0, -0.48)) / vec2(1.0, 0.18), 0.5) * 0.18));
    } else if (k == 7) { // Œil qui cligne, publicités dans la pupille
      vec2 q = p / vec2(1.0, 0.62);
      float eye = sdCircle(q, 0.42);
      c = mix(c, 0.92, ink(eye));
      c = mix(c, 0.25, ink(sdCircle(p, 0.17)));
      c = mix(c, 0.05, ink(sdCircle(p, 0.08)));
      float ad = step(0.5, hash(vec2(floor(uTime * 3.0), 7.0)));
      c = mix(c, 0.95, ad * ink(sdBox(p - vec2(0.0, 0.0), vec2(0.05, 0.03))));
      float blink = smoothstep(0.42, 0.5, t) * (1.0 - smoothstep(0.5, 0.58, t));
      float lid = 0.42 - 0.84 * blink;
      c = mix(c, 0.35, ink(eye) * step(lid, q.y));
    } else if (k == 8) { // Colonie lunaire : dômes et drapeau qui flotte
      c = 0.12 + 0.05 * p.y;
      c = mix(c, 0.95, ink(sdCircle(p - vec2(0.95, 0.28), 0.12)));
      c = mix(c, 0.55, ink(sdCircle(p - vec2(0.0, -2.25), 1.85)));
      c = mix(c, 0.8, ink(max(sdCircle(p - vec2(-0.6, -0.42), 0.2), -(p.y + 0.42))));
      c = mix(c, 0.8, ink(max(sdCircle(p - vec2(-0.2, -0.43), 0.12), -(p.y + 0.43))));
      c = mix(c, 0.9, ink(sdSeg(p, vec2(0.45, -0.42), vec2(0.45, 0.2), 0.01)));
      vec2 f = p - vec2(0.46, 0.08);
      f.y += 0.025 * sin(f.x * 18.0 - ph * 3.0) * smoothstep(0.0, 0.3, f.x);
      c = mix(c, 0.95, ink(sdBox(f - vec2(0.15, 0.04), vec2(0.15, 0.07))));
    } else if (k == 9) { // Silhouette aux bras multiples
      vec2 q = (p - vec2(0.0, -0.5)) / 1.1;
      float d = sdCircle(q - vec2(0.0, 0.7), 0.09);
      d = min(d, sdSeg(q, vec2(0.0, 0.58), vec2(0.0, 0.3), 0.075));
      d = min(d, sdSeg(q, vec2(0.0, 0.3), vec2(0.08, 0.0), 0.05));
      d = min(d, sdSeg(q, vec2(0.0, 0.3), vec2(-0.08, 0.0), 0.05));
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float y0 = 0.56 - fi * 0.08;
        float a = 0.5 + 0.6 * sin(ph * 2.0 + fi * 1.2);
        d = min(d, sdSeg(q, vec2(0.0, y0), vec2(0.22 * cos(a), y0 + 0.2 * sin(a)), 0.03));
        d = min(d, sdSeg(q, vec2(0.0, y0), vec2(-0.22 * cos(a), y0 + 0.2 * sin(a)), 0.03));
      }
      c = mix(c, 0.1, ink(d * 1.1));
    } else if (k == 10) { // Ouvriers en exosquelette qui défilent au pas
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float x = -1.6 + 3.2 * fract(t * 0.5 + fi / 5.0);
        c = mix(c, 0.1, ink(person(p, vec2(x, -0.45), 0.7, ph * 2.0 + fi)));
        c = mix(c, 0.25, ink(sdBox(p - vec2(x - 0.07, -0.1), vec2(0.03, 0.17))));
      }
      c = mix(c, 0.3, ink(abs(p.y + 0.47) - 0.02));
    } else if (k == 11) { // Mars et une fusée en orbite
      c = 0.15 + 0.05 * p.y;
      for (int i = 0; i < 12; i++) {
        vec2 sp = vec2(hash(vec2(float(i), 1.0)) * 2.6 - 1.3, hash(vec2(float(i), 2.0)) - 0.5);
        c = mix(c, 0.9, smoothstep(0.012, 0.0, length(p - sp)));
      }
      c = mix(c, 0.55, ink(sdCircle(p - vec2(0.3, -0.05), 0.33)));
      c = mix(c, 0.4, ink(sdCircle(p - vec2(0.2, 0.05), 0.08)) * ink(sdCircle(p - vec2(0.3, -0.05), 0.33)));
      vec2 rk = vec2(0.3, -0.05) + vec2(cos(ph) * 0.62, sin(ph) * 0.2);
      c = mix(c, 0.95, ink(sdBox(p - rk, vec2(0.05, 0.015))));
    } else { // Fermez vos laptops : l'écran se rabat, la lueur s'éteint
      float close = smoothstep(0.2, 0.7, t);
      float ang = mix(1.85, 0.07, close);
      vec2 hinge = vec2(-0.62, -0.34);
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 inner = vec2(dir.y, -dir.x); // côté dalle (vers le clavier)
      float glow = 1.0 - close;
      c = mix(c, 0.97, glow * 0.5 * smoothstep(0.9, 0.0, length(p - (hinge + dir * 0.4 + inner * 0.35))));
      c = mix(c, 0.1, ink(sdBox(p - vec2(-0.08, -0.4), vec2(0.56, 0.045)) - 0.01)); // base
      c = mix(c, 0.35, ink(sdBox(p - vec2(-0.08, -0.35), vec2(0.4, 0.008)))); // clavier
      c = mix(c, 0.1, ink(sdSeg(p, hinge, hinge + dir * 0.82, 0.035))); // coque de l'écran
      c = mix(c, mix(0.2, 0.98, glow), ink(sdSeg(p, hinge + inner * 0.03 + dir * 0.07, hinge + inner * 0.03 + dir * 0.75, 0.012)));
    }
    return c;
  }

  void main() {
    float tick = floor(uTime * 12.0);
    vec2 uv = vUv + (vec2(hash(vec2(tick, vSeed)), hash(vec2(vSeed, tick))) - 0.5) * 0.004;
    vec2 p = (uv - 0.5) * vec2(ASPECT, 1.0);
    float t = fract(uTime / 4.0 + vSeed * 0.37);
    float c = photo(int(vKind + 0.5), p, t);
    // Pellicule : grain, scintillement, rayure, vignettage
    c += (hash(vUv * vec2(620.0, 220.0) + floor(uTime * 24.0) * 7.13) - 0.5) * 0.18;
    c *= 0.9 + 0.1 * hash(vec2(tick, vSeed + 1.0));
    float sx = hash(vec2(floor(uTime * 5.0), vSeed + 3.0));
    c += 0.22 * smoothstep(0.004, 0.0, abs(vUv.x - sx)) * step(0.72, hash(vec2(floor(uTime * 5.0), vSeed)));
    c *= 1.0 - 0.5 * pow(length((vUv - 0.5) * vec2(1.1, 1.5)), 2.0);
    c = clamp(c, 0.03, 0.95) * 0.85;
    gl_FragColor = vec4(vec3(pow(c, 2.2)), 1.0);
    #include <colorspace_fragment>
  }
`;

export function MagicPhotos({ items }: { items: PhotoItem[] }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const reduced = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute("aKind", new THREE.InstancedBufferAttribute(new Float32Array(items.map((it) => it.kind)), 1));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(items.map((_, i) => i * 0.618 + 0.13)), 1));
    return g;
  }, [items]);
  const material = useMemo(
    () => new THREE.ShaderMaterial({ uniforms: { uTime: { value: 1.3 } }, vertexShader: photoVertex, fragmentShader: photoFragment }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // Chaque photo épouse l'encart noir de son article (même rotation, même inclinaison)
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const k0 = 1.5 / NEWSPAPER_PX.w; // mètres par pixel d'une Une à l'échelle 1
    const parent = new THREE.Object3D();
    const child = new THREE.Object3D();
    parent.add(child);
    items.forEach((it, i) => {
      const k = k0 * (it.scale ?? 1);
      const rect = newspaperPhotoRect(it.headline);
      parent.position.set(...it.p);
      parent.rotation.set(0, it.ry, it.rz);
      child.position.set((rect.x + rect.w / 2 - NEWSPAPER_PX.w / 2) * k, (NEWSPAPER_PX.h / 2 - (rect.y + rect.h / 2)) * k, 0.004);
      child.scale.set(rect.w * k, rect.h * k, 1);
      parent.updateMatrixWorld(true);
      m.setMatrixAt(i, child.matrixWorld);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);

  useFrame((s) => {
    if (!reduced) material.uniforms.uTime.value = s.clock.elapsedTime;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, items.length]} />;
}

// ───────────── Lampe au-dessus de la porte (côté étage 3) ─────────────

export function DoorLamp() {
  const light = useRef<THREE.PointLight>(null);
  const cx = (SECRET.panel.x1 + SECRET.panel.x2) / 2;
  useFrame((s) => {
    if (!light.current) return;
    const t = s.clock.elapsedTime;
    // Légère pulsation, avec un battement de temps en temps : la porte attire l'œil
    light.current.intensity = 2.2 + 0.5 * Math.sin(t * 2.2) - (Math.sin(t * 5.3) > 0.97 ? 1.4 : 0);
  });
  return (
    <group>
      <WallSconce position={[cx, 4.45, -HALL.halfD + 0.02]} facing={0} color="#ff8a5c" />
      <pointLight ref={light} position={[cx, 4.2, -HALL.halfD + 0.6]} color="#ff9a6a" intensity={2.2} distance={6} decay={1.6} />
    </group>
  );
}
