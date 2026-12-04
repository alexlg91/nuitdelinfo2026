"use client";
/**
 * Easter Egg — « La Salle des Dérives » (étage 3, derrière l'ascenseur).
 * Un panneau discret marqué d'un sablier s'ouvre (touche E) sur une pièce sombre aux
 * murs entièrement tapissés d'articles ; les Unes dystopiques s'animent en photo N&B.
 * Plus de panneau explicatif : une petite lampe veille au-dessus de l'entrée.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HALL, SECRET } from "@/lib/layout";
import { useMuseum } from "@/store/museum";
import { THEME } from "./Building";
import { Interactive } from "./common";
import { DoorLamp, MagicPhotos, PHOTO_KIND, WallCollage, type PhotoItem } from "./DerivesDecor";
import { canvasTexture, newspaperTexture, SERIF } from "./textures";

export const DERIVES = [
  { paper: "LE TEMPS DES DÉRIVES", date: "Mardi 14 mai 2041", headline: "Krach énergétique malgré ITER : la fusion sature le réseau" },
  { paper: "L'ÉCHO NEURONAL", date: "Jeudi 3 mars 2033", headline: "Piratage massif des packages de mémoire Neuralink" },
  { paper: "LA GAZETTE ÉTERNELLE", date: "Lundi 1er janvier 2047", headline: "Crise sociale des immortels de 2046 : plus personne ne part à la retraite" },
  { paper: "SIBÉRIE MATIN", date: "Samedi 9 août 2044", headline: "Écosystèmes déstabilisés par les espèces ressuscitées" },
  { paper: "LE QUOTIDIEN ALIGNÉ", date: "Vendredi 2 février 2029", headline: "La super-intelligence « alignée »… sur les actionnaires" },
  { paper: "LE CIEL ENCOMBRÉ", date: "Mercredi 18 juin 2031", headline: "Embouteillages à 300 mètres d'altitude : le ciel paralysé" },
  { paper: "TÉLÉPORT-INFO", date: "Dimanche 7 novembre 2038", headline: "Un usager arrive à Lyon… en deux exemplaires" },
  { paper: "VUE D'ENSEMBLE", date: "Lundi 12 octobre 2037", headline: "Lentilles connectées : la publicité s'affiche désormais dans vos rêves" },
  { paper: "SÉLÈNE LIBRE", date: "Mardi 4 avril 2045", headline: "La colonie lunaire réclame son indépendance" },
  { paper: "CORPS & CODE", date: "Jeudi 20 juillet 2045", headline: "Corps à la carte : pénurie mondiale de bras supplémentaires" },
  { paper: "L'OUVRIER AUGMENTÉ", date: "Lundi 6 mai 2030", headline: "Exosquelettes obligatoires : la semaine de 70 heures est de retour" },
  { paper: "MARS EXPRESS", date: "Vendredi 15 décembre 2034", headline: "Le premier homme sur Mars refuse de rentrer et fonde un paradis fiscal" },
];

/** Une ajoutée (Lot 4) : clin d'œil à la fin de la Nuit de l'Info, à 8 h du matin */
const LAPTOPS = { paper: "LE DERNIER MOT", date: "Vendredi 4 décembre 2026 — 8 h du matin", headline: "Fermez vos laptops" };
/** Mur sud de la salle, à gauche de la porte, face à l'intérieur */
const LAPTOPS_SPOT = { p: [1.6, 2.05, SECRET.room.z2 - 0.02] as [number, number, number], ry: Math.PI, rz: 0, scale: 1.2 };

function SecretPanel() {
  const open = useMuseum((s) => s.secretOpen);
  const ref = useRef<THREE.Group>(null);
  const tex = useMemo(
    () =>
      canvasTexture(256, 512, (ctx, w, h) => {
        ctx.fillStyle = "#f3f3f0";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.lineWidth = 2;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        // Fissure discrète
        ctx.beginPath();
        ctx.moveTo(w * 0.7, 0);
        ctx.lineTo(w * 0.62, h * 0.2);
        ctx.lineTo(w * 0.75, h * 0.38);
        ctx.lineTo(w * 0.66, h * 0.5);
        ctx.stroke();
        // Sablier gravé
        ctx.fillStyle = "rgba(120,100,70,0.55)";
        ctx.font = `48px ${SERIF}`;
        ctx.textAlign = "center";
        ctx.fillText("⧗", w / 2, h * 0.62);
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, open ? 4.0 : 0, 2.5, dt);
  });
  const data = useMemo(() => ({ kind: "secret" as const, label: "Un panneau sonne creux…" }), []);
  const cx = (SECRET.panel.x1 + SECRET.panel.x2) / 2;
  const w = SECRET.panel.x2 - SECRET.panel.x1;
  return (
    <group ref={ref}>
      <Interactive data={data} position={[cx, 0, -HALL.halfD - 0.2]}>
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[w, 4.0, 0.4]} />
          <meshStandardMaterial color="#efefeb" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.0, 0.205]}>
          <planeGeometry args={[w, 4.0]} />
          <meshStandardMaterial map={tex} roughness={0.85} />
        </mesh>
      </Interactive>
      {/* Mur au-dessus du panneau */}
      <mesh position={[cx, 5, -HALL.halfD - 0.2]}>
        <boxGeometry args={[w, 2, 0.4]} />
        <meshStandardMaterial color="#f6f6f3" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Flicker() {
  const light = useRef<THREE.PointLight>(null);
  useFrame((s) => {
    if (!light.current) return;
    const t = s.clock.elapsedTime;
    light.current.intensity = 6 + Math.sin(t * 23) * 1.5 + (Math.sin(t * 7.3) > 0.92 ? -5 : 0);
  });
  const r = SECRET.room;
  return <pointLight ref={light} position={[(r.x1 + r.x2) / 2, 3.4, (r.z1 + r.z2) / 2]} color="#ff3b30" distance={22} decay={1.3} intensity={6} />;
}

/**
 * Tant que la visite (étages 1 à 4) n'est pas terminée, la salle n'existe pas :
 * l'emplacement du panneau est un mur ordinaire, non interactif (la boîte de
 * collision SECRET_PANEL_BOX reste en place, comme avant l'ouverture).
 */
function SealedWall() {
  const cx = (SECRET.panel.x1 + SECRET.panel.x2) / 2;
  const w = SECRET.panel.x2 - SECRET.panel.x1;
  return (
    <mesh position={[cx, HALL.height / 2, -HALL.halfD - 0.2]}>
      <boxGeometry args={[w, HALL.height, 0.4]} />
      <meshStandardMaterial color={THEME[3].wall} roughness={0.85} />
    </mesh>
  );
}

/** La salle se déverrouille à la fin de la visite (arrivée sur le toit après l'étage 4) */
export function SecretRoom() {
  const unlocked = useMuseum((s) => s.rooftopReached);
  return unlocked ? <UnlockedSecretRoom /> : <SealedWall />;
}

function UnlockedSecretRoom() {
  const r = SECRET.room;
  const c = SECRET.corridor;
  const papers = useMemo(() => DERIVES.map((d, i) => newspaperTexture(d.paper, d.date, d.headline, 1000 + i * 77)), []);
  const laptops = useMemo(() => newspaperTexture(LAPTOPS.paper, LAPTOPS.date, LAPTOPS.headline, 2026), []);
  useEffect(() => () => {
    papers.forEach((p) => p.dispose());
    laptops.dispose();
  }, [papers, laptops]);

  // Répartition des Unes sur les murs nord, ouest et est
  const placements = useMemo(() => {
    const out: { p: [number, number, number]; ry: number; rz: number }[] = [];
    const northXs = [-4, -0.8, 2.4, 5.6, 8.8, 12 - 0.6];
    northXs.forEach((x, i) => out.push({ p: [x, 1.9 + (i % 2) * 0.25, r.z1 + 0.02], ry: 0, rz: (i % 3 - 1) * 0.05 }));
    [-34, -31, -28].forEach((z, i) => out.push({ p: [r.x1 + 0.02, 1.9 + (i % 2) * 0.2, z], ry: Math.PI / 2, rz: (i - 1) * 0.06 }));
    [-34, -31, -28].forEach((z, i) => out.push({ p: [r.x2 - 0.02, 1.9 + (i % 2) * 0.2, z], ry: -Math.PI / 2, rz: (1 - i) * 0.05 }));
    return out;
  }, [r]);

  // Photos animées posées sur l'encart noir de chaque Une (articles d'origine inchangés)
  const photos = useMemo<PhotoItem[]>(
    () => [
      ...DERIVES.map((d, i) => ({ headline: d.headline, kind: i, ...placements[i] })),
      { headline: LAPTOPS.headline, kind: PHOTO_KIND.laptop, ...LAPTOPS_SPOT },
    ],
    [placements],
  );

  return (
    <group>
      <SecretPanel />
      <DoorLamp />
      <WallCollage />
      {/* Sols et plafonds du couloir et de la salle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(c.x1 + c.x2) / 2, 0.001, (c.z1 + c.z2) / 2 - 0.2]}>
        <planeGeometry args={[c.x2 - c.x1, c.z2 - c.z1 + 0.6]} />
        <meshStandardMaterial color="#2a2224" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(r.x1 + r.x2) / 2, 0.001, (r.z1 + r.z2) / 2]}>
        <planeGeometry args={[r.x2 - r.x1, r.z2 - r.z1]} />
        <meshStandardMaterial color="#231b1d" roughness={0.95} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[(r.x1 + r.x2) / 2, 4, (r.z1 - 0.5 + (-HALL.halfD - 0.2)) / 2]}>
        <planeGeometry args={[r.x2 - r.x1 + 1, -HALL.halfD - 0.2 - (r.z1 - 0.5)]} />
        <meshStandardMaterial color="#141011" roughness={1} />
      </mesh>
      {papers.map((tex, i) => (
        <mesh key={i} position={placements[i].p} rotation={[0, placements[i].ry, placements[i].rz]}>
          <planeGeometry args={[1.5, 2.0]} />
          <meshStandardMaterial map={tex} roughness={0.95} />
        </mesh>
      ))}
      {/* « Fermez vos laptops » : sur le mur de la porte, on le découvre en repartant */}
      <mesh position={LAPTOPS_SPOT.p} rotation={[0, LAPTOPS_SPOT.ry, LAPTOPS_SPOT.rz]}>
        <planeGeometry args={[1.5 * LAPTOPS_SPOT.scale, 2.0 * LAPTOPS_SPOT.scale]} />
        <meshStandardMaterial map={laptops} roughness={0.95} />
      </mesh>
      <MagicPhotos items={photos} />
      {/* Ampoule nue */}
      <mesh position={[(r.x1 + r.x2) / 2, 3.6, (r.z1 + r.z2) / 2]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#ff8a80" toneMapped={false} />
      </mesh>
      <Flicker />
      <pointLight position={[(c.x1 + c.x2) / 2, 2.6, (c.z1 + c.z2) / 2]} color="#ffb4a8" intensity={1.2} distance={6} />
    </group>
  );
}
