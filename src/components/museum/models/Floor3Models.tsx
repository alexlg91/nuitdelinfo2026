"use client";
/** Étage 3 (2027–2036) — objets flottants lévitants, écrans translucides, projections semi-holographiques. */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AnimatedScreen, ClassicPedestal, Levitate, LevitationBase, Spin, chrome, gold, type DrawFn } from "../common";
import { canvasTexture, FONT } from "../textures";

const VIOLET = "#8b5cf6";

/** Écran translucide flottant */
function GlassScreen({ position, rotation, w = 1.1, h = 0.65, draw }: { position: [number, number, number]; rotation?: [number, number, number]; w?: number; h?: number; draw: DrawFn }) {
  return (
    <Levitate amp={0.04} speed={0.8} position={position}>
      <group rotation={rotation}>
        <AnimatedScreen width={w} height={h} opacity={0.62} fps={8} draw={draw} />
        <mesh position={[0, -h / 2 - 0.01, 0]}>
          <boxGeometry args={[w, 0.015, 0.015]} />
          <meshBasicMaterial color={VIOLET} toneMapped={false} />
        </mesh>
      </group>
    </Levitate>
  );
}

function glassText(title: string, lines: (t: number) => string[]): DrawFn {
  return (ctx, t, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(40,20,90,0.55)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(200,180,255,0.8)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#efe7ff";
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(title, 22, 46);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = "#d8ccff";
    lines(t).forEach((l, i) => ctx.fillText(l, 22, 90 + i * 32));
  };
}

export function Asi2028() {
  const rings = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  useFrame((s, dt) => {
    if (rings.current) rings.current.children.forEach((c, i) => {
      c.rotation.x += dt * (0.3 + i * 0.2);
      c.rotation.y += dt * (0.5 - i * 0.15);
    });
    if (core.current) {
      const k = 1 + Math.sin(s.clock.elapsedTime * 1.6) * 0.06;
      core.current.scale.setScalar(k);
    }
  });
  return (
    <group>
      <LevitationBase color={VIOLET} />
      <Levitate position={[0, 1.7, 0]} amp={0.1}>
        <mesh ref={core}>
          <icosahedronGeometry args={[0.32, 3]} />
          <meshStandardMaterial color="#fffaf0" emissive="#ffe8b0" emissiveIntensity={2.2} roughness={0.2} />
        </mesh>
        <group ref={rings}>
          {["#a78bfa", "#67e8f9", "#fcd34d"].map((c, i) => (
            <mesh key={c} rotation={[i, i * 0.7, 0]}>
              <torusGeometry args={[0.55 + i * 0.12, 0.012, 12, 96]} />
              <meshBasicMaterial color={c} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </Levitate>
      <GlassScreen position={[0.95, 1.6, 0.4]} rotation={[0, -0.5, 0]} draw={glassText("Super-intelligence alignée", (t) => [
        `Alignement vérifié : ${(99.9990 + 0.0008 * Math.sin(t)).toFixed(4)} %`,
        "Gouvernance : 193 États · 2,1 M citoyens",
        `Requêtes servies : ${(812_000_000 + Math.floor(t * 9_431)).toLocaleString("fr-FR")}`,
      ])} />
    </group>
  );
}

const white = { color: "#f4f4f6", roughness: 0.45 } as const;
const strut = { color: "#2a2d36", metalness: 0.8, roughness: 0.3 } as const;

export function Exo2029() {
  const joints: [number, number, number][] = [
    [-0.1, 0.55, 0], [0.1, 0.55, 0], [-0.1, 0.95, 0], [0.1, 0.95, 0], [-0.26, 1.48, 0], [0.26, 1.48, 0], [0, 1.2, -0.12],
  ];
  return (
    <group>
      <LevitationBase color={VIOLET} />
      <Levitate position={[0, 0.35, 0]} amp={0.03}>
        {/* Mannequin */}
        <mesh position={[0, 1.3, 0]}>
          <capsuleGeometry args={[0.17, 0.4, 8, 16]} />
          <meshStandardMaterial {...white} />
        </mesh>
        <mesh position={[0, 1.78, 0]}>
          <sphereGeometry args={[0.12, 24, 24]} />
          <meshStandardMaterial {...white} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]}>
            <capsuleGeometry args={[0.065, 0.75, 8, 16]} />
            <meshStandardMaterial {...white} />
          </mesh>
        ))}
        {[-0.26, 0.26].map((x) => (
          <mesh key={x} position={[x, 1.25, 0]} rotation={[0, 0, x > 0 ? 0.12 : -0.12]}>
            <capsuleGeometry args={[0.05, 0.5, 8, 16]} />
            <meshStandardMaterial {...white} />
          </mesh>
        ))}
        {/* Exosquelette */}
        {[-0.17, 0.17].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.55, 0.02]}>
              <boxGeometry args={[0.03, 0.85, 0.04]} />
              <meshStandardMaterial {...strut} />
            </mesh>
            <mesh position={[x * 0.9, 0.1, 0.06]}>
              <boxGeometry args={[0.1, 0.03, 0.2]} />
              <meshStandardMaterial {...strut} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.3, -0.18]}>
          <boxGeometry args={[0.24, 0.55, 0.06]} />
          <meshStandardMaterial {...strut} />
        </mesh>
        <mesh position={[0, 0.98, -0.05]}>
          <torusGeometry args={[0.2, 0.02, 8, 32]} />
          <meshStandardMaterial {...strut} />
        </mesh>
        {joints.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.035, 16, 16]} />
            <meshBasicMaterial color="#5eead4" toneMapped={false} />
          </mesh>
        ))}
      </Levitate>
      <GlassScreen position={[-0.95, 1.5, 0.45]} rotation={[0, 0.5, 0]} w={0.9} h={0.55} draw={glassText("Exo « Libre » — 2029", (t) => [
        "Poids : 2,9 kg · autonomie 18 h",
        `Assistance : ${Math.round(60 + 20 * Math.sin(t))} %`,
      ])} />
    </group>
  );
}

function DuctedFan({ position }: { position: [number, number, number] }) {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.y += dt * 25;
  });
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.035, 12, 32]} />
        <meshStandardMaterial color="#e9edf2" metalness={0.4} roughness={0.3} />
      </mesh>
      <group ref={blades}>
        {[0, Math.PI / 2].map((r) => (
          <mesh key={r} rotation={[0, r, 0]}>
            <boxGeometry args={[0.36, 0.01, 0.05]} />
            <meshStandardMaterial color="#2a2d36" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function FlyingCar2030() {
  return (
    <group>
      <LevitationBase color={VIOLET} />
      <Levitate position={[0, 1.4, 0]} amp={0.12} speed={0.9}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <group scale={[1, 0.38, 0.5]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.45, 0.8, 16, 32]} />
              <meshStandardMaterial color="#f7f7fb" metalness={0.5} roughness={0.2} />
            </mesh>
          </group>
          <mesh position={[0.15, 0.16, 0]} scale={[1.4, 0.6, 0.85]}>
            <sphereGeometry args={[0.26, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#5b6cff" transparent opacity={0.55} roughness={0.05} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.02, 0.235]}>
            <boxGeometry args={[1.3, 0.04, 0.01]} />
            <meshBasicMaterial color={VIOLET} toneMapped={false} />
          </mesh>
          {[
            [0.6, 0.05, 0.42],
            [0.6, 0.05, -0.42],
            [-0.6, 0.05, 0.42],
            [-0.6, 0.05, -0.42],
          ].map((p, i) => (
            <DuctedFan key={i} position={p as [number, number, number]} />
          ))}
        </group>
      </Levitate>
    </group>
  );
}

const PACKAGES = [
  ["Mandarin", "#ef4444"],
  ["Piano", "#3b82f6"],
  ["Droit civil", "#10b981"],
  ["Chirurgie", "#f59e0b"],
  ["Tarot", "#a855f7"],
  ["Python 7", "#06b6d4"],
] as const;

export function NeuralLearning2031() {
  const labels = useMemo(
    () =>
      PACKAGES.map(([name, color]) =>
        canvasTexture(256, 128, (ctx, w, h) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.fillRect(0, h - 26, w, 26);
          ctx.fillStyle = "#fff";
          ctx.font = `800 40px ${FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(name, w / 2, 68);
          ctx.font = `600 18px ${FONT}`;
          ctx.fillText("PACKAGE DE SAVOIR v2.1", w / 2, h - 7);
        }),
      ),
    [],
  );
  return (
    <group>
      <LevitationBase color={VIOLET} />
      <Levitate position={[0, 1.5, 0]} amp={0.06}>
        <Spin speed={0.3}>
          <mesh>
            <boxGeometry args={[0.42, 0.05, 0.42]} />
            <meshStandardMaterial color="#14321f" metalness={0.4} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.16, 0.02, 0.16]} />
            <meshStandardMaterial color="#cfd6dd" emissive="#7c3aed" emissiveIntensity={1.4} />
          </mesh>
          {Array.from({ length: 24 }, (_, i) => {
            const side = Math.floor(i / 6);
            const k = (i % 6) / 5 - 0.5;
            const pos: [number, number, number] = side === 0 ? [k * 0.36, 0, 0.23] : side === 1 ? [k * 0.36, 0, -0.23] : side === 2 ? [0.23, 0, k * 0.36] : [-0.23, 0, k * 0.36];
            return (
              <mesh key={i} position={pos}>
                <boxGeometry args={[0.03, 0.012, 0.03]} />
                <meshStandardMaterial {...gold} />
              </mesh>
            );
          })}
        </Spin>
        <Spin speed={-0.5}>
          {labels.map((tex, i) => {
            const a = (i / labels.length) * Math.PI * 2;
            return (
              <group key={i} position={[Math.cos(a) * 0.75, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.75]} rotation={[0, -a + Math.PI / 2, 0]}>
                <mesh>
                  <boxGeometry args={[0.26, 0.14, 0.05]} />
                  <meshStandardMaterial color="#1f2330" metalness={0.5} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.026]}>
                  <planeGeometry args={[0.24, 0.12]} />
                  <meshBasicMaterial map={tex} toneMapped={false} />
                </mesh>
              </group>
            );
          })}
        </Spin>
      </Levitate>
    </group>
  );
}

export function Iter2032() {
  const plasma = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!plasma.current) return;
    const t = s.clock.elapsedTime;
    const m = plasma.current.material as THREE.MeshStandardMaterial;
    m.emissiveIntensity = 2.5 + Math.sin(t * 6) * 0.8 + Math.sin(t * 17) * 0.3;
    plasma.current.rotation.z = t * 0.8;
  });
  const coils = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
  return (
    <group>
      <LevitationBase color={VIOLET} />
      <Levitate position={[0, 1.55, 0]} amp={0.05}>
        <group rotation={[0.35, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.6, 0.24, 24, 64]} />
            <meshStandardMaterial color="#9aa3ad" metalness={0.9} roughness={0.35} wireframe />
          </mesh>
          <mesh ref={plasma} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.6, 0.12, 24, 64]} />
            <meshStandardMaterial color="#ffb3f0" emissive="#ff4fd8" emissiveIntensity={3} transparent opacity={0.85} />
          </mesh>
          {coils.map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6]} rotation={[0, -a, 0]}>
              <torusGeometry args={[0.3, 0.025, 8, 32]} />
              <meshStandardMaterial color="#c47a3a" metalness={0.9} roughness={0.3} />
            </mesh>
          ))}
          <mesh>
            <cylinderGeometry args={[0.14, 0.14, 0.7, 24]} />
            <meshStandardMaterial {...chrome} />
          </mesh>
        </group>
      </Levitate>
    </group>
  );
}

export function MarsWalk2034() {
  const ground = useMemo(() => {
    const g = new THREE.CircleGeometry(1.05, 64);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 9) * Math.cos(p.getY(i) * 7));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.05, 1.1, 0.4, 64]} />
        <meshStandardMaterial color="#f4f4f6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={ground}>
        <meshStandardMaterial color="#b5532c" roughness={1} />
      </mesh>
      {/* Empreintes de botte */}
      {[
        [0.35, 0.55, 0.2],
        [0.5, 0.25, -0.1],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.445, z]} rotation={[-Math.PI / 2, 0, r]}>
          <circleGeometry args={[0.08, 24]} />
          <meshStandardMaterial color="#6e2c12" roughness={1} />
        </mesh>
      ))}
      {/* Scaphandre */}
      <group position={[-0.2, 0.42, -0.1]}>
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} position={[x, 0.42, 0]}>
            <capsuleGeometry args={[0.08, 0.55, 8, 16]} />
            <meshStandardMaterial color="#f1f1ec" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 1.1, 0]}>
          <capsuleGeometry args={[0.2, 0.35, 8, 16]} />
          <meshStandardMaterial color="#f1f1ec" roughness={0.8} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 1.05, 0]} rotation={[0, 0, x > 0 ? 0.2 : -0.2]}>
            <capsuleGeometry args={[0.065, 0.45, 8, 16]} />
            <meshStandardMaterial color="#f1f1ec" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 1.15, -0.22]}>
          <boxGeometry args={[0.38, 0.5, 0.18]} />
          <meshStandardMaterial color="#dcdcd5" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.6, 0]}>
          <sphereGeometry args={[0.18, 32, 32]} />
          <meshPhysicalMaterial color="#f1f1ec" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.6, 0.06]} rotation={[0.1, 0, 0]}>
          <sphereGeometry args={[0.16, 32, 16, -Math.PI / 2.4, Math.PI / 1.2, Math.PI / 4, Math.PI / 2.5]} />
          <meshStandardMaterial {...gold} roughness={0.08} />
        </mesh>
        <mesh position={[0.12, 1.22, 0.195]}>
          <circleGeometry args={[0.05, 24]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
      </group>
      <GlassScreen position={[0.75, 1.9, -0.2]} rotation={[0, -0.3, 0]} w={0.9} h={0.5} draw={glassText("Sol 1 — Utopia Planitia", (t) => [
        `Pression : ${(6.1 + 0.2 * Math.sin(t)).toFixed(1)} hPa`,
        `Délai radio Terre : 12 min ${Math.floor(t % 60)} s`,
      ])} />
    </group>
  );
}

export function LastPhone2036() {
  const lens = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!lens.current) return;
    lens.current.rotation.y = s.clock.elapsedTime * 0.8;
    (lens.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(s.clock.elapsedTime * 2.5) * 0.6;
  });
  const dust = useMemo(
    () =>
      canvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = "#3a3a3d";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 600; i++) {
          ctx.fillStyle = `rgba(200,195,185,${Math.random() * 0.35})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }),
    [],
  );
  return (
    <group>
      <ClassicPedestal h={1.0} w={1.0} d={1.0} />
      <mesh position={[-0.2, 1.02, 0.05]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <boxGeometry args={[0.18, 0.36, 0.02]} />
        <meshStandardMaterial map={dust} roughness={0.95} />
      </mesh>
      {/* Cloche de verre poussiéreuse */}
      <mesh position={[-0.2, 1.0, 0.05]} scale={[1, 1.2, 1]}>
        <sphereGeometry args={[0.32, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#d9d4c8" transparent opacity={0.32} roughness={0.35} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.2, 1.4, 0.05]}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      {/* Lentille connectée lévitante */}
      <Levitate position={[0.3, 1.55, 0.1]} amp={0.05}>
        <mesh ref={lens} rotation={[0.4, 0, 0]}>
          <sphereGeometry args={[0.14, 40, 16, 0, Math.PI * 2, 0, Math.PI / 5]} />
          <meshStandardMaterial color="#a5f3fc" emissive="#22d3ee" emissiveIntensity={1.6} transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
        <pointLight color="#22d3ee" intensity={1.2} distance={1.5} />
      </Levitate>
      <GlassScreen position={[0, 2.1, -0.4]} w={0.95} h={0.45} draw={glassText("Fin de l'écran de poche", (t) => [
        "Dernier exemplaire vendu · 2036",
        Math.floor(t) % 2 ? "Remplacé par : lentilles + implants" : "Batterie restante : 0 %",
      ])} />
    </group>
  );
}
