"use client";
/** Hall d'accueil (RDC) : enseigne, crédits & logos, commandes, banque d'accueil, plantes. */
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { HALL } from "@/lib/layout";
import { CREDITS } from "@/lib/credits";
import { Interactive, Spot, gold } from "./common";
import { loadTextureWithFallback, panelTexture } from "./textures";
import { Bench } from "./Furniture";

function useLogo(url: string, label: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    loadTextureWithFallback(url, label, (t) => alive && setTex(t));
    return () => {
      alive = false;
    };
  }, [url, label]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.45, 0.35, 0.7, 24]} />
        <meshStandardMaterial color="#f2f2ef" roughness={0.6} />
      </mesh>
      {[
        [0, 1.2, 0, 0.55],
        [0.25, 1.55, 0.1, 0.4],
        [-0.2, 1.7, -0.1, 0.35],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i ? "#3f7d4a" : "#356b3f"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function Lobby() {
  const D = HALL.halfD;
  const W = HALL.halfW;
  const welcome = useMemo(
    () =>
      panelTexture({
        w: 1800,
        h: 520,
        title: "Le Musée des Réussites de l'Humanité",
        subtitle: "2006 – 2046 · Quarante ans de progrès, quatre étages, un toit sous les étoiles",
        titleSize: 104,
        lineSize: 46,
        align: "center",
      }),
    [],
  );
  const credits = useMemo(
    () =>
      panelTexture({
        w: 1024,
        h: 1200,
        title: "Crédits",
        subtitle: CREDITS.event,
        lines: [
          `## Équipe ${CREDITS.team}`,
          ...CREDITS.members,
          "",
          "## Établissement",
          CREDITS.university,
          CREDITS.faculty,
          CREDITS.school,
          "",
          "## Défis relevés",
          ...CREDITS.challenges.map((c) => `· ${c}`),
          "",
          "E — ouvrir la fiche complète",
        ],
        titleSize: 84,
        lineSize: 34,
      }),
    [],
  );
  const controls = useMemo(
    () =>
      panelTexture({
        w: 1024,
        h: 1200,
        title: "Commandes",
        subtitle: "Bienvenue, visiteur du temps",
        lines: [
          "ZQSD (AZERTY) / WASD — se déplacer",
          "Flèches — avancer, reculer, tourner",
          "Maj — courir · Souris — regarder",
          "E ou clic — interagir / lire une pancarte",
          "C — parler à Chrono, la mascotte",
          "P — mode Pingu (le pingouin prend la page)",
          "Échap — menu, crédits, RESET",
          "",
          "## Règles du musée",
          "L'ascenseur ne fait que monter jusqu'au Rooftop.",
          "Une fois le toit atteint, il devient libre.",
          "Chaque pancarte lue = +2 Jetons de Chronos.",
          "Misez-les à la Machine à Proba Chronologique.",
          "Un musée cache toujours une salle…",
        ],
        titleSize: 84,
        lineSize: 34,
      }),
    [],
  );
  useEffect(() => () => {
    welcome.dispose();
    credits.dispose();
    controls.dispose();
  }, [welcome, credits, controls]);

  const lockup = useLogo("/logos/fges-edn.png", "Université Catholique de Lille — FGES · École du Numérique");
  const ndi = useLogo("/logos/nuit-info-2026.png", "La Nuit de l'Info 2026");
  const creditsData = useMemo(() => ({ kind: "credits" as const, label: "Voir les crédits" }), []);
  const controlsData = useMemo(() => ({ kind: "controls" as const, label: "Voir les commandes" }), []);

  return (
    <group>
      {/* Enseigne d'accueil (mur nord, à gauche de l'ascenseur) */}
      <mesh position={[-9.6, 3.9, -D + 0.03]}>
        <planeGeometry args={[11, 3.18]} />
        <meshStandardMaterial map={welcome} roughness={0.9} />
      </mesh>
      {/* Logos (mur nord, à droite de l'ascenseur) */}
      <group position={[9.6, 3.9, -D + 0.03]}>
        {lockup && (
          <mesh position={[-1.2, 0, 0]}>
            <planeGeometry args={[7.2, 1.92]} />
            <meshStandardMaterial map={lockup} roughness={0.8} />
          </mesh>
        )}
        {ndi && (
          <mesh position={[4.3, 0, 0]}>
            <planeGeometry args={[2.1, 2.1]} />
            <meshStandardMaterial map={ndi} roughness={0.8} />
          </mesh>
        )}
      </group>
      {/* Panneau des crédits (mur ouest) */}
      <Interactive data={creditsData} position={[-W + 0.03, 2.7, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[3.6, 4.22]} />
          <meshStandardMaterial map={credits} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[3.8, 4.42]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      </Interactive>
      <Spot position={[-W + 3, 5.7, 0]} target={[-W, 2.7, 0]} intensity={22} />
      {/* Panneau des commandes (mur est) */}
      <Interactive data={controlsData} position={[W - 0.03, 2.7, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[3.6, 4.22]} />
          <meshStandardMaterial map={controls} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[3.8, 4.42]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      </Interactive>
      <Spot position={[W - 3, 5.7, 0]} target={[W, 2.7, 0]} intensity={22} />
      {/* Banque d'accueil */}
      <group position={[8, 0, -8]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[4.4, 1.1, 1.4]} />
          <meshStandardMaterial color="#fbfbf9" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[4.5, 0.05, 1.5]} />
          <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* Médaillon au sol */}
      <mesh position={[0, 0.005, 8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.4, 64]} />
        <meshStandardMaterial color="#c8a24a" metalness={0.8} roughness={0.3} />
      </mesh>
      <Plant position={[-13.5, 0, 19.5]} />
      <Plant position={[13.5, 0, 19.5]} />
      <Plant position={[-13.5, 0, -19.5]} />
      <Plant position={[13.5, 0, -19.5]} />
      <Bench position={[-6, 0, 10]} />
      <Bench position={[6, 0, 10]} />
      {/* Portes vitrées d'entrée (décor, mur sud) */}
      <mesh position={[0, 1.6, D - 0.03]}>
        <planeGeometry args={[4, 3.2]} />
        <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.35} roughness={0.05} metalness={0.1} />
      </mesh>
    </group>
  );
}
