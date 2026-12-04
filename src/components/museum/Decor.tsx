"use client";
/**
 * Décor végétal et luminaires : plantes en pot, jardinières d'arbustes, arbres d'intérieur,
 * appliques murales. Utilisé richement dans le hall et, plus légèrement, dans les galeries.
 * Tout est procédural (aucune ressource externe) ; les lueurs sont des matériaux émissifs
 * plutôt que de vraies lumières, pour ménager les portables.
 */
import { useMemo } from "react";
import * as THREE from "three";
import type { FloorId } from "@/lib/floors";
import { ELEVATOR, HALL } from "@/lib/layout";
import { useHolo } from "./common";
import { canvasTexture } from "./textures";
import { GALLERY_PLANTS } from "./world";

const LEAF = "#356b3f";
const LEAF_LIGHT = "#3f7d4a";

/** Halo radial partagé (lueur des appliques sur le mur) */
let glowTex: THREE.Texture | null = null;
function wallGlow() {
  if (!glowTex)
    glowTex = canvasTexture(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,0.85)");
      g.addColorStop(0.35, "rgba(255,255,255,0.28)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  return glowTex;
}

/** Plante en pot (feuillage arrondi) */
export function Plant({ position, pot = "#f2f2ef" }: { position: [number, number, number]; pot?: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.45, 0.35, 0.7, 24]} />
        <meshStandardMaterial color={pot} roughness={0.6} />
      </mesh>
      {[
        [0, 1.2, 0, 0.55],
        [0.25, 1.55, 0.1, 0.4],
        [-0.2, 1.7, -0.1, 0.35],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i ? LEAF_LIGHT : LEAF} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/** Jardinière rectangulaire garnie d'arbustes taillés (orientée le long de z) */
export function ShrubPlanter({ position, length = 2.5 }: { position: [number, number, number]; length?: number }) {
  const n = Math.max(2, Math.round(length / 0.8));
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.84, 0.5, length]} />
        <meshStandardMaterial color="#ece8df" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.51, 0]}>
        <boxGeometry args={[0.9, 0.03, length + 0.06]} />
        <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.3} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const z = -length / 2 + (length / n) * (i + 0.5);
        return (
          <mesh key={i} position={[0, 0.82, z]} scale={[1, 0.85, 1]}>
            <icosahedronGeometry args={[0.42, 1]} />
            <meshStandardMaterial color={i % 2 ? LEAF : LEAF_LIGHT} roughness={0.92} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/** Arbre d'intérieur (ficus) dans un grand pot */
export function PottedTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.55, 0.45, 0.8, 24]} />
        <meshStandardMaterial color="#2f2a26" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 1.6, 8]} />
        <meshStandardMaterial color="#6b4a2f" roughness={0.9} />
      </mesh>
      {[
        [0, 2.5, 0, 0.75],
        [0.4, 2.2, 0.15, 0.5],
        [-0.35, 2.3, -0.2, 0.55],
        [0.1, 2.95, -0.1, 0.5],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i % 2 ? LEAF_LIGHT : "#2f5e37"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Applique murale. `facing` = rotation Y pour que l'avant (+z local) regarde la salle.
 * « classic » : vasque en laiton ; « bar » : réglette lumineuse verticale (étages modernes).
 */
export function WallSconce({
  position,
  facing,
  style = "classic",
  color = "#ffd9a0",
}: {
  position: [number, number, number];
  facing: number;
  style?: "classic" | "bar";
  color?: string;
}) {
  const glow = useMemo(() => wallGlow(), []);
  return (
    <group position={position} rotation={[0, facing, 0]}>
      <mesh position={[0, 0.1, 0.012]}>
        <planeGeometry args={[1.5, 1.9]} />
        <meshBasicMaterial map={glow} color={color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {style === "classic" ? (
        <>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.14, 0.32, 0.04]} />
            <meshStandardMaterial color="#b8893a" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0.15]}>
            <cylinderGeometry args={[0.16, 0.07, 0.14, 20, 1, true]} />
            <meshStandardMaterial color="#c99a45" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.06, 0.15]}>
            <sphereGeometry args={[0.09, 16, 12]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.1, 0.9, 0.05]} />
            <meshStandardMaterial color="#1c1f26" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.058]}>
            <planeGeometry args={[0.05, 0.82]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** Plante d'angle propre à l'époque de chaque galerie */
function GalleryPlant({ floor, position }: { floor: FloorId; position: [number, number, number] }) {
  const holo = useHolo("#22d3ee", 0.55);
  switch (floor) {
    case 1: // Palmier en pot de laiton
      return (
        <group position={position}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.42, 0.32, 0.7, 24]} />
            <meshStandardMaterial color="#b8893a" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 1.2, 8]} />
            <meshStandardMaterial color="#7a5a3c" roughness={0.9} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[0, 1.85, 0]} rotation={[0.9, (i / 6) * Math.PI * 2, 0]}>
              <coneGeometry args={[0.16, 1.1, 4, 1]} />
              <meshStandardMaterial color={i % 2 ? LEAF : LEAF_LIGHT} roughness={0.9} flatShading />
            </mesh>
          ))}
        </group>
      );
    case 2: // Sansevieria dans un pot blanc mat
      return (
        <group position={position}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.6, 24]} />
            <meshStandardMaterial color="#f4f5f7" roughness={0.5} />
          </mesh>
          {[-0.14, -0.05, 0.05, 0.14, 0].map((x, i) => (
            <mesh key={i} position={[x, 0.95 + (i % 2) * 0.1, (i % 3) * 0.06 - 0.06]} rotation={[0, i, x * 0.8]}>
              <boxGeometry args={[0.07, 0.8 + (i % 2) * 0.25, 0.015]} />
              <meshStandardMaterial color={i % 2 ? "#2f5e37" : "#4c7a3a"} roughness={0.8} />
            </mesh>
          ))}
        </group>
      );
    case 3: // Topiaire sombre, pot cerclé de violet
      return (
        <group position={position}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.4, 0.34, 0.6, 24]} />
            <meshStandardMaterial color="#1c1a26" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.61, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.36, 0.41, 32]} />
            <meshBasicMaterial color="#a78bfa" toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.25, 0]}>
            <icosahedronGeometry args={[0.6, 1]} />
            <meshStandardMaterial color="#244a35" roughness={0.85} flatShading />
          </mesh>
        </group>
      );
    default: // Plante holographique (étage 4)
      return (
        <group position={position}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.34, 0.38, 0.12, 24]} />
            <meshStandardMaterial color="#0b1220" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.85, 0]} material={holo}>
            <icosahedronGeometry args={[0.55, 1]} />
          </mesh>
          <mesh position={[0.2, 1.4, 0.05]} material={holo}>
            <icosahedronGeometry args={[0.32, 1]} />
          </mesh>
        </group>
      );
  }
}

const BAR_COLORS: Record<number, string> = { 2: "#f8fafc", 3: "#c4b5fd", 4: "#67e8f9" };

/** Décor léger des galeries : deux plantes d'angle et deux appliques encadrant l'ascenseur */
export function GalleryDecor({ floor }: { floor: FloorId }) {
  const z = -HALL.halfD + 0.02;
  const x = ELEVATOR.x2 + 1.2;
  return (
    <group>
      {GALLERY_PLANTS.map((p) => (
        <GalleryPlant key={p.x} floor={floor} position={[p.x, 0, p.z]} />
      ))}
      {[-x, x].map((sx) => (
        <WallSconce key={sx} position={[sx, 3.1, z]} facing={0} style={floor === 1 ? "classic" : "bar"} color={floor === 1 ? "#ffd9a0" : BAR_COLORS[floor]} />
      ))}
    </group>
  );
}
