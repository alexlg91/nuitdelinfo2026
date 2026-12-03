"use client";
/** Coque du bâtiment : sols, plafonds, murs (issus de world.ts), éclairage d'ambiance et signalétique d'étage. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { HALL } from "@/lib/layout";
import { useMuseum } from "@/store/museum";
import { buildWalls, type WallBox } from "./world";
import { panelTexture } from "./textures";

/** Identité visuelle de chaque niveau : du musée classique au hall holographique */
const THEME: Record<FloorId, { wall: string; shaft: string; floor: string; ceiling: string; rough: number; metal: number }> = {
  0: { wall: "#f1ede6", shaft: "#ddd8cf", floor: "#cfc7b8", ceiling: "#f7f4ee", rough: 0.35, metal: 0.05 }, // hall en pierre claire
  1: { wall: "#6b2c31", shaft: "#d9cdb8", floor: "#7a5a3c", ceiling: "#efe6d6", rough: 0.55, metal: 0 }, // galerie classique : murs bordeaux, parquet
  2: { wall: "#eceef1", shaft: "#c9ced6", floor: "#8d939b", ceiling: "#f4f6f8", rough: 0.4, metal: 0.05 }, // white cube, béton ciré
  3: { wall: "#353148", shaft: "#4a4563", floor: "#24212f", ceiling: "#2b2838", rough: 0.45, metal: 0.1 }, // ardoise violette
  4: { wall: "#111827", shaft: "#1f2937", floor: "#0b1220", ceiling: "#0d1422", rough: 0.4, metal: 0.15 }, // hall holographique
  5: { wall: "#cfc8bd", shaft: "#bdb5a8", floor: "#3b3430", ceiling: "#000000", rough: 0.9, metal: 0 }, // toit-terrasse
};

const AMBIENT = [0.55, 0.5, 0.5, 0.4, 0.3, 0.22];

function Walls({ floor }: { floor: FloorId }) {
  const walls = useMemo(() => buildWalls(floor), [floor]);
  return (
    <group>
      {walls.map((w, i) => (
        <mesh key={i} position={[(w.x1 + w.x2) / 2, (w.y0 ?? 0) + w.h / 2, (w.z1 + w.z2) / 2]}>
          <boxGeometry args={[w.x2 - w.x1, w.h, w.z2 - w.z1]} />
          <meshStandardMaterial
            color={w.tone === "dark" ? "#1d1719" : w.tone === "shaft" ? THEME[floor].shaft : THEME[floor].wall}
            roughness={w.tone === "dark" ? 0.95 : 0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

function FloorSign({ floor }: { floor: FloorId }) {
  const info = FLOORS[floor];
  const tex = useMemo(
    () =>
      panelTexture({
        w: 1600,
        h: 400,
        bg: "#f6f6f3",
        accent: info.accent,
        title: `${info.name} · ${info.era}`,
        subtitle: info.support,
        titleSize: 96,
        lineSize: 46,
      }),
    [info],
  );
  const dir = useMemo(
    () =>
      panelTexture({
        w: 1200,
        h: 400,
        bg: "#f6f6f3",
        accent: info.accent,
        title: "Sens de la visite",
        lines: ["Commencez à droite en sortant de l'ascenseur,", "revenez par la gauche. Bonne visite !"],
        titleSize: 64,
        lineSize: 40,
      }),
    [info],
  );
  useEffect(() => () => {
    tex.dispose();
    dir.dispose();
  }, [tex, dir]);
  return (
    <group>
      <mesh position={[-9.6, 3.9, -HALL.halfD + 0.03]}>
        <planeGeometry args={[9, 2.25]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      <mesh position={[9.6, 3.9, -HALL.halfD + 0.03]}>
        <planeGeometry args={[6.4, 2.13]} />
        <meshStandardMaterial map={dir} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Lights({ floor }: { floor: FloorId }) {
  const amb = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  useFrame((_, dt) => {
    const dark = useMuseum.getState().inSecretRoom;
    const k = dark ? 0.08 : 1;
    if (amb.current) amb.current.intensity = THREE.MathUtils.lerp(amb.current.intensity, AMBIENT[floor] * k, Math.min(1, dt * 2));
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(hemi.current.intensity, (floor === 5 ? 0.25 : 0.55) * k, Math.min(1, dt * 2));
  });
  const accent = FLOORS[floor].accent;
  return (
    <>
      <ambientLight ref={amb} intensity={AMBIENT[floor]} />
      <hemisphereLight ref={hemi} args={[floor === 5 ? "#5b7bd6" : "#ffffff", floor === 5 ? "#0b1020" : "#bdbdb8", 0.55]} />
      {floor !== 5 && (
        <>
          <pointLight position={[0, 5.2, -6]} intensity={floor >= 3 ? 8 : 14} distance={26} decay={1.4} color="#fff8ee" />
          <pointLight position={[0, 5.2, 10]} intensity={floor >= 3 ? 8 : 14} distance={26} decay={1.4} color="#fff8ee" />
          {floor >= 3 && <pointLight position={[0, 1.2, 2]} intensity={6} distance={18} color={accent} />}
        </>
      )}
    </>
  );
}

function CeilingPanels({ floor }: { floor: FloorId }) {
  const glow = floor === 4 ? "#a5f3fc" : floor === 3 ? "#ddd6fe" : "#fffdf6";
  const panels = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -10; x <= 10; x += 10) for (let z = -14; z <= 18; z += 8) out.push([x, z]);
    return out;
  }, []);
  return (
    <group>
      {panels.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, HALL.height - 0.02, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 1.2]} />
          <meshBasicMaterial color={glow} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function AccentStrip({ floor }: { floor: FloorId }) {
  if (floor < 2 || floor === 5) return null;
  const c = FLOORS[floor].accent;
  const { halfW: W, halfD: D } = HALL;
  return (
    <group>
      {[
        { p: [0, 0.06, D - 0.02], s: [2 * W, 0.04, 0.02] },
        { p: [-W + 0.02, 0.06, 0], s: [0.02, 0.04, 2 * D] },
        { p: [W - 0.02, 0.06, 0], s: [0.02, 0.04, 2 * D] },
      ].map((b, i) => (
        <mesh key={i} position={b.p as [number, number, number]}>
          <boxGeometry args={b.s as [number, number, number]} />
          <meshBasicMaterial color={c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Building({ floor }: { floor: FloorId }) {
  const rooftop = floor === 5;
  const theme = THEME[floor];
  return (
    <group>
      <Lights floor={floor} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[HALL.halfW * 2 + 1, HALL.halfD * 2 + 1]} />
        <meshStandardMaterial color={theme.floor} roughness={theme.rough} metalness={theme.metal} />
      </mesh>
      {!rooftop && (
        <>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.height, 0]}>
            <planeGeometry args={[HALL.halfW * 2 + 1, HALL.halfD * 2 + 1]} />
            <meshStandardMaterial color={theme.ceiling} roughness={0.9} />
          </mesh>
          <CeilingPanels floor={floor} />
          {floor !== 0 && <FloorSign floor={floor} />}
        </>
      )}
      <Walls floor={floor} />
      <AccentStrip floor={floor} />
    </group>
  );
}
