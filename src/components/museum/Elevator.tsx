"use client";
/** Cabine d'ascenseur : portes coulissantes animées, voyants d'étage, intérieur éclairé. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { ELEVATOR, HALL } from "@/lib/layout";
import { useMuseum } from "@/store/museum";
import { canvasTexture, FONT } from "./textures";
import { chrome } from "./common";

const DOOR_H = 2.6;

function indicatorTexture(floor: FloorId, phase: string, target: FloorId, unlocked: boolean, knownTarget: boolean) {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#0b0d12";
    ctx.fillRect(0, 0, w, h);
    const moving = phase === "moving" || phase === "closing";
    ctx.fillStyle = moving ? "#ffcf5a" : "#7cf2a4";
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Destination jamais visitée : simple flèche, sans nommer l'étage (surprise)
    const label = moving ? (knownTarget ? FLOORS[target].short : "") : FLOORS[floor].short;
    ctx.fillText(moving ? `▲ ${label}`.trim() : label, w / 2, h / 2 - 6);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = "#8b93a7";
    ctx.fillText(unlocked ? "ACCÈS LIBRE" : "SENS UNIQUE ↑", w / 2, h - 16);
  });
}

export function Elevator({ floor }: { floor: FloorId }) {
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const open = useRef(1);
  const phase = useMuseum((s) => s.elevator.phase);
  const target = useMuseum((s) => s.elevator.target);
  const unlocked = useMuseum((s) => s.rooftopReached);
  const knownTarget = useMuseum((s) => s.elevator.target <= s.maxFloor);
  const tex = useMemo(() => indicatorTexture(floor, phase, target, unlocked, knownTarget), [floor, phase, target, unlocked, knownTarget]);
  useEffect(() => () => tex.dispose(), [tex]);

  const { doorHalf, z2, x1, x2, z1 } = ELEVATOR;
  const rooftop = floor === 5;
  const ceiling = rooftop ? 3.4 : HALL.height;

  useFrame((_, dt) => {
    const ph = useMuseum.getState().elevator.phase;
    const want = ph === "idle" || ph === "opening" ? 1 : 0;
    open.current = THREE.MathUtils.damp(open.current, want, 4, dt);
    const w = doorHalf;
    const shift = open.current * 1.35;
    if (left.current) left.current.position.x = -w / 2 - shift;
    if (right.current) right.current.position.x = w / 2 + shift;
  });

  return (
    <group>
      {/* Portes */}
      <mesh ref={left} position={[-doorHalf / 2, DOOR_H / 2, z2 - 0.15]}>
        <boxGeometry args={[doorHalf, DOOR_H, 0.06]} />
        <meshStandardMaterial {...chrome} roughness={0.3} />
      </mesh>
      <mesh ref={right} position={[doorHalf / 2, DOOR_H / 2, z2 - 0.15]}>
        <boxGeometry args={[doorHalf, DOOR_H, 0.06]} />
        <meshStandardMaterial {...chrome} roughness={0.3} />
      </mesh>
      {/* Linteau au-dessus des portes */}
      <mesh position={[0, (DOOR_H + ceiling) / 2, z2 - 0.15]}>
        <boxGeometry args={[doorHalf * 2, ceiling - DOOR_H, 0.3]} />
        <meshStandardMaterial color="#e4e4e0" roughness={0.85} />
      </mesh>
      {/* Encadrement */}
      {[-doorHalf - 0.04, doorHalf + 0.04].map((x) => (
        <mesh key={x} position={[x, DOOR_H / 2, z2 + 0.01]}>
          <boxGeometry args={[0.08, DOOR_H, 0.04]} />
          <meshStandardMaterial {...chrome} />
        </mesh>
      ))}
      {/* Voyant extérieur */}
      <mesh position={[0, DOOR_H + 0.35, z2 + 0.005]}>
        <planeGeometry args={[0.8, 0.4]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* Intérieur de la cabine */}
      <mesh position={[0, 0.005, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[x2 - x1 - 0.6, z2 - z1]} />
        <meshStandardMaterial color="#5b5450" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.0, (z1 + z2) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[x2 - x1 - 0.6, z2 - z1]} />
        <meshStandardMaterial color="#d8d8d4" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.98, (z1 + z2) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.4, 1.6]} />
        <meshBasicMaterial color="#fff9ec" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.6, (z1 + z2) / 2]} intensity={5} distance={6} color="#fff4e0" />
      {/*
        Fond de cabine. Correctif du toit : l'ancien fond (simple plan métallique de 4,2 × 2,9 m)
        ne couvrait pas toute la cabine (5,4 × 3 m). Aux étages, le mur nord de 6 m comblait les
        trous ; sur le toit ce mur n'est qu'un parapet de 1,1 m, donc le ciel apparaissait sur les
        côtés et en haut, et le plan très métallique reflétait le ciel : le fond semblait transparent.
        Désormais : panneau opaque pleine largeur + cloison arrière sur le toit.
      */}
      <mesh position={[0, 1.5, z1 + 0.05]}>
        <boxGeometry args={[x2 - x1 - 0.6, 3.0, 0.06]} />
        <meshStandardMaterial color="#c9ccd1" metalness={0.35} roughness={0.42} />
      </mesh>
      {rooftop && (
        <mesh position={[0, ceiling / 2, z1 - 0.2]}>
          <boxGeometry args={[x2 - x1, ceiling, 0.4]} />
          <meshStandardMaterial color="#bdb5a8" roughness={0.85} />
        </mesh>
      )}
      <mesh position={[0, 1.0, z1 + 0.12]}>
        <boxGeometry args={[4.0, 0.05, 0.05]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      {/* Voyant intérieur (au-dessus de la main courante) */}
      <mesh position={[0, 2.2, z1 + 0.085]}>
        <planeGeometry args={[0.9, 0.45]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {rooftop && (
        <mesh position={[0, 3.45, (z1 + z2) / 2]}>
          <boxGeometry args={[x2 - x1 + 0.3, 0.1, z2 - z1 + 0.3]} />
          <meshStandardMaterial color="#cfc8bd" roughness={0.8} />
        </mesh>
      )}
    </group>
  );
}
