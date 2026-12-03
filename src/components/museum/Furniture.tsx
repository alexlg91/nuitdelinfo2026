"use client";
/** Mobilier commun : Machine à Proba Chronologique (casino), borne d'arcade Pingu, bancs. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOORS, type FloorId } from "@/lib/floors";
import { ARCADE_POS, BENCH_POS, CASINO_POS } from "@/lib/layout";
import { AnimatedScreen, Interactive, chrome, gold } from "./common";
import { canvasTexture, FONT } from "./textures";

function wheelTexture() {
  return canvasTexture(512, 512, (ctx, w) => {
    const n = 20;
    const c = w / 2;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, c - 4, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#1f9d55" : i % 2 ? "#b91c1c" : "#141414";
      ctx.fill();
    }
    ctx.fillStyle = "#e7c26a";
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      ctx.save();
      ctx.translate(c + Math.cos(a) * (c - 40), c + Math.sin(a) * (c - 40));
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(String(2006 + i * 2).slice(2), 0, 0);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(c, c, c * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#6b3f1f";
    ctx.fill();
  });
}

export function CasinoTable({ floor }: { floor: FloorId }) {
  const wheel = useRef<THREE.Group>(null);
  const tex = useMemo(() => wheelTexture(), []);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame((_, dt) => {
    if (wheel.current) wheel.current.rotation.y += dt * 0.6;
  });
  const accent = FLOORS[floor].accent;
  const data = useMemo(() => ({ kind: "casino" as const, label: "Jouer à la Machine à Proba Chronologique" }), []);
  return (
    <Interactive data={data} position={[CASINO_POS.x, 0, CASINO_POS.z]}>
      {/* Table */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.6, 0.9, 2.4]} />
        <meshStandardMaterial color="#3b2416" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.91, 0]}>
        <boxGeometry args={[3.4, 0.03, 2.2]} />
        <meshStandardMaterial color="#14532d" roughness={0.95} />
      </mesh>
      {/* Roulette */}
      <group position={[-1.05, 0.95, 0]}>
        <mesh>
          <cylinderGeometry args={[0.72, 0.78, 0.12, 48]} />
          <meshStandardMaterial color="#5a341b" roughness={0.5} />
        </mesh>
        <group ref={wheel} position={[0, 0.07, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.66, 48]} />
            <meshStandardMaterial map={tex} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <coneGeometry args={[0.12, 0.12, 16]} />
            <meshStandardMaterial {...gold} />
          </mesh>
        </group>
      </group>
      {/* Plateau de mises chronologiques */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0.1 + i * 0.32, 0.93, -0.3]}>
          <boxGeometry args={[0.28, 0.005, 0.9]} />
          <meshStandardMaterial color={i === 4 ? "#b8893a" : "#166534"} emissive={i === 4 ? "#4a3000" : "#000"} />
        </mesh>
      ))}
      {[
        [0.4, 0.55, "#ef4444"],
        [0.9, 0.6, "#3b82f6"],
        [1.3, 0.45, "#fbbf24"],
      ].map(([x, z, c], i) => (
        <group key={i} position={[x as number, 0.93, z as number]}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[0, 0.012 + k * 0.022, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.02, 24]} />
              <meshStandardMaterial color={c as string} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Enseigne flottante (recto/verso pour rester lisible des deux côtés) */}
      {[0, Math.PI].map((ry) => (
        <AnimatedScreen key={ry} width={2.6} height={0.62} res={1024} position={[0, 2.55, ry ? -0.01 : 0.01]} rotation={[0, ry, 0]} fps={6} side={THREE.FrontSide} draw={(ctx, t, w, h) => {
          ctx.fillStyle = "#0a0f1a";
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 10;
          ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const fit = (text: string, weight: number, size: number, y: number) => {
            ctx.font = `${weight} ${size}px ${FONT}`;
            const scale = Math.min(1, (w * 0.9) / ctx.measureText(text).width);
            ctx.font = `${weight} ${Math.floor(size * scale)}px ${FONT}`;
            ctx.fillText(text, w / 2, y);
          };
          ctx.fillStyle = "#ffe08a";
          fit("MACHINE À PROBA CHRONOLOGIQUE", 800, 72, h * 0.4);
          ctx.fillStyle = Math.floor(t * 2) % 2 ? "#ffffff" : accent;
          fit("Croupier IA · Jetons de Chronos · E pour jouer", 600, 40, h * 0.74);
        }} />
      ))}
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.0]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      {/* Croupier robot */}
      <group position={[1.2, 0.9, 1.45]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <capsuleGeometry args={[0.18, 0.3, 8, 16]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.34, 0.26, 0.26]} />
          <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.3} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.84, -0.135]}>
            <circleGeometry args={[0.035, 16]} />
            <meshBasicMaterial color="#5eead4" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.05, 24]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>
    </Interactive>
  );
}

/** Dessin d'un pingouin en pixel-art (écran d'attraction de la borne) */
function drawPinguAttract(ctx: CanvasRenderingContext2D, t: number, w: number, h: number) {
  ctx.fillStyle = "#08122b";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(Math.sin(t * 2 + i) + 1) / 3})`;
    ctx.fillRect((i * 53) % w, (i * 37) % (h / 2), 3, 3);
  }
  // Plateformes
  ctx.fillStyle = "#38bdf8";
  [[30, h - 40, 140], [200, h - 100, 120], [60, h - 160, 110], [230, h - 220, 120]].forEach(([x, y, ww]) => ctx.fillRect(x, y, ww, 12));
  // Pingouin qui saute
  const px = 60 + ((t * 70) % (w - 120));
  const py = h - 40 - Math.abs(Math.sin(t * 3)) * 90;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(px, py - 46, 30, 40);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(px + 7, py - 36, 16, 26);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(px + 10, py - 30, 10, 5);
  ctx.fillRect(px + 4, py - 6, 9, 5);
  ctx.fillRect(px + 17, py - 6, 9, 5);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(px - 2, py - 22, 34, 5);
  // Poisson doré
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(w - 60, 52 + Math.sin(t * 4) * 4, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("PINGU PREND LA PAGE !", w / 2, 34);
  if (Math.floor(t * 2) % 2) {
    ctx.fillStyle = "#facc15";
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText("APPUIE SUR E", w / 2, h - 10);
  }
  ctx.textAlign = "left";
}

export function ArcadeCabinet({ floor }: { floor: FloorId }) {
  const data = useMemo(() => ({ kind: "arcade" as const, label: "Jouer à la borne Pingu" }), []);
  const accent = FLOORS[floor].accent;
  return (
    <Interactive data={data} position={[ARCADE_POS.x, 0, ARCADE_POS.z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.95, 1.8, 0.85]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.95, 0.05]}>
        <boxGeometry args={[0.95, 0.3, 0.75]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 1.95, 0.43]}>
        <planeGeometry args={[0.85, 0.22]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <AnimatedScreen width={0.78} height={0.6} position={[0, 1.45, 0.44]} rotation={[-0.15, 0, 0]} fps={15} res={400} draw={drawPinguAttract} />
      <mesh position={[0, 1.02, 0.5]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.95, 0.06, 0.35]} />
        <meshStandardMaterial color="#312e81" />
      </mesh>
      <mesh position={[-0.2, 1.1, 0.52]}>
        <cylinderGeometry args={[0.015, 0.015, 0.12]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[-0.2, 1.17, 0.52]}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>
      {[0.1, 0.22, 0.34].map((x, i) => (
        <mesh key={x} position={[x, 1.07, 0.55]}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 16]} />
          <meshStandardMaterial color={["#facc15", "#22c55e", "#3b82f6"][i]} emissive={["#facc15", "#22c55e", "#3b82f6"][i]} emissiveIntensity={0.5} />
        </mesh>
      ))}
    </Interactive>
  );
}

export function Bench({ position = [BENCH_POS.x, 0, BENCH_POS.z] as [number, number, number], rotation = 0 }: { position?: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.4, 0.08, 0.6]} />
        <meshStandardMaterial color="#8a6b4e" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.44, 0.5]} />
          <meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
