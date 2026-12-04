"use client";
/**
 * Hall d'accueil (RDC), plus compact : tapis rouge de l'entrée jusqu'à l'ascenseur,
 * enseigne au-dessus des portes, affiche du Panthéon, panneau des commandes, banque
 * d'accueil, bancs, jardinières, arbres et appliques. Ni croupier ni borne de jeu ici.
 */
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { CARPET, ELEVATOR, HALL, LOBBY } from "@/lib/layout";
import { Interactive, Spot, gold } from "./common";
import { Plant, PottedTree, ShrubPlanter, WallSconce } from "./Decor";
import { Bench } from "./Furniture";
import { loadTextureWithFallback, panelTexture } from "./textures";
import { LOBBY_FURNITURE } from "./world";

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

/** Tapis rouge bordé d'or, de la porte d'entrée aux portes de l'ascenseur */
function RedCarpet() {
  const len = CARPET.z2 - CARPET.z1;
  const cz = (CARPET.z1 + CARPET.z2) / 2;
  const w = CARPET.halfW * 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, cz]}>
        <planeGeometry args={[w, len]} />
        <meshStandardMaterial color="#7d1820" roughness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * (CARPET.halfW - 0.09), 0.008, cz]}>
          <planeGeometry args={[0.07, len]} />
          <meshStandardMaterial color="#c8a24a" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function ReceptionDesk() {
  const d = LOBBY_FURNITURE.desk;
  return (
    <group position={[d.x, 0, d.z]}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[d.hx * 2, 1.1, d.hz * 2]} />
        <meshStandardMaterial color="#fbfbf9" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[d.hx * 2 + 0.1, 0.05, d.hz * 2 + 0.1]} />
        <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Lampe de banque */}
      <group position={[0, 1.15, -d.hz + 0.45]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.015, 0.02, 0.4, 8]} />
          <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.36, 16, 1, true]} />
          <meshStandardMaterial color="#1f5132" roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.39, 0]} rotation={[0, 0, Math.PI / 2]}>
          <planeGeometry args={[0.1, 0.32]} />
          <meshBasicMaterial color="#ffe7b0" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/** Portes vitrées d'entrée (décor, mur sud), dans un encadrement de laiton */
function EntranceDoors() {
  const z = LOBBY.south - 0.03;
  return (
    <group position={[0, 0, z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 1.6, 0]}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.35} roughness={0.05} metalness={0.1} />
      </mesh>
      {[-1.65, 0, 1.65].map((x) => (
        <mesh key={x} position={[x, 1.6, 0.02]}>
          <boxGeometry args={[0.08, 3.2, 0.04]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
      <mesh position={[0, 3.24, 0.02]}>
        <boxGeometry args={[3.38, 0.08, 0.04]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 1.1, 0.06]}>
          <boxGeometry args={[0.03, 0.6, 0.03]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
    </group>
  );
}

export function Lobby() {
  const D = HALL.halfD;
  const W = LOBBY.halfW;
  const f = LOBBY_FURNITURE;
  const welcome = useMemo(
    () =>
      panelTexture({
        w: 1800,
        h: 520,
        title: "Le Panthéon du Progrès",
        subtitle: "2006 – 2046 · Quarante ans de progrès, quatre étages",
        titleSize: 104,
        lineSize: 46,
        align: "center",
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
          "Espace — sauter",
          "C — parler à Chrono, votre guide",
          "Échap — menu, réglages, RESET",
          "",
          "## Règles du musée",
          "L'ascenseur monte d'un étage à chaque trajet.",
          "Chaque pancarte lue = +2 Jetons de Chronos.",
          "Misez-les à la Machine à Proba Chronologique.",
          "Chaque étage a son jeu : trouvez-le !",
        ],
        titleSize: 84,
        lineSize: 34,
      }),
    [],
  );
  useEffect(() => () => {
    welcome.dispose();
    controls.dispose();
  }, [welcome, controls]);

  const poster = useLogo("/logos/pantheon-du-progres-affiche.jpg", "Le Panthéon du Progrès");
  const controlsData = useMemo(() => ({ kind: "controls" as const, label: "Voir les commandes" }), []);

  return (
    <group>
      <RedCarpet />
      {/* Enseigne d'accueil sur la façade de l'ascenseur, dans l'axe du tapis rouge */}
      <mesh position={[0, 4.55, ELEVATOR.z2 + 0.02]}>
        <planeGeometry args={[5.4, 1.56]} />
        <meshStandardMaterial map={welcome} roughness={0.9} />
      </mesh>
      {/* Affiche du Panthéon (mur nord, à droite de l'ascenseur) */}
      {poster && (
        <group position={[5.9, 3.4, -D + 0.03]}>
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[2.95, 2.95]} />
            <meshStandardMaterial {...gold} />
          </mesh>
          <mesh>
            <planeGeometry args={[2.75, 2.75]} />
            <meshStandardMaterial map={poster} roughness={0.8} />
          </mesh>
        </group>
      )}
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
      <ReceptionDesk />
      {f.benches.map((b) => (
        <Bench key={`${b.x}${b.z}`} position={[b.x, 0, b.z]} rotation={Math.PI / 2} />
      ))}
      {f.planters.map((p) => (
        <ShrubPlanter key={`${p.x}${p.z}`} position={[p.x, 0, p.z]} />
      ))}
      {f.pots.map((p) => (
        <Plant key={`${p.x}${p.z}`} position={[p.x, 0, p.z]} />
      ))}
      {f.trees.map((p) => (
        <PottedTree key={`${p.x}${p.z}`} position={[p.x, 0, p.z]} />
      ))}
      {/* Appliques murales (murs ouest et est) */}
      {f.sconcesZ.map((z) => (
        <group key={z}>
          <WallSconce position={[-W + 0.02, 2.9, z]} facing={Math.PI / 2} />
          <WallSconce position={[W - 0.02, 2.9, z]} facing={-Math.PI / 2} />
        </group>
      ))}
      <EntranceDoors />
    </group>
  );
}
